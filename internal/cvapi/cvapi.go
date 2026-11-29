// Package cvapi serves the CV under /api/cv and /api/cv.pdf. It reads both
// from cvd, the cv repository's service, at one fixed base URL taken from the
// configuration. No request value ever reaches that URL: the language is
// checked against a fixed list first and the paths are constants.
//
// The JSON document is read through the cv client and cached in memory. When
// cvd fails, the last good copy is served. The PDF is not kept: reads of it are
// merged, so requests that arrive together share one, and a failed read is not
// repeated within the backoff. Each read has a timeout, a size cap and a
// content type check.
package cvapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"time"

	"github.com/ostendorf-cloud/cv/client"
	"github.com/ostendorf-cloud/govue/api"
)

// DefaultLanguage answers a request without a lang parameter, like cvd.
const DefaultLanguage = "en"

// CodeNotConfigured is the error code of a request while no cvd URL is set,
// the same code govue's contact handlers use.
const CodeNotConfigured = "not_configured"

const (
	defaultTTL = time.Minute
	// defaultBackoff is how long a failed read of cvd is not retried, so a
	// down cvd costs one timeout per language per interval and not one per
	// request.
	defaultBackoff = 10 * time.Second
	// defaultTimeout bounds one read of cvd, the JSON document and the PDF.
	defaultTimeout = 5 * time.Second
	// defaultMaxPDFBytes caps the PDF read from cvd.
	defaultMaxPDFBytes int64 = 8 << 20

	pdfPath = "api/v1/cv.pdf"
)

// languages is the closed set a request may name. It is the only request
// value that selects anything upstream.
var languages = []string{"de", "en"}

// Source is the cv client's one read, the consumer side view the cache needs.
type Source interface {
	Get(ctx context.Context, etag string) (client.Result, error)
}

// Service serves the CV routes. The zero value is not usable, call New.
type Service struct {
	// configured is false when no cvd URL is set. Both routes then answer 503
	// not_configured.
	configured bool

	sources map[string]*cache
	pdfURLs map[string]string
	pdfs    map[string]*pdfGate
	http    *http.Client

	ttl     time.Duration
	backoff time.Duration
	timeout time.Duration
	maxPDF  int64
	now     func() time.Time
}

// New builds the service for the cvd base URL. An empty base URL gives a
// service that answers 503 not_configured on both routes, so the process can
// start without the setting. A set but unusable URL is an error.
func New(baseURL string) (*Service, error) {
	s := &Service{
		ttl:     defaultTTL,
		backoff: defaultBackoff,
		timeout: defaultTimeout,
		maxPDF:  defaultMaxPDFBytes,
		now:     time.Now,
		sources: map[string]*cache{},
		pdfURLs: map[string]string{},
		pdfs:    map[string]*pdfGate{},
		http: &http.Client{
			Timeout: defaultTimeout,
			// A redirect would let cvd, or whoever answers for it, send the
			// API to another host. Every redirect is an unexpected answer.
			CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
		},
	}
	if baseURL == "" {
		return s, nil
	}

	base, err := url.Parse(baseURL)
	if err != nil {
		return nil, errors.New("cvapi: the cvd URL does not parse")
	}
	for _, lang := range languages {
		c, err := client.New(
			client.WithBaseURL(baseURL),
			client.WithLanguage(lang),
			client.WithTimeout(defaultTimeout),
			client.WithHTTPClient(s.http),
		)
		if err != nil {
			return nil, fmt.Errorf("cvapi: cvd client: %w", err)
		}
		s.sources[lang] = &cache{src: c}
		s.pdfs[lang] = &pdfGate{}

		u := base.JoinPath(pdfPath)
		u.RawQuery = url.Values{"lang": {lang}}.Encode()
		s.pdfURLs[lang] = u.String()
	}
	s.configured = true
	return s, nil
}

// HandleJSON answers GET /api/cv.
func (s *Service) HandleJSON(w http.ResponseWriter, r *http.Request) error {
	lang, err := s.prepare(w, r)
	if err != nil {
		return err
	}

	doc, err := s.document(r.Context(), lang)
	if err != nil {
		return unavailable(err)
	}
	w.Header().Set("Content-Language", lang)
	// A failed write means the client is gone and the answer cannot change.
	_ = api.Write(w, http.StatusOK, doc)
	return nil
}

// prepare runs the checks both routes share: configured, method, language.
func (s *Service) prepare(w http.ResponseWriter, r *http.Request) (string, error) {
	if !s.configured {
		return "", notConfigured()
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		return "", api.New(http.StatusMethodNotAllowed, "method_not_allowed", "method not allowed")
	}
	return parseLanguage(r.URL.RawQuery)
}

// parseLanguage reads the lang parameter: absent means the default, anything
// but a single de or en is a 400. Other parameters are ignored.
func parseLanguage(rawQuery string) (string, error) {
	q, err := url.ParseQuery(rawQuery)
	if err != nil {
		return "", api.Invalid("the query string is malformed")
	}
	values := q["lang"]
	switch len(values) {
	case 0:
		return DefaultLanguage, nil
	case 1:
		for _, lang := range languages {
			if values[0] == lang {
				return lang, nil
			}
		}
	}
	return "", api.Invalid("lang must be de or en")
}

// unavailable is a 503 whose message reaches the client: api.Unavailable
// collapses to the internal code unless it is exposed. The cause goes to the
// log only.
func unavailable(cause error) *api.Error {
	e := api.Unavailable("the CV is not available").Exposed()
	if cause != nil {
		e = e.WithCause(cause)
	}
	return e
}

// notConfigured is the 503 of a service without a cvd URL.
func notConfigured() *api.Error {
	e := unavailable(nil)
	e.Code = CodeNotConfigured
	return e
}
