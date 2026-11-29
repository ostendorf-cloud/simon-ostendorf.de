package cvapi

import (
	"context"
	"errors"
	"fmt"
	"io"
	"mime"
	"net/http"
	"strconv"
	"sync"
	"sync/atomic"
	"time"
)

var (
	errPDFStatus      = errors.New("cvapi: cvd answered the PDF with an unexpected status")
	errPDFContentType = errors.New("cvapi: cvd did not answer with application/pdf")
	errPDFTooLarge    = errors.New("cvapi: the PDF is larger than the size cap")
)

// pdfRead is one read of a PDF from cvd. Every request that arrives while it
// runs waits for it and shares its result.
type pdfRead struct {
	done    chan struct{} // closed once body and err are set
	body    []byte
	err     error
	waiters atomic.Int32 // requests that joined this read, for the tests
}

// pdfGate merges the reads of one language. The PDF itself is not kept: a
// finished read leaves nothing behind but the time of its failure.
type pdfGate struct {
	mu      sync.Mutex
	current *pdfRead  // the read in flight, nil when none
	failed  time.Time // the last failed read, zero after a good one
	lastErr error     // the error of that read
}

// errPDFAborted is the result of a read that ended without an answer.
var errPDFAborted = errors.New("cvapi: the PDF read ended without a result")

// pdf returns the PDF of one language. Requests that arrive during a read
// share it, so a burst makes one read and not one each. After a failed read
// the next requests fail at once until the backoff has passed, so a down cvd
// costs one timeout per language per interval.
//
// At most one body of the size cap is read per language at a time, so reads
// in flight hold at most twice the cap. A finished body stays in memory until
// the last response that shares it has been written, which a slow client can
// stretch up to the server's write timeout. The total can exceed twice the cap
// then.
func (s *Service) pdf(ctx context.Context, lang string) ([]byte, error) {
	g := s.pdfs[lang]
	g.mu.Lock()
	if !g.failed.IsZero() && s.now().Sub(g.failed) < s.backoff {
		err := g.lastErr
		g.mu.Unlock()
		return nil, err
	}
	if cur := g.current; cur != nil {
		cur.waiters.Add(1)
		g.mu.Unlock()
		select {
		case <-cur.done:
			return cur.body, cur.err
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
	read := &pdfRead{done: make(chan struct{}), err: errPDFAborted}
	g.current = read
	g.mu.Unlock()

	defer func() {
		g.mu.Lock()
		g.current = nil
		if read.err != nil {
			g.failed, g.lastErr = s.now(), read.err
		} else {
			g.failed, g.lastErr = time.Time{}, nil
		}
		g.mu.Unlock()
		close(read.done)
	}()
	// The read must not die with the first caller's request: others wait on
	// its result. fetchPDF applies the timeout.
	read.body, read.err = s.fetchPDF(context.WithoutCancel(ctx), s.pdfURLs[lang])
	return read.body, read.err
}

// HandlePDF answers GET /api/cv.pdf. The PDF is read whole, within the size
// cap, before the first byte is sent: a failure halfway through must not
// leave a truncated file behind a 200.
func (s *Service) HandlePDF(w http.ResponseWriter, r *http.Request) error {
	lang, err := s.prepare(w, r)
	if err != nil {
		return err
	}

	body, err := s.pdf(r.Context(), lang)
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
