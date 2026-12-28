// SPDX-License-Identifier: Apache-2.0
package main

import (
	"context"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/app"
	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/config"
)

var version, revision = "dev", "unknown"

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if len(os.Args) == 2 {
		switch os.Args[1] {
		case "version", "--version":
			fmt.Println("simon-ostendorf-api", version, revision)
			return nil
		case "serve":
			return app.Run(ctx)
		case "healthcheck":
			host, port, err := net.SplitHostPort(config.Address())
			if err != nil {
				return err
			}
			if host == "" || host == "0.0.0.0" || host == "::" {
				host = "127.0.0.1"
			}
			ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
			defer cancel()
			req, err := http.NewRequestWithContext(ctx, "GET", "http://"+net.JoinHostPort(host, port)+"/healthz", nil)
			if err != nil {
				return err
			}
			resp, err := http.DefaultClient.Do(req) //nolint:gosec // Probe the configured listener.
			if err != nil {
				return err
			}
			defer func() { _ = resp.Body.Close() }()
			if resp.StatusCode != 200 {
				return fmt.Errorf("unhealthy server")
			}
			return nil
		}
	}
	return fmt.Errorf("usage: api serve|healthcheck|version")
}
