package main

import (
	"bytes"
	"cmp"
	"encoding/json"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strings"
	"testing"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/apiconfig"
)

// testContactTo is the invented recipient of every contact mail a test sends,
// on the reserved domain example.test. CONTACT_TO has no default.
const testContactTo = "inbox@example.test"

// withDefaults fills every field of cfg a test left zero from the defaults
// apiconfig.Load applies to an environment holding only the required
// CONTACT_TO, so a test names only what it cares about.
func withDefaults(t *testing.T, cfg apiconfig.Config) apiconfig.Config {
	t.Helper()
	d, err := apiconfig.Load(func(key string) string {
		if key == "CONTACT_TO" {
			return testContactTo
		}
		return ""
	})
	if err != nil {
		t.Fatal(err)
	}
	cfg.SiteURL = cmp.Or(cfg.SiteURL, d.SiteURL)
	cfg.ContactTo = cmp.Or(cfg.ContactTo, d.ContactTo)
	cfg.ContactFrom = cmp.Or(cfg.ContactFrom, d.ContactFrom)
	cfg.RateLimitBurst = cmp.Or(cfg.RateLimitBurst, d.RateLimitBurst)
	cfg.RateLimitPer = cmp.Or(cfg.RateLimitPer, d.RateLimitPer)
	cfg.ChallengeRateLimitBurst = cmp.Or(cfg.ChallengeRateLimitBurst, d.ChallengeRateLimitBurst)
	cfg.ChallengeRateLimitPer = cmp.Or(cfg.ChallengeRateLimitPer, d.ChallengeRateLimitPer)
	cfg.ContactRateLimitBurst = cmp.Or(cfg.ContactRateLimitBurst, d.ContactRateLimitBurst)
	cfg.ContactRateLimitPer = cmp.Or(cfg.ContactRateLimitPer, d.ContactRateLimitPer)
	cfg.MailRateLimitBurst = cmp.Or(cfg.MailRateLimitBurst, d.MailRateLimitBurst)
	cfg.MailRateLimitPer = cmp.Or(cfg.MailRateLimitPer, d.MailRateLimitPer)
	return cfg
}

// newTestApp builds the API with a logger writing into the returned buffer.
func newTestApp(t *testing.T, cfg apiconfig.Config, opts ...appOption) (*app, *bytes.Buffer) {
	t.Helper()
	var logs bytes.Buffer
	logger := slog.New(slog.NewTextHandler(&logs, nil))
	a, err := newApp(withDefaults(t, cfg), logger, opts...)
	if err != nil {
		t.Fatal(err)
	}
	// govue logs one warning while building a contact form that is not
	// configured. The tests below read the request log only.
	logs.Reset()
	return a, &logs
}

func get(t *testing.T, h http.Handler, method, target string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequestWithContext(t.Context(), method, target, nil)
	req.RemoteAddr = "203.0.113.7:4000"
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func TestEveryPublicPathAnswersAJSON404(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})

	for _, path := range []string{"/", "/api/v1/anything", "/de/", "/healthz", "/metrics", "/nope"} {
		for _, method := range []string{http.MethodGet, http.MethodPost} {
			t.Run(method+" "+path, func(t *testing.T) {
				t.Parallel()

				rec := get(t, a.handler, method, path)
				if rec.Code != http.StatusNotFound {
					t.Fatalf("status = %d, want 404", rec.Code)
				}
				if ct := rec.Header().Get("Content-Type"); !strings.HasPrefix(ct, "application/json") {
					t.Errorf("Content-Type = %q, want JSON", ct)
				}
				var body struct {
					Error struct {
						Code string `json:"code"`
					} `json:"error"`
				}
				if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
					t.Fatalf("body %q is not JSON: %v", rec.Body.String(), err)
				}
				if body.Error.Code != "not_found" {
					t.Errorf("error code = %q, want not_found", body.Error.Code)
				}
			})
		}
	}
}

