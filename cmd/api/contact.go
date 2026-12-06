package main

import (
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/contact"
	"github.com/ostendorf-cloud/govue/mail"
	"github.com/ostendorf-cloud/govue/middleware"
	"github.com/ostendorf-cloud/govue/pow"
	"github.com/ostendorf-cloud/govue/ratelimit"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/apiconfig"
)

// The contact routes, govue's defaults: GovueContactForm posts to /contact
// and fetches /contact/challenge below the client's /api/v1.
const (
	contactPath          = "/api/v1/contact"
	contactChallengePath = "/api/v1/contact/challenge"
)

// contactSendTimeout bounds one send. It keeps httpserver's read timeout
// plus the send below its write timeout, and the send below its shutdown
// timeout, as govue's contact package asks of a site.
const contactSendTimeout = 10 * time.Second

// maxRateLimitKeys bounds the general limiter's memory: one key per client
// address, an arbitrary one evicted when full.
const maxRateLimitKeys = contact.MaxLimiterKeys

// contactRoutes is govue's contact form behind the general rate limit.
type contactRoutes struct {
	handlers  *contact.Handler
	rateLimit *middleware.RateLimit
}

// buildContact wires govue's contact handlers from cfg. A missing challenge
// key or a missing SMTP host is no error and the API still starts. Without
// the key both routes answer 503 not_configured. Without the SMTP host the
// challenge route answers 200 and only the submission answers 503
// not_configured. sender, when not nil, replaces the SMTP sender, and now
// replaces the clock, both for a test. count wraps the sender, whichever it
// is, so it counts into mail_messages_total{result}. It never sees a nil.
func buildContact(cfg apiconfig.Config, resolver *clientip.Resolver, logger *slog.Logger, count func(mail.Sender) mail.Sender, sender mail.Sender, now func() time.Time) (*contactRoutes, error) {
	var service *pow.Service
	if len(cfg.ChallengeKey) > 0 {
		// The first key signs, every key verifies: a challenge issued just
		// before CHALLENGE_KEY was rotated still verifies while
		// CHALLENGE_KEY_PREVIOUS names the key it was issued under.
		keys := [][]byte{cfg.ChallengeKey}
		if len(cfg.ChallengeKeyPrevious) > 0 {
			keys = append(keys, cfg.ChallengeKeyPrevious)
		}
		var err error
		// The audience is the site's own host name, so a challenge of
		// another site signed with the same key is refused.
		service, err = pow.New(pow.Config{Audience: cfg.SiteURL.Hostname(), Keys: keys, Now: now})
		if err != nil {
			return nil, fmt.Errorf("contact proof of work: %w", err)
		}
	}

	if sender == nil && cfg.SMTP != nil {
		smtp, err := mail.NewSMTP(*cfg.SMTP)
		if err != nil {
			return nil, fmt.Errorf("contact smtp: %w", err)
		}
		sender = smtp
	}
	// Wrap only a real sender: a wrapped nil would look configured to govue
	// and the 503 not_configured answer would turn into a panic.
	if sender != nil {
		sender = count(sender)
	}

	handlers, err := contact.New(contact.Config{
		PoW: service,
		// sender is a nil interface, never a typed nil pointer, while SMTP is
		// not configured, so govue sees it as missing.
		Sender: sender,
		// The envelope is fixed by the deployment and never comes from a
		// request.
		From: cfg.ContactFrom.String(),
		To:   []string{cfg.ContactTo.String()},
		// Every limiter is per process, which is why the chart keeps one
		// replica and the Recreate strategy.
		Limiter:          ratelimit.New(cfg.ContactRateLimitBurst, cfg.ContactRateLimitPer, contact.MaxLimiterKeys),
		MailLimiter:      ratelimit.New(cfg.MailRateLimitBurst, cfg.MailRateLimitPer, 1),
		ChallengeLimiter: ratelimit.New(cfg.ChallengeRateLimitBurst, cfg.ChallengeRateLimitPer, contact.MaxLimiterKeys),
		ClientIP:         resolver,
		// The site's own origin is trusted explicitly, so a page served at
		// SITE_URL may post even when a proxy rewrote the Host header. Every
		// other origin is refused.
		TrustedOrigins: []string{cfg.SiteURL.Scheme + "://" + cfg.SiteURL.Host},
		Logger:         logger,
		// The form shows the consent box, so a submission without a ticked
		// box is a field error.
		RequireConsent: true,
		SendTimeout:    contactSendTimeout,
		Now:            now,
	})
	if err != nil {
		return nil, fmt.Errorf("contact handlers: %w", err)
	}

	rateLimit, err := middleware.NewRateLimit(middleware.RateLimitConfig{
		Limiter:  ratelimit.New(cfg.RateLimitBurst, cfg.RateLimitPer, maxRateLimitKeys),
		ClientIP: resolver,
	})
	if err != nil {
		return nil, fmt.Errorf("contact rate limit: %w", err)
	}
	return &contactRoutes{handlers: handlers, rateLimit: rateLimit}, nil
}

// mount registers the two contact routes on mux. They sit behind the general
// rate limit and outside every other per route middleware: the form is
// stateless, so there is no session to read, no CSRF token to check and no
// cookie to set. The handlers check the origin themselves, and the challenge
// route has its own per client limit inside the handler. The outer chain
// (security headers, metrics, access log) still applies.
func (c *contactRoutes) mount(mux *http.ServeMux) {
	// No method in the pattern: both handlers check it themselves and answer
	// a wrong one with govue's JSON 405, where the mux would write plain text.
	mux.Handle(contactChallengePath, middleware.Chain(c.handlers.Challenge(), c.rateLimit.Middleware))
	mux.Handle(contactPath, middleware.Chain(c.handlers.Submit(), c.rateLimit.Middleware))
}
