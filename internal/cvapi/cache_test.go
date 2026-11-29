package cvapi

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/ostendorf-cloud/cv/client"
)

// clock is a settable time source.
type clock struct {
	mu  sync.Mutex
	now time.Time
}

func (c *clock) Now() time.Time {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.now
}

func (c *clock) advance(d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.now = c.now.Add(d)
}

// reply is one canned answer of the fake source.
type reply struct {
	res client.Result
	err error
}

// fakeSource answers with its replies in order, repeating the last one, and
// records the ETag of every call.
type fakeSource struct {
	mu      sync.Mutex
	replies []reply
	etags   []string
}

func (f *fakeSource) Get(_ context.Context, etag string) (client.Result, error) {
	f.mu.Lock()
	defer f.mu.Unlock()
	i := min(len(f.etags), len(f.replies)-1)
	f.etags = append(f.etags, etag)
	return f.replies[i].res, f.replies[i].err
}

func (f *fakeSource) calls() int {
	f.mu.Lock()
	defer f.mu.Unlock()
	return len(f.etags)
}

// doc is a document marked by its contact address.
func doc(mark string) *client.Document {
	return &client.Document{SchemaVersion: 1, Language: "en", Contact: client.Contact{Email: mark}}
}

func fresh(mark, etag string) reply {
	return reply{res: client.Result{Document: doc(mark), ETag: etag}}
}

var (
	errDown     = errors.New("cvd is down")
	notModified = reply{res: client.Result{NotModified: true}}
	failing     = reply{err: errDown}
)

// newCacheService builds a service whose English source is src and whose clock
// is clk.
func newCacheService(t *testing.T, src Source, clk *clock) *Service {
	t.Helper()
	s, err := New("https://cvd.example.test")
	if err != nil {
		t.Fatal(err)
	}
	s.sources["en"].src = src
	s.now = clk.Now
	return s
}

func TestService_document(t *testing.T) {
	t.Parallel()

	// A step advances the clock, then asks for the document.
	type step struct {
		advance   time.Duration
		wantMark  string // the contact address of the document, empty with wantErr
		wantErr   error
		wantCalls int // source calls so far
	}
	const (
		ttl     = time.Minute
		backoff = 10 * time.Second
	)

	tests := []struct {
		name    string
		replies []reply
		steps   []step
	}{
		{
			name:    "a fresh copy is served without asking cvd again",
			replies: []reply{fresh("one", `"a"`)},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl - time.Second, wantMark: "one", wantCalls: 1},
			},
		},
		{
			name:    "an expired copy is replaced",
			replies: []reply{fresh("one", `"a"`), fresh("two", `"b"`)},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl, wantMark: "two", wantCalls: 2},
			},
		},
		{
			name:    "not modified keeps the copy and renews it",
			replies: []reply{fresh("one", `"a"`), notModified},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl, wantMark: "one", wantCalls: 2},
				{advance: ttl - time.Second, wantMark: "one", wantCalls: 2},
			},
		},
		{
			name:    "stale on error",
			replies: []reply{fresh("one", `"a"`), failing},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl, wantMark: "one", wantCalls: 2},
			},
		},
		{
			name:    "stale copy is served for the whole backoff without asking",
			replies: []reply{fresh("one", `"a"`), failing, fresh("two", `"b"`)},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl, wantMark: "one", wantCalls: 2},
				{advance: backoff - time.Second, wantMark: "one", wantCalls: 2},
				{advance: time.Second, wantMark: "two", wantCalls: 3},
			},
		},
		{
			name:    "a stale copy outlives any number of failed reads",
			replies: []reply{fresh("one", `"a"`), failing},
			steps: []step{
				{wantMark: "one", wantCalls: 1},
				{advance: ttl, wantMark: "one", wantCalls: 2},
				{advance: 24 * time.Hour, wantMark: "one", wantCalls: 3},
			},
		},
		{
			name:    "nothing was ever loaded and cvd fails",
			replies: []reply{failing},
			steps:   []step{{wantErr: errDown, wantCalls: 1}},
		},
		{
			name:    "a failed first read is not repeated within the backoff",
			replies: []reply{failing, fresh("one", `"a"`)},
			steps: []step{
				{wantErr: errDown, wantCalls: 1},
				{advance: backoff - time.Second, wantErr: errDown, wantCalls: 1},
				{advance: time.Second, wantMark: "one", wantCalls: 2},
			},
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			clk := &clock{now: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}
			src := &fakeSource{replies: tc.replies}
			s := newCacheService(t, src, clk)

			for i, st := range tc.steps {
				clk.advance(st.advance)
				got, err := s.document(t.Context(), "en")
				if !errors.Is(err, st.wantErr) {
					t.Fatalf("step %d: error = %v, want %v", i, err, st.wantErr)
				}
				if st.wantErr == nil && got.Contact.Email != st.wantMark {
					t.Errorf("step %d: document %q, want %q", i, got.Contact.Email, st.wantMark)
				}
				if n := src.calls(); n != st.wantCalls {
					t.Errorf("step %d: %d source calls, want %d", i, n, st.wantCalls)
				}
			}
		})
	}
}

func TestService_document_sendsTheStoredETag(t *testing.T) {
	t.Parallel()

	clk := &clock{now: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}
	src := &fakeSource{replies: []reply{fresh("one", `"a"`), notModified}}
	s := newCacheService(t, src, clk)

	for range 2 {
		if _, err := s.document(t.Context(), "en"); err != nil {
			t.Fatal(err)
		}
		clk.advance(defaultTTL)
	}

	want := []string{"", `"a"`}
	if len(src.etags) != len(want) || src.etags[0] != want[0] || src.etags[1] != want[1] {
		t.Errorf("etags sent = %q, want %q", src.etags, want)
	}
}

func TestService_document_oneReadForConcurrentRequests(t *testing.T) {
	t.Parallel()

	clk := &clock{now: time.Date(2026, 11, 29, 12, 0, 0, 0, time.UTC)}
	src := &fakeSource{replies: []reply{fresh("one", `"a"`)}}
	s := newCacheService(t, src, clk)

	var wg sync.WaitGroup
	for range 20 {
		wg.Go(func() {
			if _, err := s.document(t.Context(), "en"); err != nil {
				t.Error(err)
			}
		})
	}
	wg.Wait()

	if n := src.calls(); n != 1 {
		t.Errorf("%d source calls, want 1", n)
	}
}