func TestCVRoutesAnswer503NotConfiguredWithoutACVDURL(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})

	for _, path := range []string{"/api/cv", "/api/cv?lang=de", "/api/cv.pdf", "/api/cv.pdf?lang=en"} {
		t.Run(path, func(t *testing.T) {
			t.Parallel()

			rec := get(t, a.handler, http.MethodGet, path)
			if rec.Code != http.StatusServiceUnavailable {
				t.Fatalf("status = %d, want 503", rec.Code)
			}
			var body struct {
				Error struct {
					Code string `json:"code"`
				} `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
				t.Fatalf("body %q is not JSON: %v", rec.Body.String(), err)
			}
			if body.Error.Code != "not_configured" {
				t.Errorf("error code = %q, want not_configured", body.Error.Code)
			}
		})
	}
}

func TestCVRoutesServeWhatCVDServes(t *testing.T) {
	t.Parallel()

	cvd := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/v1/cv":
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"schema_version":1,"language":"` + r.URL.Query().Get("lang") + `","contact":{"email":"me@example.test"}}`))
		case "/api/v1/cv.pdf":
			w.Header().Set("Content-Type", "application/pdf")
			_, _ = w.Write([]byte("%PDF-1.7 test"))
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	t.Cleanup(cvd.Close)

	a, _ := newTestApp(t, apiconfig.Config{CVDURL: cvd.URL})

	tests := []struct {
		name     string
		method   string
		path     string
		wantCode int
		wantType string
		wantBody string
	}{
		{"json", http.MethodGet, "/api/cv?lang=de", http.StatusOK, "application/json", `"language":"de"`},
		{"pdf", http.MethodGet, "/api/cv.pdf?lang=en", http.StatusOK, "application/pdf", "%PDF-1.7 test"},
		{"bad language", http.MethodGet, "/api/cv?lang=fr", http.StatusBadRequest, "application/json", `"invalid_argument"`},
		{"wrong method", http.MethodPost, "/api/cv", http.StatusMethodNotAllowed, "application/json", `"method_not_allowed"`},
		{"trailing slash is no route", http.MethodGet, "/api/cv/", http.StatusNotFound, "application/json", `"not_found"`},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			rec := get(t, a.handler, tc.method, tc.path)
			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d: %s", rec.Code, tc.wantCode, rec.Body)
			}
			if ct := rec.Header().Get("Content-Type"); !strings.HasPrefix(ct, tc.wantType) {
				t.Errorf("Content-Type = %q, want %q", ct, tc.wantType)
			}
			if !strings.Contains(rec.Body.String(), tc.wantBody) {
				t.Errorf("body = %q, want it to contain %q", rec.Body, tc.wantBody)
			}
			if rec.Header().Get("Content-Security-Policy") == "" {
				t.Error("the security headers are missing")
			}
		})
	}
}

func TestAPIFailsToBuildOnAnUnusableCVDURL(t *testing.T) {
	t.Parallel()

	logger := slog.New(slog.NewTextHandler(&bytes.Buffer{}, nil))
	if _, err := newApp(apiconfig.Config{CVDURL: "not a url"}, logger); err == nil {
		t.Error("newApp error = nil, want an error")
	}
}

func TestPublicAnswerCarriesTheSecurityHeaders(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})
	rec := get(t, a.handler, http.MethodGet, "/api/v1/x")

	for _, name := range []string{"Strict-Transport-Security", "X-Content-Type-Options", "Content-Security-Policy"} {
		if rec.Header().Get(name) == "" {
			t.Errorf("%s is missing", name)
		}
	}
	if rec.Header().Get("X-Request-Id") == "" {
		t.Error("X-Request-Id is missing")
	}
}

func TestPlainHTTPDropsOnlyHSTS(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{AllowPlainHTTP: true})
	rec := get(t, a.handler, http.MethodGet, "/")

	if got := rec.Header().Get("Strict-Transport-Security"); got != "" {
		t.Errorf("Strict-Transport-Security = %q, want none", got)
	}
	if rec.Header().Get("X-Content-Type-Options") == "" {
		t.Error("X-Content-Type-Options is missing")
	}
}

