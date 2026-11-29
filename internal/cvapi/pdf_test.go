package cvapi

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ostendorf-cloud/cv/client"
)

const pdfBody = "%PDF-1.7\nfake body for a test\n%%EOF\n"

// upstream records what cvd was asked and answers with a canned reply.
type upstream struct {
	mu   sync.Mutex
	seen []*http.Request
	h    http.HandlerFunc
}

func (u *upstream) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	u.mu.Lock()
	u.seen = append(u.seen, r.Clone(r.Context()))
	u.mu.Unlock()
	u.h(w, r)
}

func (u *upstream) requests() []*http.Request {
	u.mu.Lock()
	defer u.mu.Unlock()
	return append([]*http.Request(nil), u.seen...)
}

// newUpstream starts a fake cvd answering with h and returns it with a
// service pointed at it.
func newUpstream(t *testing.T, h http.HandlerFunc) (*upstream, *httptest.Server, *Service) {
	t.Helper()
	u := &upstream{h: h}
	srv := httptest.NewServer(u)
	t.Cleanup(srv.Close)
	s, err := New(srv.URL)
	if err != nil {
		t.Fatal(err)
	}
	return u, srv, s
}

func servePDF(contentType string, body []byte) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) {
		if contentType != "" {
			w.Header().Set("Content-Type", contentType)
		}
		w.Header().Set("Content-Disposition", `attachment; filename="not-ours.pdf"`)
		_, _ = w.Write(body) // a failed write shows as a failed read in the test
	}
}

func TestService_HandlePDF(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		target   string
		method   string
		upstream http.HandlerFunc
		wantCode int
		wantErr  string
		wantFile string
		wantLang string
	}{
		{
			name: "default language", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: servePDF("application/pdf", []byte(pdfBody)),
			wantCode: http.StatusOK, wantFile: "cv.en.pdf", wantLang: "en",
		},
		{
			name: "german", target: "/api/cv.pdf?lang=de", method: http.MethodGet,
			upstream: servePDF("application/pdf", []byte(pdfBody)),
			wantCode: http.StatusOK, wantFile: "cv.de.pdf", wantLang: "de",
		},
		{
			name: "content type with a parameter", target: "/api/cv.pdf?lang=en", method: http.MethodGet,
			upstream: servePDF("application/pdf; charset=binary", []byte(pdfBody)),
			wantCode: http.StatusOK, wantFile: "cv.en.pdf", wantLang: "en",
		},
		{
			name: "head", target: "/api/cv.pdf?lang=en", method: http.MethodHead,
			upstream: servePDF("application/pdf", []byte(pdfBody)),
			wantCode: http.StatusOK, wantFile: "cv.en.pdf", wantLang: "en",
		},
		{
			name: "wrong content type", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: servePDF("text/html", []byte("<html>not a pdf</html>")),
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "no content type", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: func(w http.ResponseWriter, _ *http.Request) {
				w.Header()["Content-Type"] = nil // stops the server from sniffing one
				_, _ = w.Write([]byte(pdfBody))
			},
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "a type that only starts like a pdf", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: servePDF("application/pdfx", []byte(pdfBody)),
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "cvd says not found", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusNotFound) },
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "cvd has no pdf", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusServiceUnavailable) },
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "cvd fails", target: "/api/cv.pdf", method: http.MethodGet,
			upstream: func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusInternalServerError) },
			wantCode: http.StatusServiceUnavailable, wantErr: "unavailable",
		},
		{
			name: "unknown language", target: "/api/cv.pdf?lang=fr", method: http.MethodGet,
			wantCode: http.StatusBadRequest, wantErr: "invalid_argument",
		},
		{
			name: "repeated language", target: "/api/cv.pdf?lang=de&lang=en", method: http.MethodGet,
			wantCode: http.StatusBadRequest, wantErr: "invalid_argument",
		},
		{
			name: "wrong method", target: "/api/cv.pdf", method: http.MethodPost,
			wantCode: http.StatusMethodNotAllowed, wantErr: "method_not_allowed",
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			up, srv, s := newUpstream(t, tc.upstream)
			rec := serveRoute(t, s.HandlePDF, tc.method, tc.target)

			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d: %s", rec.Code, tc.wantCode, rec.Body)
			}
			if tc.wantErr != "" {
				if got := errorCode(t, rec); got != tc.wantErr {
					t.Errorf("error code = %q, want %q", got, tc.wantErr)
				}
				if strings.Contains(rec.Body.String(), srv.URL) || strings.Contains(rec.Body.String(), "%PDF") {
					t.Errorf("the error carries the upstream URL or body: %s", rec.Body)
				}
				if tc.wantCode != http.StatusServiceUnavailable && len(up.requests()) != 0 {
					t.Errorf("a refused request reached cvd: %d requests", len(up.requests()))
				}
				return
			}

			h := rec.Header()
			if got := h.Get("Content-Type"); got != "application/pdf" {
				t.Errorf("Content-Type = %q, want application/pdf", got)
			}
			if want := `inline; filename="` + tc.wantFile + `"`; h.Get("Content-Disposition") != want {
				t.Errorf("Content-Disposition = %q, want %q (never cvd's)", h.Get("Content-Disposition"), want)
			}
			if got := h.Get("Content-Language"); got != tc.wantLang {
				t.Errorf("Content-Language = %q, want %q", got, tc.wantLang)
			}
			if got := h.Get("Content-Length"); got != strconv.Itoa(len(pdfBody)) {
				t.Errorf("Content-Length = %q, want %d", got, len(pdfBody))
			}
			if tc.method == http.MethodHead {
				if rec.Body.Len() != 0 {
					t.Errorf("HEAD answered a body of %d bytes", rec.Body.Len())
				}
				return
			}
			if rec.Body.String() != pdfBody {
				t.Errorf("body = %q, want the upstream bytes", rec.Body)
			}
		})
	}
}

