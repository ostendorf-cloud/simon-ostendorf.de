package cvapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"strconv"
)

var (
	errPDFStatus      = errors.New("cvapi: cvd answered the PDF with an unexpected status")
	errPDFContentType = errors.New("cvapi: cvd did not answer with application/pdf")
	errPDFTooLarge    = errors.New("cvapi: the PDF is larger than the size cap")
)

// HandlePDF answers GET /api/cv.pdf. The PDF is read whole, within the size
// cap, before the first byte is sent: a failure halfway through must not
// leave a truncated file behind a 200.
func (s *Service) HandlePDF(w http.ResponseWriter, r *http.Request) error {
	lang, err := s.prepare(w, r)
	if err != nil {
		return err
	}

	body, err := s.fetchPDF(r.Context(), s.pdfURLs[lang])
	if err != nil {
		return unavailable(err)
	}

	h := w.Header()
	h.Set("Content-Type", "application/pdf")
	h.Set("Content-Disposition", `inline; filename="cv.`+lang+`.pdf"`)
	h.Set("Content-Language", lang)
	h.Set("Content-Length", strconv.Itoa(len(body)))
	h.Set("Cache-Control", "public, max-age=60")
	w.WriteHeader(http.StatusOK)
	if r.Method == http.MethodHead {
		return nil
	}
	// A failed write means the client is gone and the answer cannot change.
	_, _ = w.Write(body)
	return nil
}

// fetchPDF reads the PDF at target, one of the URLs built in New.
func (s *Service) fetchPDF(ctx context.Context, target string) ([]byte, error) {
	ctx, cancel := context.WithTimeout(ctx, s.timeout)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return nil, errors.New("cvapi: build the PDF request")
	}
	req.Header.Set("Accept", "application/pdf")

	// The transport error quotes the URL. It carries no request value, only
	// the configured base URL, and stays in the log.
	resp, err := s.http.Do(req)
	if err != nil {
		return nil, fmt.Errorf("cvapi: read the PDF: %w", err)
	}
	defer func() {
		_ = resp.Body.Close() // the body is read or abandoned, a close error changes nothing
	}()

	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("%w: %d", errPDFStatus, resp.StatusCode)
	}
	mediaType, _, err := mime.ParseMediaType(resp.Header.Get("Content-Type"))
	if err != nil || mediaType != "application/pdf" {
		return nil, errPDFContentType
	}
	if resp.ContentLength > s.maxPDF {
		return nil, errPDFTooLarge
	}

	body, err := io.ReadAll(io.LimitReader(resp.Body, s.maxPDF+1))
	if err != nil {
		return nil, fmt.Errorf("cvapi: read the PDF body: %w", err)
	}
	if int64(len(body)) > s.maxPDF {
		return nil, errPDFTooLarge
	}
	return body, nil
}
