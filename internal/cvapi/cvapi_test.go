package cvapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/ostendorf-cloud/cv/client"
	"github.com/ostendorf-cloud/govue/api"
)

// errorCode decodes govue's error shape and returns its code.
func errorCode(t *testing.T, rec *httptest.ResponseRecorder) string {
	t.Helper()
	var body struct {
		Error struct {
			Code string `json:"code"`
		} `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("body %q is not the error shape: %v", rec.Body.String(), err)
	}
	return body.Error.Code
}

// serveRoute runs one route of s through govue's handler adapter, like app.go.
func serveRoute(t *testing.T, route func(http.ResponseWriter, *http.Request) error, method, target string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequestWithContext(t.Context(), method, target, nil)
	rec := httptest.NewRecorder()
	api.Handle(route).ServeHTTP(rec, req)
	return rec
}

func TestService_HandleJSON(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name      string
		method    string
		target    string
		replies   map[string][]reply // per language, nil means the source is never asked
		wantCode  int
		wantError string
		wantMark  string
		wantLang  string
	}{
		{
			name:     "no lang means english",
			method:   http.MethodGet,
			target:   "/api/cv",
			replies:  map[string][]reply{"en": {fresh("english", "")}},
			wantCode: http.StatusOK, wantMark: "english", wantLang: "en",
		},
		{
			name:     "german",
			method:   http.MethodGet,
			target:   "/api/cv?lang=de",
			replies:  map[string][]reply{"de": {fresh("deutsch", "")}},
			wantCode: http.StatusOK, wantMark: "deutsch", wantLang: "de",
		},
		{
			name:     "english",
			method:   http.MethodGet,
			target:   "/api/cv?lang=en",
			replies:  map[string][]reply{"en": {fresh("english", "")}},
			wantCode: http.StatusOK, wantMark: "english", wantLang: "en",
		},
		{
			name:     "head",
			method:   http.MethodHead,
			target:   "/api/cv?lang=en",
			replies:  map[string][]reply{"en": {fresh("english", "")}},
			wantCode: http.StatusOK, wantLang: "en",
		},
		{
			name:     "unknown parameters are ignored",
			method:   http.MethodGet,
			target:   "/api/cv?lang=de&x=1&url=http://evil.test",
			replies:  map[string][]reply{"de": {fresh("deutsch", "")}},
			wantCode: http.StatusOK, wantMark: "deutsch", wantLang: "de",
		},
		{name: "unknown language", method: http.MethodGet, target: "/api/cv?lang=fr", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "empty language", method: http.MethodGet, target: "/api/cv?lang=", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "upper case language", method: http.MethodGet, target: "/api/cv?lang=DE", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "language list", method: http.MethodGet, target: "/api/cv?lang=de,en", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "repeated language", method: http.MethodGet, target: "/api/cv?lang=de&lang=en", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "path in the language", method: http.MethodGet, target: "/api/cv?lang=../../x", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "malformed query", method: http.MethodGet, target: "/api/cv?lang=%zz", wantCode: http.StatusBadRequest, wantError: "invalid_argument"},
		{name: "wrong method", method: http.MethodPost, target: "/api/cv", wantCode: http.StatusMethodNotAllowed, wantError: "method_not_allowed"},
		{
			name:    "nothing was ever loaded",
			method:  http.MethodGet,
			target:  "/api/cv",
			replies: map[string][]reply{"en": {failing}}, wantCode: http.StatusServiceUnavailable, wantError: api.CodeUnavailable,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			s, err := New("https://cvd.example.test")
			if err != nil {
				t.Fatal(err)
			}
			sources := map[string]*fakeSource{}
			for lang, replies := range tc.replies {
				sources[lang] = &fakeSource{replies: replies}
				s.sources[lang].src = sources[lang]
			}
			// A source nobody configured must stay untouched.
			for lang, c := range s.sources {
				if _, ok := sources[lang]; !ok {
					sources[lang] = &fakeSource{replies: []reply{failing}}
					c.src = sources[lang]
				}
			}

			rec := serveRoute(t, s.HandleJSON, tc.method, tc.target)

			if rec.Code != tc.wantCode {
				t.Fatalf("status = %d, want %d: %s", rec.Code, tc.wantCode, rec.Body)
			}
			if tc.wantError != "" {
				if got := errorCode(t, rec); got != tc.wantError {
					t.Errorf("error code = %q, want %q", got, tc.wantError)
				}
				if strings.Contains(rec.Body.String(), errDown.Error()) {
					t.Errorf("the cause reached the client: %s", rec.Body)
				}
				if tc.wantCode == http.StatusBadRequest {
					for lang, src := range sources {
						if src.calls() != 0 {
							t.Errorf("a bad request asked cvd for %q", lang)
						}
					}
				}
				return
			}
			if got := rec.Header().Get("Content-Language"); got != tc.wantLang {
				t.Errorf("Content-Language = %q, want %q", got, tc.wantLang)
			}
			if tc.method == http.MethodHead {
				return
			}
			var got client.Document
			if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
				t.Fatalf("body %q is not a document: %v", rec.Body, err)
			}
			if got.Contact.Email != tc.wantMark {
				t.Errorf("document %q, want %q", got.Contact.Email, tc.wantMark)
			}
		})
	}
}

func TestService_HandleJSON_staleOnError(t *testing.T) {
	t.Parallel()

	clk := &clock{now: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}
	src := &fakeSource{replies: []reply{fresh("one", `"a"`), failing}}
	s := newCacheService(t, src, clk)

	for i := range 2 {
		rec := serveRoute(t, s.HandleJSON, http.MethodGet, "/api/cv")
		if rec.Code != http.StatusOK {
			t.Fatalf("request %d: status = %d, want 200: %s", i, rec.Code, rec.Body)
		}
		if !strings.Contains(rec.Body.String(), `"one"`) {
			t.Errorf("request %d: body lacks the cached document: %s", i, rec.Body)
		}
		clk.advance(defaultTTL)
	}
	if n := src.calls(); n != 2 {
		t.Errorf("%d source calls, want 2: the second one must have failed", n)
	}
}

func TestService_notConfigured(t *testing.T) {
	t.Parallel()

	s, err := New("")
	if err != nil {
		t.Fatalf("New(\"\") error = %v, want nil: the process starts without a cvd URL", err)
	}

	routes := map[string]func(http.ResponseWriter, *http.Request) error{
		"json": s.HandleJSON,
		"pdf":  s.HandlePDF,
	}
	for name, route := range routes {
		for _, target := range []string{"/x?lang=de", "/x", "/x?lang=fr"} {
			t.Run(name+" "+target, func(t *testing.T) {
				t.Parallel()

				rec := serveRoute(t, route, http.MethodGet, target)
				if rec.Code != http.StatusServiceUnavailable {
					t.Fatalf("status = %d, want 503", rec.Code)
				}
				if got := errorCode(t, rec); got != CodeNotConfigured {
					t.Errorf("error code = %q, want %q", got, CodeNotConfigured)
				}
			})
		}
	}
}

func TestNew_rejectsAnUnusableURL(t *testing.T) {
	t.Parallel()

	for _, base := range []string{"cv.example.org", "ftp://cv.example.org", "https://u:p@cv.example.org", "https://cv.example.org/?x=1", "https:///x"} {
		t.Run(base, func(t *testing.T) {
			t.Parallel()

			if _, err := New(base); err == nil {
				t.Errorf("New(%q) error = nil, want an error", base)
			}
		})
	}
}