func TestAdminListenerServesHealthAndMetricsOnly(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})

	for _, path := range []string{"/healthz", "/readyz"} {
		if rec := get(t, a.admin, http.MethodGet, path); rec.Code != http.StatusOK {
			t.Errorf("GET %s = %d, want 200", path, rec.Code)
		}
	}

	// The public chain has counted one request by now.
	get(t, a.handler, http.MethodGet, "/nope")
	rec := get(t, a.admin, http.MethodGet, "/metrics")
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /metrics = %d, want 200", rec.Code)
	}
	if !strings.Contains(rec.Body.String(), "http_requests_total") {
		t.Errorf("metrics lack the request counter:\n%s", rec.Body.String())
	}

	if rec := get(t, a.admin, http.MethodGet, "/nope"); rec.Code != http.StatusNotFound {
		t.Errorf("GET /nope on admin = %d, want 404", rec.Code)
	}
}

func TestPublicListenerDoesNotServeProbesOrMetrics(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})
	for _, path := range []string{"/healthz", "/readyz", "/metrics"} {
		if rec := get(t, a.handler, http.MethodGet, path); rec.Code != http.StatusNotFound {
			t.Errorf("GET %s on the public listener = %d, want 404", path, rec.Code)
		}
	}
}

func TestDrainFailsReadinessButNotLiveness(t *testing.T) {
	t.Parallel()

	a, _ := newTestApp(t, apiconfig.Config{})
	a.health.Drain()

	if rec := get(t, a.admin, http.MethodGet, "/readyz"); rec.Code != http.StatusServiceUnavailable {
		t.Errorf("GET /readyz while draining = %d, want 503", rec.Code)
	}
	if rec := get(t, a.admin, http.MethodGet, "/healthz"); rec.Code != http.StatusOK {
		t.Errorf("GET /healthz while draining = %d, want 200", rec.Code)
	}
}

func TestAccessLogWritesOneLineWithThePatternAndNeverTheQuery(t *testing.T) {
	t.Parallel()

	a, logs := newTestApp(t, apiconfig.Config{})
	get(t, a.handler, http.MethodGet, "/api/v1/secret-path?token=s3cr3t")

	lines := strings.Split(strings.TrimSpace(logs.String()), "\n")
	if len(lines) != 1 {
		t.Fatalf("logged %d lines, want 1:\n%s", len(lines), logs.String())
	}
	line := lines[0]
	if !strings.Contains(line, "status=404") {
		t.Errorf("line lacks the status: %s", line)
	}
	for _, leaked := range []string{"s3cr3t", "secret-path", "token="} {
		if strings.Contains(line, leaked) {
			t.Errorf("line leaks %q: %s", leaked, line)
		}
	}
}

func TestAccessLogResolvesTheClientBehindATrustedProxy(t *testing.T) {
	t.Parallel()

	a, logs := newTestApp(t, apiconfig.Config{TrustedProxies: []netip.Prefix{netip.MustParsePrefix("203.0.113.0/24")}})

	req := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
	req.RemoteAddr = "203.0.113.7:4000"
	req.Header.Set("X-Forwarded-For", "198.51.100.9")
	a.handler.ServeHTTP(httptest.NewRecorder(), req)

	if !strings.Contains(logs.String(), "client=198.51.100.9") {
		t.Errorf("log does not name the forwarded client:\n%s", logs.String())
	}
}

func TestAccessLogSkipsTheProbes(t *testing.T) {
	t.Parallel()

	a, logs := newTestApp(t, apiconfig.Config{})
	get(t, a.admin, http.MethodGet, "/healthz")
	get(t, a.admin, http.MethodGet, "/readyz")

	if logs.Len() != 0 {
		t.Errorf("probes were logged:\n%s", logs.String())
	}
}