func TestService_HandlePDF_sizeCap(t *testing.T) {
	t.Parallel()

	const limit = 64

	tests := []struct {
		name     string
		upstream http.HandlerFunc
		wantCode int
	}{
		{
			name:     "exactly the cap",
			upstream: servePDF("application/pdf", bytes.Repeat([]byte("x"), limit)),
			wantCode: http.StatusOK,
		},
		{
			name:     "one byte over, announced",
			upstream: servePDF("application/pdf", bytes.Repeat([]byte("x"), limit+1)),
			wantCode: http.StatusServiceUnavailable,
		},
		{
			name: "far over, not announced",
			upstream: func(w http.ResponseWriter, _ *http.Request) {
				w.Header().Set("Content-Type", "application/pdf")
				w.WriteHeader(http.StatusOK)
				// Flushing makes the server chunk the body: no Content-Length.
				if err := http.NewResponseController(w).Flush(); err != nil {
					return
				}
				for range 100 {
					if _, err := w.Write(bytes.Repeat([]byte("x"), 1024)); err != nil {
						return
					}
				}
			},
			wantCode: http.StatusServiceUnavailable,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			_, _, s := newUpstream(t, tc.upstream)
			s.maxPDF = limit

			rec := serveRoute(t, s.HandlePDF, http.MethodGet, "/api/cv.pdf")
			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d", rec.Code, tc.wantCode)
			}
			if tc.wantCode == http.StatusOK && rec.Body.Len() != limit {
				t.Errorf("body is %d bytes, want %d", rec.Body.Len(), limit)
			}
		})
	}
}

func TestService_HandlePDF_slowUpstream(t *testing.T) {
	t.Parallel()

	_, _, s := newUpstream(t, func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/pdf")
		select {
		case <-r.Context().Done():
		case <-time.After(5 * time.Second):
		}
	})
	s.timeout = 50 * time.Millisecond

	rec := serveRoute(t, s.HandlePDF, http.MethodGet, "/api/cv.pdf")
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", rec.Code)
	}
}

