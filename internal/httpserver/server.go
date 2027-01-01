// SPDX-License-Identifier: Apache-2.0

// Package httpserver serves only the public representation of the last successful refresh.
package httpserver

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	cv "github.com/ostendorf-cloud/cv"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/api/gen"
	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/cvdata"
)

type document struct {
	body []byte
	tag  string
}

func encode(body []byte) document { return document{body, fmt.Sprintf(`"%x"`, sha256.Sum256(body))} }

type (
	documents map[string]document
	// Server holds the public cache and refresh statistics.
	Server struct {
		reader  *cv.Reader
		levels  bool
		origin  string
		log     *slog.Logger
		current atomic.Pointer[documents]
		metrics *metrics
	}
)

// New loads the reader without waiting for the upstream. The API has a host of its own when
// pageOrigin is set, and only that origin may read it from another host.
func New(cfg cv.Config, pageOrigin string, log *slog.Logger) (*Server, error) {
	if !cfg.PDF || !cfg.Contact || cfg.SkillLevels == nil {
		return nil, fmt.Errorf("missing PDF variant")
	}
	reader, err := cv.NewReader(cfg)
	if err != nil {
		return nil, err
	}
	return &Server{reader: reader, levels: *cfg.SkillLevels, origin: pageOrigin, log: log, metrics: newMetrics()}, nil
}

// Refresh publishes both formats together and reports whether it did. A failed round keeps the
// last good answer. The errors of the reader hold no credential and no response body.
func (s *Server) Refresh(ctx context.Context) bool {
	if err := s.update(ctx); err != nil {
		if ctx.Err() == nil {
			s.metrics.refreshes.WithLabelValues("failure").Inc()
			s.log.WarnContext(ctx, "CV refresh failed", "error", err)
		}
		return false
	}
	s.metrics.lastSuccess.SetToCurrentTime()
	s.metrics.refreshes.WithLabelValues("success").Inc()
	return true
}

func (s *Server) update(ctx context.Context) error {
	if err := s.reader.Refresh(ctx); err != nil {
		return err
	}
	next := documents{}
	for _, lang := range []string{"de", "en"} {
		snapshot, ok := s.reader.Snapshot(lang)
		if !ok {
			return fmt.Errorf("missing snapshot for %s", lang)
		}
		data, err := json.Marshal(snapshot.CV)
		if err != nil {
			return err
		}
		public, err := cvdata.Reduce(data, s.levels)
		if err != nil {
			return err
		}
		next["/v1/cv"+lang] = encode(public)
		// The reader exposes cached PDF bytes only through its handler.
		w := httptest.NewRecorder()
		s.reader.Handler().ServeHTTP(w, httptest.NewRequestWithContext(ctx, "GET", "/cv.pdf?lang="+lang, nil))
		if w.Code != 200 {
			return fmt.Errorf("missing PDF for %s", lang)
		}
		next["/v1/cv.pdf"+lang] = encode(w.Body.Bytes())
	}
	s.current.Store(&next)
	return nil
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	id := requestID(r.Header.Get("X-Request-ID"))
	w.Header().Set("X-Request-ID", id)
	path := r.URL.Path
	if s.origin == "" {
		// An Ingress on the host of the page passes the prefix on.
		if rest, ok := strings.CutPrefix(path, "/api/"); ok {
			path = "/" + rest
		}
	} else {
		w.Header().Set("Vary", "Origin")
		if r.Header.Get("Origin") == s.origin {
			w.Header().Set("Access-Control-Allow-Origin", s.origin)
		}
	}
	switch path {
	case "/healthz", "/readyz", "/v1/cv", "/v1/cv.pdf":
	default:
		path = "unknown"
	}
	status := respond(w, r, path, s.current.Load())
	took := time.Since(start)
	s.metrics.observe(path, r.Method, status, took)
	s.log.Log(r.Context(), requestLevel(path, status), "request", "request_id", id, "method", r.Method, "path", path, "status", status, "duration_ms", took.Milliseconds())
}

var validRequestID = regexp.MustCompile(`^[a-zA-Z0-9._-]{1,64}$`)

// requestID keeps a well-formed ID of the proxy in front, so its log lines match. Otherwise it
// makes a random one.
func requestID(sent string) string {
	if validRequestID.MatchString(sent) {
		return sent
	}
	return rand.Text()
}

func requestLevel(path string, status int) slog.Level {
	switch {
	case status == http.StatusServiceUnavailable:
		return slog.LevelWarn
	case status >= 500:
		return slog.LevelError
	case path == "/healthz" || path == "/readyz":
		return slog.LevelDebug
	default:
		return slog.LevelInfo
	}
}

func respond(w http.ResponseWriter, r *http.Request, path string, docs *documents) int {
	h := w.Header()
	h.Set("X-Content-Type-Options", "nosniff")
	problem := func(status int, code gen.ProblemCode) int {
		h.Set("Cache-Control", "no-store")
		h.Set("Content-Type", "application/problem+json")
		w.WriteHeader(status)
		if r.Method != "HEAD" {
			_ = json.NewEncoder(w).Encode(gen.Problem{Status: status, Detail: http.StatusText(status), Code: code})
		}
		return status
	}
	if path == "unknown" {
		return problem(404, gen.NotFound)
	}
	if r.Method != "GET" && r.Method != "HEAD" {
		h.Set("Allow", "GET, HEAD")
		return problem(405, gen.MethodNotAllowed)
	}
	if path == "/healthz" || path == "/readyz" {
		w.WriteHeader(200)
		return 200
	}
	q, err := url.ParseQuery(r.URL.RawQuery)
	lang := q.Get("lang")
	if err != nil || len(q) != 1 || len(q["lang"]) != 1 || lang != "de" && lang != "en" {
		return problem(400, gen.InvalidRequest)
	}
	pdf := path == "/v1/cv.pdf"
	if docs == nil {
		if pdf {
			return problem(503, gen.PdfUnavailable)
		}
		return problem(503, gen.DataUnavailable)
	}
	doc, ok := (*docs)[path+lang]
	if !ok {
		return problem(500, gen.InternalError)
	}
	h.Set("Cache-Control", "public, max-age=300")
	h.Set("ETag", doc.tag)
	for _, line := range r.Header.Values("If-None-Match") {
		for tag := range strings.SplitSeq(line, ",") {
			tag = strings.TrimSpace(tag)
			if tag == "*" || strings.TrimPrefix(tag, "W/") == doc.tag {
				w.WriteHeader(304)
				return 304
			}
		}
	}
	h.Set("Content-Type", "application/json")
	if pdf {
		h.Set("Content-Type", "application/pdf")
		h.Set("Content-Disposition", `attachment; filename="cv.`+lang+`.pdf"`)
	}
	h.Set("Content-Length", strconv.Itoa(len(doc.body)))
	w.WriteHeader(200)
	if r.Method == "GET" {
		_, _ = w.Write(doc.body)
	}
	return 200
}
