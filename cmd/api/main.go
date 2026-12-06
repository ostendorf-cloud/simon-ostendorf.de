// Command api is the API of simon-ostendorf.de. Its public listener serves
// the CV at /api/cv and /api/cv.pdf, read from cvd, the contact form at
// /api/v1/contact, and answers every other path with govue's JSON 404. A
// second, administrative listener serves /healthz, /readyz and /metrics,
// reached only from inside the cluster. The pages are served by
// cmd/frontend, a separate image, and the Ingress routes /api here.
package main

import (
	"context"
	"fmt"
	"os"
	"os/signal"
	"syscall"

	"github.com/ostendorf-cloud/govue/httpserver"
	"github.com/ostendorf-cloud/govue/logging"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/apiconfig"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := apiconfig.Load(os.Getenv)
	if err != nil {
		return err
	}
	logger := logging.New(os.Stdout, cfg.LogLevel)
	a, err := newApp(cfg, logger)
	if err != nil {
		return err
	}
	if cfg.CVDURL == "" {
		logger.Warn("CVD_URL is not set, /api/cv and /api/cv.pdf answer 503 not_configured")
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	return httpserver.RunMetrics(ctx, httpserver.Config{
		Addr:    cfg.Addr,
		Handler: a.handler,
		Logger:  logger,
		// Failing the readiness probe before the drain delay starts is what
		// lets a load balancer stop sending new requests before the server
		// stops accepting connections at all. It runs once, for both
		// listeners.
		BeforeShutdown: a.health.Drain,
	}, httpserver.MetricsConfig{
		Addr:    cfg.AdminAddr,
		Handler: a.admin,
	})
}
