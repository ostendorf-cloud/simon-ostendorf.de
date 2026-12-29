// SPDX-License-Identifier: Apache-2.0

package httpserver

import (
	"net/http"
	"strconv"
	"time"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/collectors"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

// metrics holds the Prometheus metrics of the service. Every label has a fixed set of values.
type metrics struct {
	registry    *prometheus.Registry
	requests    *prometheus.CounterVec
	duration    *prometheus.HistogramVec
	refreshes   *prometheus.CounterVec
	lastSuccess prometheus.Gauge
}

func newMetrics() *metrics {
	m := &metrics{
		registry: prometheus.NewRegistry(),
		requests: prometheus.NewCounterVec(prometheus.CounterOpts{
			Name: "simon_ostendorf_api_requests_total", Help: "Requests by route, method and status.",
		}, []string{"route", "method", "status"}),
		duration: prometheus.NewHistogramVec(prometheus.HistogramOpts{
			Name: "simon_ostendorf_api_request_duration_seconds", Help: "Duration of requests by route and method.",
			Buckets: prometheus.DefBuckets,
		}, []string{"route", "method"}),
		refreshes: prometheus.NewCounterVec(prometheus.CounterOpts{
			Name: "simon_ostendorf_api_refreshes_total", Help: "Refreshes from cvd by result: success or failure.",
		}, []string{"result"}),
		lastSuccess: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "simon_ostendorf_api_last_success_timestamp_seconds", Help: "Time of the last good answer of cvd, 0 before the first one.",
		}),
	}
	m.registry.MustRegister(collectors.NewGoCollector(), collectors.NewProcessCollector(collectors.ProcessCollectorOpts{}),
		m.requests, m.duration, m.refreshes, m.lastSuccess)
	// Both results exist from the start, so the first failure is an increase.
	m.refreshes.WithLabelValues("success")
	m.refreshes.WithLabelValues("failure")
	return m
}

func (m *metrics) observe(route, method string, status int, took time.Duration) {
	// A client can send any word as the method.
	if method != http.MethodGet && method != http.MethodHead {
		method = "other"
	}
	m.requests.WithLabelValues(route, method, strconv.Itoa(status)).Inc()
	m.duration.WithLabelValues(route, method).Observe(took.Seconds())
}

// Metrics serves the metrics in the Prometheus text format.
func (s *Server) Metrics() http.Handler {
	return promhttp.HandlerFor(s.metrics.registry, promhttp.HandlerOpts{})
}
