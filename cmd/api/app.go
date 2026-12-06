package main

import (
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/ostendorf-cloud/govue/api"
	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/health"
	"github.com/ostendorf-cloud/govue/mail"
	"github.com/ostendorf-cloud/govue/metrics"
	"github.com/ostendorf-cloud/govue/middleware"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/apiconfig"
	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/cvapi"
)

// app is the API: the public handler, the admin handler and the readiness
// registry main drains before shutdown.
type app struct {
	handler http.Handler
	admin   http.Handler
	health  *health.Registry
}

// appOptions are the seams a test replaces. Production sets none.
type appOptions struct {
	sender mail.Sender
	now    func() time.Time
}

// appOption changes one seam of newApp.
type appOption func(*appOptions)

// withSender replaces the SMTP sender of the contact form.
func withSender(s mail.Sender) appOption {
	return func(o *appOptions) { o.sender = s }
}

// withClock replaces the clock of the contact form and its challenge.
func withClock(now func() time.Time) appOption {
	return func(o *appOptions) { o.now = now }
}

// newApp builds both handlers from cfg. The chains follow govue's example:
// the public one is Recover, RequestID, the security headers, the metrics and
// the access log around the mux, the admin one only Recover and RequestID.
// Only the two contact routes carry a rate limit. There is no session. It
// fails only when the cvd URL or the contact settings, which apiconfig has
// already checked, cannot build the routes.
func newApp(cfg apiconfig.Config, logger *slog.Logger, opts ...appOption) (*app, error) {
	var o appOptions
	for _, opt := range opts {
		opt(&o)
	}

	cvService, err := cvapi.New(cfg.CVDURL)
	if err != nil {
		return nil, fmt.Errorf("build the CV routes: %w", err)
	}

	resolver := clientip.NewResolver(cfg.TrustedProxies)

	registry := metrics.NewRegistry()

	// WrapSender registers mail_messages_total once, into the registry the
	// admin listener serves.
	count := func(s mail.Sender) mail.Sender { return metrics.WrapSender(registry, s) }
	contactRoutes, err := buildContact(cfg, resolver, logger, count, o.sender, o.now)
	if err != nil {
		return nil, fmt.Errorf("build the contact routes: %w", err)
	}

	httpMetrics := metrics.NewHTTP(registry)

	security := middleware.DefaultSecurity()
	if cfg.AllowPlainHTTP {
		// A browser that reached this service over plain HTTP must never
		// be told to upgrade every future visit to HTTPS.
		security.HSTS = 0
	}
	accessLog := middleware.AccessLog{ClientIP: resolver}

	// The CV for the CV page. Both routes check the method themselves, so a
	// wrong one is a JSON 405. Every other path is a JSON 404: under /api an
	// unknown route, and any other path one the Ingress never sends here.
	mux := http.NewServeMux()
	mux.Handle("/api/cv", api.Handle(cvService.HandleJSON))
	mux.Handle("/api/cv.pdf", api.Handle(cvService.HandlePDF))
	contactRoutes.mount(mux)
	mux.Handle("/", api.NotFoundHandler())

	h := health.New()
	adminMux := http.NewServeMux()
	h.Handle(adminMux)
	adminMux.Handle("GET /metrics", metrics.Handler(registry))

	return &app{
		health: h,
		handler: middleware.Chain(mux,
			middleware.Recover(logger),
			middleware.RequestID(logger),
			security.Middleware,
			httpMetrics.Middleware,
			accessLog.Middleware,
		),
		admin: middleware.Chain(adminMux,
			middleware.Recover(logger),
			middleware.RequestID(logger),
		),
	}, nil
}
