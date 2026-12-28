// SPDX-License-Identifier: Apache-2.0

// Package app owns the refresh loop and listeners.
package app

import (
	"context"
	"log/slog"
	"net/http"
	"os"
	"time"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/config"
	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/httpserver"
)

// Run starts the listeners and stops them when the context ends.
func Run(ctx context.Context) error {
	cfg, err := config.Load()
	if err != nil {
		return err
	}
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: cfg.Level}))
	service, err := httpserver.New(cfg.Reader, logger)
	if err != nil {
		return err
	}
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	go func() {
		for {
			service.Refresh(ctx)
			select {
			case <-ctx.Done():
				return
			case <-time.After(cfg.Reader.RefreshInterval):
			}
		}
	}()
	failures := make(chan error, 2)
	start := func(addr string, h http.Handler) *http.Server {
		srv := &http.Server{Addr: addr, Handler: h, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 30 * time.Second, IdleTimeout: time.Minute}
		go func() { failures <- srv.ListenAndServe() }()
		return srv
	}
	servers := []*http.Server{start(cfg.Listen, service)}
	if cfg.Metrics != "" {
		mux := http.NewServeMux()
		mux.HandleFunc("GET /metrics", service.Metrics)
		servers = append(servers, start(cfg.Metrics, mux))
	}
	select {
	case err = <-failures:
	case <-ctx.Done():
	}
	cancel()
	shutdown, stop := context.WithTimeout(context.WithoutCancel(ctx), 10*time.Second)
	defer stop()
	for _, srv := range servers {
		if e := srv.Shutdown(shutdown); e != nil && err == nil {
			err = e
		}
	}
	return err
}
