// SPDX-License-Identifier: Apache-2.0
package httpserver_test

import (
	"bytes"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	cv "github.com/ostendorf-cloud/cv"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/httpserver"
)

func TestService(t *testing.T) {
	for _, levels := range []bool{false, true} {
		t.Run(strconv.FormatBool(levels), func(t *testing.T) {
			t.Parallel()
			var offline atomic.Bool
			upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.Header.Get("Authorization") != "Bearer fixture" {
					t.Error("wrong credential")
				}
				if offline.Load() {
					http.Error(w, "fixture", http.StatusServiceUnavailable)
					return
				}
				q := r.URL.Query()
				lang := "de"
				if q.Get("lang") == "en" {
					lang = "en"
				}
				switch r.URL.Path {
				case "/v1/cv":
					fmt.Fprintf(w, `{"schema_version":1,"language":%q,"experience":[{}],"projects":[],"skills":[{"level":"expert"}],"languages":[{"level":"working"}]}`, lang)
				case "/v1/projects":
					fmt.Fprint(w, `{"items":[]}`)
				case "/v1/cv.pdf":
					if q.Get("contact") != "true" || q.Get("skill_levels") != strconv.FormatBool(levels) {
						t.Error("wrong variant")
					}
					fmt.Fprint(w, "%PDF-"+lang)
				default:
					t.Error("unknown path")
				}
			}))
			t.Cleanup(upstream.Close)
			file := t.TempDir() + "/reader"
			if err := os.WriteFile(file, []byte("fixture"), 0o600); err != nil {
				t.Fatal(err)
			}
			var logs bytes.Buffer
			s, err := httpserver.New(cv.Config{BaseURL: upstream.URL, TokenFile: file, RefreshInterval: time.Minute, Contact: true, PDF: true, SkillLevels: &levels}, "", slog.New(slog.NewJSONHandler(&logs, nil)))
			if err != nil {
				t.Fatal(err)
			}
			call := func(method, path, tag string, status int, want string) *httptest.ResponseRecorder {
				t.Helper()
				r := httptest.NewRequestWithContext(t.Context(), method, path, nil)
				r.Header.Set("If-None-Match", tag)
				w := httptest.NewRecorder()
				s.ServeHTTP(w, r)
				if w.Code != status || !strings.Contains(w.Body.String(), want) || strings.Contains(w.Body.String(), "fixture") || ((method == "HEAD" || status == 304) && w.Body.Len() != 0) {
					t.Fatalf("%s %s: %d %s", method, path, w.Code, w.Body)
				}
				return w
			}
			call("GET", "/healthz", "", 200, "")
			call("GET", "/readyz", "", 200, "")
			call("GET", "/v1/cv?lang=en", "", 503, "data_unavailable")
			call("GET", "/v1/cv.pdf?lang=en", "", 503, "pdf_unavailable")
			call("GET", "/fixture", "", 404, "not_found")
			if call("POST", "/v1/cv", "", 405, "method_not_allowed").Header().Get("Allow") != "GET, HEAD" {
				t.Fatal("allow")
			}
			for _, q := range []string{"", "lang=fr", "lang=en&contact=fixture", "lang=de&skill_levels=true", "lang=en&lang=en"} {
				call("GET", "/v1/cv?"+q, "", 400, "invalid_request")
			}
			if !s.Refresh(t.Context()) {
				t.Fatal("the refresh failed")
			}
			offline.Store(true)
			if s.Refresh(t.Context()) {
				t.Fatal("the refresh passed without the upstream")
			}
			if !strings.Contains(logs.String(), `"error":"/cv?lang=de: cv: upstream status 503"`) {
				t.Errorf("the log lacks the reason: %s", logs.String())
			}
			for _, lang := range []string{"de", "en"} {
				for path, want := range map[string]string{"/api/v1/cv": "working", "/v1/cv.pdf": "%PDF-" + lang} {
					url := path + "?lang=" + lang
					w := call("GET", url, "", 200, want)
					if want == "working" && strings.Contains(w.Body.String(), "expert") != levels {
						t.Fatal("wrong level")
					}
					if want != "working" && w.Header().Get("Content-Disposition") != `attachment; filename="cv.`+lang+`.pdf"` {
						t.Fatal("wrong disposition")
					}
					tag := w.Header().Get("ETag")
					if tag == "" || call("HEAD", url, "", 200, "").Header().Get("ETag") != tag {
						t.Fatal("etag")
					}
					call("GET", url, tag, 304, "")
				}
			}
			if strings.Contains(logs.String(), "fixture") {
				t.Error("sensitive log")
			}
		})
	}
}

