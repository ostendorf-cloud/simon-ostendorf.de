// SPDX-License-Identifier: Apache-2.0

// Package httpserver serves only the public representation of the last successful refresh.
package httpserver

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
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
		reader                  *cv.Reader
		levels                  bool
		log                     *slog.Logger
		current                 atomic.Pointer[documents]
		requests, success, fail atomic.Uint64
		last                    atomic.Int64
	}
)

// New loads the reader without waiting for the upstream.
func New(cfg cv.Config, log *slog.Logger) (*Server, error) {
	if !cfg.PDF || !cfg.Contact || cfg.SkillLevels == nil {
		return nil, fmt.Errorf("missing PDF variant")
	}
	reader, err := cv.NewReader(cfg)
	if err != nil {
		return nil, err
	}
	return &Server{reader: reader, levels: *cfg.SkillLevels, log: log}, nil
}

// Refresh publishes both formats together. The next interval retries a failed round.
func (s *Server) Refresh(ctx context.Context) {
	if err := s.update(ctx); err != nil {
		s.fail.Add(1)
		s.log.WarnContext(ctx, "CV refresh failed")
		return
	}
	s.last.Store(time.Now().Unix())
	s.success.Add(1)
}

func (s *Server) update(ctx context.Context) error {
	if err := s.reader.Refresh(ctx); err != nil {
		return err
	}
	next := documents{}
	for _, lang := range []string{"de", "en"} {
		snapshot, ok := s.reader.Snapshot(lang)
		if !ok {
			return fmt.Errorf("missing snapshot")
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
			return fmt.Errorf("missing PDF")
		}
		next["/v1/cv.pdf"+lang] = encode(w.Body.Bytes())
	}
	s.current.Store(&next)
	return nil
}

// Metrics writes the Prometheus text representation.
func (s *Server) Metrics(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; version=0.0.4")
	_, _ = fmt.Fprintf(w, `simon_ostendorf_api_requests_total %d
simon_ostendorf_api_refreshes_total{result="success"} %d
simon_ostendorf_api_refreshes_total{result="failure"} %d
simon_ostendorf_api_last_success_timestamp_seconds %d
`, s.requests.Load(), s.success.Load(), s.fail.Load(), s.last.Load())
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	start := time.Now()
	id := s.requests.Add(1)
	path := strings.TrimPrefix(r.URL.Path, "/api/")
	if path != r.URL.Path {
		path = "/" + path
	}
	switch path {
	case "/healthz", "/readyz", "/v1/cv", "/v1/cv.pdf":
	default:
		path = "unknown"
	}
	status := respond(w, r, path, s.current.Load())
	s.log.InfoContext(r.Context(), "request", "request_id", id, "method", r.Method, "path", path, "status", status, "duration", time.Since(start))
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