func TestService_HandlePDF_refusesRedirects(t *testing.T) {
	t.Parallel()

	// The redirect target is another server: following it would fetch from a
	// host nobody configured.
	elsewhere := &upstream{h: servePDF("application/pdf", []byte(pdfBody))}
	target := httptest.NewServer(elsewhere)
	t.Cleanup(target.Close)

	_, _, s := newUpstream(t, func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, target.URL+"/cv.pdf", http.StatusFound)
	})

	rec := serveRoute(t, s.HandlePDF, http.MethodGet, "/api/cv.pdf")
	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", rec.Code)
	}
	if n := len(elsewhere.requests()); n != 0 {
		t.Errorf("the redirect was followed: %d requests to the other host", n)
	}
}

// TestService_upstreamURLIgnoresTheRequest proves that the only request value
// reaching cvd is the checked language: path, query and headers of the call to
// cvd come from constants and the configured base URL.
func TestService_upstreamURLIgnoresTheRequest(t *testing.T) {
	t.Parallel()

	hostile := "&url=http://evil.test/x&path=../../etc/passwd&base=http://evil.test&lang2=de"

	type route struct {
		name       string
		call       func(*Service) func(http.ResponseWriter, *http.Request) error
		respond    http.HandlerFunc
		wantPath   string
		wantAccept string
	}
	routes := []route{
		{
			name:       "pdf",
			call:       func(s *Service) func(http.ResponseWriter, *http.Request) error { return s.HandlePDF },
			respond:    servePDF("application/pdf", []byte(pdfBody)),
			wantPath:   "/prefix/api/v1/cv.pdf",
			wantAccept: "application/pdf",
		},
		{
			name: "json",
			call: func(s *Service) func(http.ResponseWriter, *http.Request) error { return s.HandleJSON },
			respond: func(w http.ResponseWriter, r *http.Request) {
				w.Header().Set("Content-Type", "application/json")
				_ = json.NewEncoder(w).Encode(client.Document{SchemaVersion: 1, Language: r.URL.Query().Get("lang")})
			},
			wantPath:   "/prefix/api/v1/cv",
			wantAccept: "application/json",
		},
	}

	for _, rt := range routes {
		for _, lang := range []string{"de", "en"} {
			t.Run(rt.name+" "+lang, func(t *testing.T) {
				t.Parallel()

				up := &upstream{h: rt.respond}
				srv := httptest.NewServer(up)
				t.Cleanup(srv.Close)
				s, err := New(srv.URL + "/prefix")
				if err != nil {
					t.Fatal(err)
				}

				req := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/api/cv?lang="+lang+hostile, nil)
				req.Header.Set("Cookie", "session=s3cr3t")
				req.Header.Set("Authorization", "Bearer s3cr3t")
				req.Header.Set("X-Forwarded-For", "198.51.100.9")
				req.Header.Set("Host", "evil.test")
				req.Host = "evil.test"
				rec := httptest.NewRecorder()
				if err := rt.call(s)(rec, req); err != nil {
					t.Fatalf("handler error = %v", err)
				}
				if rec.Code != http.StatusOK {
					t.Fatalf("status = %d, want 200: %s", rec.Code, rec.Body)
				}

				seen := up.requests()
				if len(seen) != 1 {
					t.Fatalf("cvd got %d requests, want 1", len(seen))
				}
				got := seen[0]
				if got.Method != http.MethodGet {
					t.Errorf("method = %q, want GET", got.Method)
				}
				if got.URL.Path != rt.wantPath {
					t.Errorf("path = %q, want %q", got.URL.Path, rt.wantPath)
				}
				if got.URL.RawQuery != "lang="+lang {
					t.Errorf("query = %q, want only lang=%s", got.URL.RawQuery, lang)
				}
				if got.Host != strings.TrimPrefix(srv.URL, "http://") {
					t.Errorf("host = %q, want the configured one", got.Host)
				}
				if got.Header.Get("Accept") != rt.wantAccept {
					t.Errorf("Accept = %q, want %q", got.Header.Get("Accept"), rt.wantAccept)
				}
				for _, name := range []string{"Cookie", "Authorization", "X-Forwarded-For"} {
					if v := got.Header.Get(name); v != "" {
						t.Errorf("%s = %q reached cvd", name, v)
					}
				}
			})
		}
	}
}