func newOffline(t *testing.T, pageOrigin string, logs *bytes.Buffer) *httpserver.Server {
	t.Helper()
	upstream := httptest.NewServer(http.NotFoundHandler())
	t.Cleanup(upstream.Close)
	file := t.TempDir() + "/reader"
	if err := os.WriteFile(file, []byte("fixture"), 0o600); err != nil {
		t.Fatal(err)
	}
	levels := false
	s, err := httpserver.New(cv.Config{BaseURL: upstream.URL, TokenFile: file, RefreshInterval: time.Minute, Contact: true, PDF: true, SkillLevels: &levels}, pageOrigin, slog.New(slog.NewJSONHandler(logs, nil)))
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func send(t *testing.T, h http.Handler, method, path, id string) *httptest.ResponseRecorder {
	t.Helper()
	r := httptest.NewRequestWithContext(t.Context(), method, path, nil)
	r.Header.Set("X-Request-ID", id)
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}

func TestPageOrigin(t *testing.T) {
	t.Parallel()
	const page = "https://example.test"
	for _, tc := range []struct {
		name, setting, sent, path string
		status                    int
		allow, vary               string
	}{
		{"the page reads from the API host", page, page, "/v1/cv?lang=de", 503, page, "Origin"},
		{"the page sees a refusal", page, page, "/v1/cv?lang=fr", 400, page, "Origin"},
		{"another site", page, "https://evil.test", "/v1/cv?lang=de", 503, "", "Origin"},
		{"a subdomain of the page", page, "https://www.example.test", "/v1/cv?lang=de", 503, "", "Origin"},
		{"the page without TLS", page, "http://example.test", "/v1/cv?lang=de", 503, "", "Origin"},
		{"no origin", page, "", "/v1/cv?lang=de", 503, "", "Origin"},
		{"the API host has no prefix", page, page, "/api/v1/cv?lang=de", 404, page, "Origin"},
		{"one host", "", page, "/api/v1/cv?lang=de", 503, "", ""},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			var logs bytes.Buffer
			s := newOffline(t, tc.setting, &logs)
			r := httptest.NewRequestWithContext(t.Context(), "GET", tc.path, nil)
			r.Header.Set("Origin", tc.sent)
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)
			h := w.Header()
			if w.Code != tc.status || h.Get("Access-Control-Allow-Origin") != tc.allow || h.Get("Vary") != tc.vary {
				t.Errorf("status %d, headers %v", w.Code, h)
			}
			if h.Get("Access-Control-Allow-Credentials") != "" {
				t.Error("credentials are allowed")
			}
		})
	}
}

func TestRequestID(t *testing.T) {
	t.Parallel()
	var logs bytes.Buffer
	s := newOffline(t, "", &logs)
	seen := map[string]bool{}
	for _, sent := range []string{"", "", "with space", strings.Repeat("a", 65)} {
		id := send(t, s, "GET", "/v1/cv?lang=de", sent).Header().Get("X-Request-ID")
		if len(id) < 16 || id == sent || seen[id] {
			t.Errorf("sent %q, got %q", sent, id)
		}
		seen[id] = true
		if !strings.Contains(logs.String(), `"request_id":"`+id+`"`) {
			t.Errorf("the log lacks %q", id)
		}
	}
	if id := send(t, s, "GET", "/v1/cv?lang=de", "proxy-1.a_B").Header().Get("X-Request-ID"); id != "proxy-1.a_B" {
		t.Errorf("the ID of the proxy became %q", id)
	}
}

func TestMetrics(t *testing.T) {
	t.Parallel()
	var logs bytes.Buffer
	s := newOffline(t, "", &logs)
	for _, r := range []struct {
		method, path string
		status       int
	}{
		{"GET", "/healthz", 200},
		{"GET", "/api/v1/cv?lang=de", 503},
		{"HEAD", "/v1/cv.pdf?lang=de", 503},
		{"GET", "/one", 404},
		{"GET", "/two", 404},
		{"BREW", "/v1/cv", 405},
	} {
		if w := send(t, s, r.method, r.path, ""); w.Code != r.status {
			t.Fatalf("%s %s: %d", r.method, r.path, w.Code)
		}
	}
	if s.Refresh(t.Context()) {
		t.Fatal("the refresh passed without an upstream")
	}
	w := send(t, s.Metrics(), "GET", "/metrics", "")
	if w.Code != 200 {
		t.Fatalf("status %d", w.Code)
	}
	for _, want := range []string{
		"# HELP simon_ostendorf_api_requests_total ",
		"# TYPE simon_ostendorf_api_requests_total counter",
		"# TYPE simon_ostendorf_api_request_duration_seconds histogram",
		"# TYPE simon_ostendorf_api_refreshes_total counter",
		"# TYPE simon_ostendorf_api_last_success_timestamp_seconds gauge",
		`simon_ostendorf_api_requests_total{method="GET",route="/healthz",status="200"} 1`,
		`simon_ostendorf_api_requests_total{method="GET",route="/v1/cv",status="503"} 1`,
		`simon_ostendorf_api_requests_total{method="HEAD",route="/v1/cv.pdf",status="503"} 1`,
		`simon_ostendorf_api_requests_total{method="GET",route="unknown",status="404"} 2`,
		`simon_ostendorf_api_requests_total{method="other",route="/v1/cv",status="405"} 1`,
		`simon_ostendorf_api_request_duration_seconds_count{method="GET",route="unknown"} 2`,
		`simon_ostendorf_api_refreshes_total{result="success"} 0`,
		`simon_ostendorf_api_refreshes_total{result="failure"} 1`,
		"simon_ostendorf_api_last_success_timestamp_seconds 0",
	} {
		if !strings.Contains(w.Body.String(), want) {
			t.Errorf("metrics lack %s", want)
		}
	}
	for _, foreign := range []string{"BREW", "/one", "fixture"} {
		if strings.Contains(w.Body.String(), foreign) {
			t.Errorf("metrics hold %s", foreign)
		}
	}
}
