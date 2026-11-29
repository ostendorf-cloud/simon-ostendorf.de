package cvapi

import (
	"context"
	"errors"
	"net/http"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// pdfResult is what one call of Service.pdf returned.
type pdfResult struct {
	body []byte
	err  error
}

// blockedPDF is a fake cvd whose PDF answer waits until the test releases it.
// It signals every request, so a test knows a read is in flight.
type blockedPDF struct {
	arrived chan struct{}
	release chan struct{}
	hits    atomic.Int32
}

func newBlockedPDF() *blockedPDF {
	return &blockedPDF{arrived: make(chan struct{}, 100), release: make(chan struct{})}
}

func (b *blockedPDF) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	b.hits.Add(1)
	b.arrived <- struct{}{}
	select {
	case <-b.release:
	case <-r.Context().Done():
		return
	}
	servePDF("application/pdf", []byte(pdfBody))(w, r)
}

// waitForWaiters blocks until n requests joined the read in flight.
func waitForWaiters(t *testing.T, s *Service, lang string, n int32) {
	t.Helper()
	g := s.pdfs[lang]
	deadline := time.Now().Add(5 * time.Second)
	for time.Now().Before(deadline) {
		g.mu.Lock()
		cur := g.current
		g.mu.Unlock()
		if cur != nil && cur.waiters.Load() >= n {
			return
		}
		time.Sleep(time.Millisecond)
	}
	t.Fatalf("fewer than %d requests joined the read in flight", n)
}

// callPDF runs s.pdf for English in a goroutine and delivers its result on the
// channel.
func callPDF(ctx context.Context, s *Service) <-chan pdfResult {
	out := make(chan pdfResult, 1)
	go func() {
		body, err := s.pdf(ctx, "en")
		out <- pdfResult{body, err}
	}()
	return out
}

func TestService_pdf_mergesConcurrentReads(t *testing.T) {
	t.Parallel()

	const callers = 10
	cvd := newBlockedPDF()
	_, _, s := newUpstream(t, cvd.ServeHTTP)

	results := []<-chan pdfResult{callPDF(t.Context(), s)}
	<-cvd.arrived // the first read is in flight
	for range callers - 1 {
		results = append(results, callPDF(t.Context(), s))
	}
	waitForWaiters(t, s, "en", callers-1)
	close(cvd.release)

	for _, ch := range results {
		if res := <-ch; res.err != nil || string(res.body) != pdfBody {
			t.Errorf("result = %q, %v, want the upstream bytes", res.body, res.err)
		}
	}
	if n := cvd.hits.Load(); n != 1 {
		t.Errorf("cvd got %d requests, want 1 for %d concurrent callers", n, callers)
	}
}

func TestService_pdf_languagesDoNotShareARead(t *testing.T) {
	t.Parallel()

	cvd := newBlockedPDF()
	_, _, s := newUpstream(t, cvd.ServeHTTP)

	var wg sync.WaitGroup
	for _, lang := range languages {
		wg.Go(func() {
			if _, err := s.pdf(t.Context(), lang); err != nil {
				t.Error(err)
			}
		})
	}
	<-cvd.arrived
	<-cvd.arrived
	close(cvd.release)
	wg.Wait()

	if n := cvd.hits.Load(); n != 2 {
		t.Errorf("cvd got %d requests, want one per language", n)
	}
}

func TestService_pdf_aFinishedReadIsNotKept(t *testing.T) {
	t.Parallel()

	up, _, s := newUpstream(t, servePDF("application/pdf", []byte(pdfBody)))
	for range 3 {
		if _, err := s.pdf(t.Context(), "en"); err != nil {
			t.Fatal(err)
		}
	}
	if n := len(up.requests()); n != 3 {
		t.Errorf("cvd got %d requests, want one per sequential call", n)
	}
}

func TestService_pdf_backoffAfterAFailure(t *testing.T) {
	t.Parallel()

	var failing atomic.Bool
	failing.Store(true)
	up, _, s := newUpstream(t, func(w http.ResponseWriter, r *http.Request) {
		if failing.Load() {
			w.WriteHeader(http.StatusInternalServerError)
			return
		}
		servePDF("application/pdf", []byte(pdfBody))(w, r)
	})
	clk := &clock{now: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}
	s.now = clk.Now

	// A step advances the clock, then asks for the PDF.
	steps := []struct {
		name      string
		advance   time.Duration
		recover   bool
		wantErr   error
		wantCalls int // requests that reached cvd so far
	}{
		{name: "first read fails", wantErr: errPDFStatus, wantCalls: 1},
		{name: "not repeated in the backoff", advance: defaultBackoff - time.Second, wantErr: errPDFStatus, wantCalls: 1},
		{name: "repeated after the backoff", advance: time.Second, recover: true, wantCalls: 2},
		{name: "a good read is not kept either", wantCalls: 3},
	}
	for _, st := range steps {
		clk.advance(st.advance)
		if st.recover {
			failing.Store(false)
		}
		body, err := s.pdf(t.Context(), "en")
		if !errors.Is(err, st.wantErr) {
			t.Fatalf("%s: error = %v, want %v", st.name, err, st.wantErr)
		}
		if st.wantErr == nil && string(body) != pdfBody {
			t.Errorf("%s: body = %q, want the upstream bytes", st.name, body)
		}
		if n := len(up.requests()); n != st.wantCalls {
			t.Errorf("%s: cvd got %d requests, want %d", st.name, n, st.wantCalls)
		}
	}
}

func TestService_pdf_aWaiterCanLeave(t *testing.T) {
	t.Parallel()

	cvd := newBlockedPDF()
	_, _, s := newUpstream(t, cvd.ServeHTTP)

	leader := callPDF(t.Context(), s)
	<-cvd.arrived

	ctx, cancel := context.WithCancel(t.Context())
	waiter := callPDF(ctx, s)
	waitForWaiters(t, s, "en", 1)
	cancel()
	if res := <-waiter; !errors.Is(res.err, context.Canceled) {
		t.Errorf("waiter error = %v, want context.Canceled", res.err)
	}

	close(cvd.release)
	if res := <-leader; res.err != nil || string(res.body) != pdfBody {
		t.Errorf("leader = %q, %v, want the upstream bytes", res.body, res.err)
	}
}

func TestService_pdf_theReadOutlivesItsFirstCaller(t *testing.T) {
	t.Parallel()

	cvd := newBlockedPDF()
	_, _, s := newUpstream(t, cvd.ServeHTTP)

	ctx, cancel := context.WithCancel(t.Context())
	first := callPDF(ctx, s)
	<-cvd.arrived

	second := callPDF(t.Context(), s)
	waitForWaiters(t, s, "en", 1)
	cancel() // the client of the first request is gone
	close(cvd.release)

	if res := <-second; res.err != nil || string(res.body) != pdfBody {
		t.Errorf("second caller = %q, %v, want the upstream bytes", res.body, res.err)
	}
	<-first
	if n := cvd.hits.Load(); n != 1 {
		t.Errorf("cvd got %d requests, want 1", n)
	}
}
