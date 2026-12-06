package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"maps"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/ostendorf-cloud/govue/api"
	"github.com/ostendorf-cloud/govue/contact"
	"github.com/ostendorf-cloud/govue/mail"
	"github.com/ostendorf-cloud/govue/pow"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/apiconfig"
)

// siteOrigin is the origin the default test configuration trusts.
const siteOrigin = "https://simon-ostendorf.de"

// testKeyA and testKeyB are two valid challenge keys, 32 bytes each. They
// are test values, not secrets.
var (
	testKeyA = []byte(strings.Repeat("a", 32))
	testKeyB = []byte(strings.Repeat("b", 32))
)

// fakeSender is a mail.Sender that records every message and answers with a
// canned error.
type fakeSender struct {
	mu   sync.Mutex
	sent []mail.Message
	err  error
}

func (f *fakeSender) Send(_ context.Context, msg mail.Message) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.sent = append(f.sent, msg)
	return f.err
}

func (f *fakeSender) messages() []mail.Message {
	f.mu.Lock()
	defer f.mu.Unlock()
	return append([]mail.Message(nil), f.sent...)
}

// testClock is a clock a test moves by hand.
type testClock struct {
	mu  sync.Mutex
	now time.Time
}

func newTestClock() *testClock {
	return &testClock{now: time.Date(2026, 12, 3, 12, 0, 0, 0, time.UTC)}
}

func (c *testClock) Now() time.Time {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.now
}

func (c *testClock) Advance(d time.Duration) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.now = c.now.Add(d)
}

// contactApp is the API under test with its fake sender and clock.
type contactApp struct {
	app    *app
	sender *fakeSender
	clock  *testClock
}

func newContactApp(t *testing.T, cfg apiconfig.Config, clock *testClock) contactApp {
	t.Helper()
	sender := &fakeSender{}
	if cfg.ChallengeKey == nil {
		cfg.ChallengeKey = testKeyA
	}
	a, _ := newTestApp(t, cfg, withSender(sender), withClock(clock.Now))
	return contactApp{app: a, sender: sender, clock: clock}
}

type reply struct {
	status int
	header http.Header
	code   string
	fields map[string]any
	ok     bool
}

func decodeReply(t *testing.T, rec *httptest.ResponseRecorder) reply {
	t.Helper()
	var body struct {
		OK    bool `json:"ok"`
		Error struct {
			Code    string         `json:"code"`
			Details map[string]any `json:"details"`
		} `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("body %q is not JSON: %v", rec.Body.String(), err)
	}
	return reply{status: rec.Code, header: rec.Header(), code: body.Error.Code, fields: body.Error.Details, ok: body.OK}
}

// do sends one request through the real handler chain.
func (c contactApp) do(t *testing.T, method, target, contentType, origin, body string) *httptest.ResponseRecorder {
	t.Helper()
	return c.doFrom(t, "203.0.113.7:4000", method, target, contentType, origin, body)
}

// doFrom is do from the given remote address, so a test can tell two clients
// apart.
func (c contactApp) doFrom(t *testing.T, remote, method, target, contentType, origin, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequestWithContext(t.Context(), method, target, strings.NewReader(body))
	req.RemoteAddr = remote
	if contentType != "" {
		req.Header.Set("Content-Type", contentType)
	}
	if origin != "" {
		req.Header.Set("Origin", origin)
	}
	rec := httptest.NewRecorder()
	c.app.handler.ServeHTTP(rec, req)
	return rec
}

// challenge fetches a challenge from the app and finds its number, the work
// GovueContactForm does in its worker.
func (c contactApp) challenge(t *testing.T) pow.Solution {
	t.Helper()
	rec := c.do(t, http.MethodGet, contactChallengePath, "", "", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("challenge status = %d, want 200: %s", rec.Code, rec.Body.String())
	}
	var ch pow.Challenge
	if err := json.Unmarshal(rec.Body.Bytes(), &ch); err != nil {
		t.Fatal(err)
	}
	for n := range ch.MaxNumber + 1 {
		if pow.Hash(ch.Salt, n) == ch.Challenge {
			return pow.Solution{Algorithm: ch.Algorithm, Challenge: ch.Challenge, Number: n, Salt: ch.Salt, Signature: ch.Signature}
		}
	}
	t.Fatal("the challenge has no solution")
	return pow.Solution{}
}

// submission is the JSON body of POST /api/v1/contact.
type submission struct {
	Name     string `json:"name"`
	Email    string `json:"email"`
	Message  string `json:"message"`
	Consent  bool   `json:"consent"`
	Language string `json:"language,omitempty"`
	// Website is govue's honeypot field, hidden from a person.
	Website string        `json:"website,omitempty"`
	PoW     *pow.Solution `json:"pow,omitempty"`
}

func validSubmission(sol pow.Solution) submission {
	return submission{
		Name:     "Ada Lovelace",
		Email:    "ada@example.test",
		Message:  "Hello from the test.",
		Consent:  true,
		Language: "en",
		PoW:      &sol,
	}
}

func (c contactApp) submit(t *testing.T, s submission) reply {
	t.Helper()
	raw, err := json.Marshal(s)
	if err != nil {
		t.Fatal(err)
	}
	return decodeReply(t, c.do(t, http.MethodPost, contactPath, "application/json", siteOrigin, string(raw)))
}

// solved is a fresh challenge, solved and old enough to pass the minimum age.
func (c contactApp) solved(t *testing.T) pow.Solution {
	t.Helper()
	sol := c.challenge(t)
	c.clock.Advance(pow.DefaultMinAge + time.Second)
	return sol
}

func TestContactDeliversOneMailWithoutACookie(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{}, newTestClock())

	challenge := c.do(t, http.MethodGet, contactChallengePath, "", "", "")
	if got := challenge.Header().Get("Set-Cookie"); got != "" {
		t.Errorf("challenge sets a cookie: %q", got)
	}
	sol := c.solved(t)

	raw, err := json.Marshal(validSubmission(sol))
	if err != nil {
		t.Fatal(err)
	}
	rec := c.do(t, http.MethodPost, contactPath, "application/json", siteOrigin, string(raw))
	got := decodeReply(t, rec)
	if got.status != http.StatusOK || !got.ok {
		t.Fatalf("submit = %d ok=%v, want 200 ok", got.status, got.ok)
	}
	if cookie := rec.Header().Get("Set-Cookie"); cookie != "" {
		t.Errorf("submit sets a cookie: %q", cookie)
	}

	sent := c.sender.messages()
	if len(sent) != 1 {
		t.Fatalf("sent %d mails, want 1", len(sent))
	}
	msg := sent[0]
	if len(msg.To) != 1 || msg.To[0] != "<"+testContactTo+">" && msg.To[0] != testContactTo {
		t.Errorf("To = %v, want the configured CONTACT_TO", msg.To)
	}
	if !strings.Contains(msg.From, "no-reply@ostendorf.cloud") || !strings.Contains(msg.From, "simon-ostendorf.de") {
		t.Errorf("From = %q, want the site sender", msg.From)
	}
	if msg.ReplyTo != "ada@example.test" {
		t.Errorf("ReplyTo = %q, want the visitor's address", msg.ReplyTo)
	}
	for _, want := range []string{"Ada Lovelace", "ada@example.test", "Hello from the test."} {
		if !strings.Contains(msg.Body, want) {
			t.Errorf("body lacks %q", want)
		}
	}
}

func TestContactRefusals(t *testing.T) {
	t.Parallel()

	cases := []struct {
		name       string
		run        func(t *testing.T, c contactApp) reply
		wantStatus int
		wantCode   string
		// wantMails is the mail count the whole case leaves behind: only
		// the replay case sends one, with its first submission.
		wantMails int
	}{
		{
			name: "cross origin post",
			run: func(t *testing.T, c contactApp) reply {
				raw, _ := json.Marshal(validSubmission(c.solved(t)))
				return decodeReply(t, c.do(t, http.MethodPost, contactPath, "application/json", "https://evil.test", string(raw)))
			},
			wantStatus: http.StatusForbidden,
			wantCode:   contact.CodeCrossOrigin,
		},
		{
			name: "no content type",
			run: func(t *testing.T, c contactApp) reply {
				raw, _ := json.Marshal(validSubmission(c.solved(t)))
				return decodeReply(t, c.do(t, http.MethodPost, contactPath, "", siteOrigin, string(raw)))
			},
			wantStatus: http.StatusUnsupportedMediaType,
		},
		{
			name: "form content type",
			run: func(t *testing.T, c contactApp) reply {
				return decodeReply(t, c.do(t, http.MethodPost, contactPath, "application/x-www-form-urlencoded", siteOrigin, "name=a"))
			},
			wantStatus: http.StatusUnsupportedMediaType,
		},
		{
			name: "body over the cap",
			run: func(t *testing.T, c contactApp) reply {
				// One byte more than govue's cap of 64 KiB, which this site
				// leaves at the default.
				s := validSubmission(c.solved(t))
				s.Message = strings.Repeat("x", int(contact.DefaultMaxBodyBytes)+1)
				raw, _ := json.Marshal(s)
				return decodeReply(t, c.do(t, http.MethodPost, contactPath, "application/json", siteOrigin, string(raw)))
			},
			wantStatus: http.StatusRequestEntityTooLarge,
			wantCode:   api.CodeRequestTooLarge,
		},
		{
			name: "challenge used twice",
			run: func(t *testing.T, c contactApp) reply {
				s := validSubmission(c.solved(t))
				if first := c.submit(t, s); first.status != http.StatusOK {
					t.Fatalf("first submit = %d, want 200", first.status)
				}
				return c.submit(t, s)
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowReplay,
			wantMails:  1,
		},
		{
			name: "challenge expired",
			run: func(t *testing.T, c contactApp) reply {
				s := validSubmission(c.solved(t))
				c.clock.Advance(pow.DefaultTTL)
				return c.submit(t, s)
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowExpired,
		},
		{
			name: "solved too fast",
			run: func(t *testing.T, c contactApp) reply {
				return c.submit(t, validSubmission(c.challenge(t)))
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowTooFast,
		},
		{
			name: "no proof of work",
			run: func(t *testing.T, c contactApp) reply {
				return c.submit(t, validSubmission(pow.Solution{}).withoutPoW())
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowRequired,
		},
		{
			name: "challenge signed with another key",
			run: func(t *testing.T, c contactApp) reply {
				other := newContactApp(t, apiconfig.Config{ChallengeKey: testKeyB}, c.clock)
				return c.submit(t, validSubmission(other.solved(t)))
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowInvalid,
		},
		{
			name: "challenge of another site",
			run: func(t *testing.T, c contactApp) reply {
				other := newContactApp(t, withSite(t, "https://other.example.test"), c.clock)
				return c.submit(t, validSubmission(other.solved(t)))
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowInvalid,
		},
		{
			name: "a modified number",
			run: func(t *testing.T, c contactApp) reply {
				sol := c.solved(t)
				sol.Number++
				return c.submit(t, validSubmission(sol))
			},
			wantStatus: http.StatusBadRequest,
			wantCode:   contact.CodePowInvalid,
		},
		{
			name: "challenge route with a post",
			run: func(t *testing.T, c contactApp) reply {
				return decodeReply(t, c.do(t, http.MethodPost, contactChallengePath, "application/json", siteOrigin, "{}"))
			},
			wantStatus: http.StatusMethodNotAllowed,
			wantCode:   contact.CodeMethodDisallow,
		},
		{
			name: "contact route with a get",
			run: func(t *testing.T, c contactApp) reply {
				return decodeReply(t, c.do(t, http.MethodGet, contactPath, "", "", ""))
			},
			wantStatus: http.StatusMethodNotAllowed,
			wantCode:   contact.CodeMethodDisallow,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			c := newContactApp(t, apiconfig.Config{}, newTestClock())
			got := tc.run(t, c)
			if got.status != tc.wantStatus {
				t.Errorf("status = %d, want %d (code %q)", got.status, tc.wantStatus, got.code)
			}
			if tc.wantCode != "" && got.code != tc.wantCode {
				t.Errorf("code = %q, want %q", got.code, tc.wantCode)
			}
			if got.ok {
				t.Error("a refused request answers ok")
			}
			if sent := c.sender.messages(); len(sent) != tc.wantMails {
				t.Errorf("sent %d mails, want %d: a refused request must not send", len(sent), tc.wantMails)
			}
			if cookie := got.header.Get("Set-Cookie"); cookie != "" {
				t.Errorf("a refusal sets a cookie: %q", cookie)
			}
		})
	}
}

// withoutPoW drops the proof of work from a submission.
func (s submission) withoutPoW() submission {
	s.PoW = nil
	return s
}

// withSite is a configuration for a site at the given origin.
func withSite(t *testing.T, origin string) apiconfig.Config {
	t.Helper()
	d, err := apiconfig.Load(func(key string) string {
		switch key {
		case "SITE_URL":
			return origin
		case "CONTACT_TO":
			return testContactTo
		}
		return ""
	})
	if err != nil {
		t.Fatal(err)
	}
	return apiconfig.Config{SiteURL: d.SiteURL}
}

func TestContactFieldErrorsCarryStableCodes(t *testing.T) {
	t.Parallel()

	cases := []struct {
		name   string
		mutate func(*submission)
		field  string
		want   string
	}{
		{name: "no name", mutate: func(s *submission) { s.Name = "" }, field: "name", want: contact.CodeRequired},
		{name: "no address", mutate: func(s *submission) { s.Email = "" }, field: "email", want: contact.CodeRequired},
		{name: "bad address", mutate: func(s *submission) { s.Email = "not an address" }, field: "email", want: contact.CodeInvalid},
		{name: "no message", mutate: func(s *submission) { s.Message = "" }, field: "message", want: contact.CodeRequired},
		{name: "message too long", mutate: func(s *submission) { s.Message = strings.Repeat("x", 20_000) }, field: "message", want: contact.CodeTooLong},
		{name: "consent box not ticked", mutate: func(s *submission) { s.Consent = false }, field: "consent", want: contact.CodeRequired},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			c := newContactApp(t, apiconfig.Config{}, newTestClock())
			s := validSubmission(c.solved(t))
			tc.mutate(&s)
			got := c.submit(t, s)
			if got.status != http.StatusBadRequest {
				t.Errorf("status = %d, want 400", got.status)
			}
			if got.fields[tc.field] != tc.want {
				t.Errorf("field %q = %v, want %q", tc.field, got.fields[tc.field], tc.want)
			}
			if sent := c.sender.messages(); len(sent) != 0 {
				t.Errorf("sent %d mails for an invalid submission, want 0", len(sent))
			}
		})
	}
}

func TestContactTellsTheVisitorWhenTheSendFails(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{}, newTestClock())
	c.sender.err = errors.New("connection refused")

	got := c.submit(t, validSubmission(c.solved(t)))
	if got.ok {
		t.Fatal("a failed send answers ok")
	}
	if got.status != http.StatusServiceUnavailable || got.code != contact.CodeSendFailed {
		t.Errorf("answer = %d %q, want 503 %q", got.status, got.code, contact.CodeSendFailed)
	}
}

// mailCounts reads mail_messages_total from the admin listener, by result. It
// fails the test when a series carries a label other than result.
func (c contactApp) mailCounts(t *testing.T) map[string]string {
	t.Helper()
	rec := get(t, c.app.admin, http.MethodGet, "/metrics")
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /metrics = %d, want 200", rec.Code)
	}
	counts := map[string]string{}
	for line := range strings.SplitSeq(rec.Body.String(), "\n") {
		if !strings.HasPrefix(line, "mail_messages_total{") {
			continue
		}
		labels, value, ok := strings.Cut(strings.TrimPrefix(line, "mail_messages_total{"), "} ")
		if !ok {
			t.Fatalf("unexpected series line %q", line)
		}
		result, ok := strings.CutPrefix(labels, `result="`)
		if !ok || strings.ContainsAny(result, ",") || !strings.HasSuffix(result, `"`) {
			t.Fatalf("series %q carries a label other than result", line)
		}
		counts[strings.TrimSuffix(result, `"`)] = value
	}
	return counts
}

func TestContactCountsEveryMailResult(t *testing.T) {
	t.Parallel()

	cases := []struct {
		name string
		err  error
		want map[string]string
	}{
		{
			name: "accepted mail",
			want: map[string]string{"ok": "1", "error": "0", "refused": "0"},
		},
		{
			name: "server failure",
			err:  errors.New("connection refused"),
			want: map[string]string{"ok": "0", "error": "1", "refused": "0"},
		},
		{
			name: "refused message",
			err:  fmt.Errorf("subject has a line break: %w", mail.ErrInvalid),
			want: map[string]string{"ok": "0", "error": "0", "refused": "1"},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			c := newContactApp(t, apiconfig.Config{}, newTestClock())
			c.sender.err = tc.err

			c.submit(t, validSubmission(c.solved(t)))

			if got := c.mailCounts(t); !maps.Equal(got, tc.want) {
				t.Errorf("mail_messages_total = %v, want %v", got, tc.want)
			}
		})
	}
}

func TestContactMailCounterStartsAtZero(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{}, newTestClock())

	want := map[string]string{"ok": "0", "error": "0", "refused": "0"}
	if got := c.mailCounts(t); !maps.Equal(got, want) {
		t.Errorf("mail_messages_total = %v, want %v", got, want)
	}
}

func TestContactRoutesAnswer503NotConfigured(t *testing.T) {
	t.Parallel()

	// govue's challenge route needs only the key, the submit route needs the
	// key and the mail server. Without the key both answer 503.
	cases := []struct {
		name          string
		app           func(t *testing.T) *app
		wantChallenge int
	}{
		{
			name: "no challenge key and no mail server",
			app: func(t *testing.T) *app {
				a, _ := newTestApp(t, apiconfig.Config{})
				return a
			},
			wantChallenge: http.StatusServiceUnavailable,
		},
		{
			name: "a key without a mail server",
			app: func(t *testing.T) *app {
				a, _ := newTestApp(t, apiconfig.Config{ChallengeKey: testKeyA})
				return a
			},
			wantChallenge: http.StatusOK,
		},
		{
			name: "a mail server without a key",
			app: func(t *testing.T) *app {
				a, _ := newTestApp(t, apiconfig.Config{}, withSender(&fakeSender{}))
				return a
			},
			wantChallenge: http.StatusServiceUnavailable,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			a := tc.app(t)
			c := contactApp{app: a, sender: &fakeSender{}, clock: newTestClock()}

			challenge := decodeReply(t, c.do(t, http.MethodGet, contactChallengePath, "", "", ""))
			if challenge.status != tc.wantChallenge {
				t.Errorf("GET %s = %d, want %d", contactChallengePath, challenge.status, tc.wantChallenge)
			}
			if tc.wantChallenge == http.StatusServiceUnavailable && challenge.code != contact.CodeNotConfigured {
				t.Errorf("GET %s code = %q, want %q", contactChallengePath, challenge.code, contact.CodeNotConfigured)
			}
			submit := decodeReply(t, c.do(t, http.MethodPost, contactPath, "application/json", siteOrigin, "{}"))
			if submit.status != http.StatusServiceUnavailable || submit.code != contact.CodeNotConfigured {
				t.Errorf("POST %s = %d %q, want 503 %q", contactPath, submit.status, submit.code, contact.CodeNotConfigured)
			}

			ready := httptest.NewRecorder()
			a.admin.ServeHTTP(ready, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/readyz", nil))
			if ready.Code != http.StatusOK {
				t.Errorf("/readyz = %d, want 200: the API stays ready", ready.Code)
			}
		})
	}
}

func TestContactAcceptsAChallengeIssuedUnderThePreviousKey(t *testing.T) {
	t.Parallel()

	clock := newTestClock()
	old := newContactApp(t, apiconfig.Config{ChallengeKey: testKeyA}, clock)
	sol := old.solved(t)

	rotated := newContactApp(t, apiconfig.Config{ChallengeKey: testKeyB, ChallengeKeyPrevious: testKeyA}, clock)
	if got := rotated.submit(t, validSubmission(sol)); got.status != http.StatusOK {
		t.Fatalf("submit = %d %q, want 200 with the previous key listed", got.status, got.code)
	}

	dropped := newContactApp(t, apiconfig.Config{ChallengeKey: testKeyB}, clock)
	if got := dropped.submit(t, validSubmission(old.solved(t))); got.code != contact.CodePowInvalid {
		t.Errorf("code = %q, want %q once the previous key is gone", got.code, contact.CodePowInvalid)
	}
}

func TestContactRoutesAreBehindTheGeneralRateLimit(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{RateLimitBurst: 2, RateLimitPer: time.Hour}, newTestClock())

	var last *httptest.ResponseRecorder
	for range 3 {
		last = c.do(t, http.MethodGet, contactChallengePath, "", "", "")
	}
	if last.Code != http.StatusTooManyRequests {
		t.Fatalf("third request = %d, want 429", last.Code)
	}
	if last.Header().Get("Retry-After") == "" {
		t.Error("the refusal carries no Retry-After")
	}

	// The CV routes and the JSON 404 are not counted against the limit.
	if rec := c.do(t, http.MethodGet, "/nope", "", "", ""); rec.Code != http.StatusNotFound {
		t.Errorf("unknown path = %d, want 404", rec.Code)
	}
}

func TestContactChallengeRouteHasItsOwnClientLimit(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{ChallengeRateLimitBurst: 1, ChallengeRateLimitPer: time.Hour}, newTestClock())

	if rec := c.do(t, http.MethodGet, contactChallengePath, "", "", ""); rec.Code != http.StatusOK {
		t.Fatalf("first challenge = %d, want 200", rec.Code)
	}
	if rec := c.do(t, http.MethodGet, contactChallengePath, "", "", ""); rec.Code != http.StatusTooManyRequests {
		t.Errorf("second challenge = %d, want 429", rec.Code)
	}
}

func TestContactSubmitHasItsOwnClientLimit(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{ContactRateLimitBurst: 1, ContactRateLimitPer: time.Hour}, newTestClock())
	body := func(t *testing.T) string {
		t.Helper()
		raw, err := json.Marshal(validSubmission(c.solved(t)))
		if err != nil {
			t.Fatal(err)
		}
		return string(raw)
	}
	post := func(t *testing.T, remote string) *httptest.ResponseRecorder {
		t.Helper()
		return c.doFrom(t, remote, http.MethodPost, contactPath, "application/json", siteOrigin, body(t))
	}

	if rec := post(t, "203.0.113.7:4000"); rec.Code != http.StatusOK {
		t.Fatalf("first submit = %d, want 200: %s", rec.Code, rec.Body.String())
	}

	second := post(t, "203.0.113.7:4001")
	got := decodeReply(t, second)
	if got.status != http.StatusTooManyRequests || got.code != api.CodeTooManyRequests {
		t.Errorf("second submit from the same client = %d %q, want 429 %q", got.status, got.code, api.CodeTooManyRequests)
	}
	if second.Header().Get("Retry-After") == "" {
		t.Error("the refusal carries no Retry-After")
	}
	if n := len(c.sender.messages()); n != 1 {
		t.Errorf("sent %d mails, want 1: the refused submission must not send", n)
	}

	// The limit is per client address: another client still gets through.
	if rec := post(t, "198.51.100.9:4000"); rec.Code != http.StatusOK {
		t.Errorf("submit from another client = %d, want 200: %s", rec.Code, rec.Body.String())
	}
}

func TestContactHoneypotAnswersOKAndSendsNothing(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{}, newTestClock())

	// govue checks the honeypot before the fields and the proof of work, so a
	// bot that fills it gets no signal even with an otherwise empty body.
	cases := []struct {
		name string
		s    submission
	}{
		{name: "complete submission", s: validSubmission(c.solved(t))},
		{name: "empty fields and no proof of work", s: submission{}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			s := tc.s
			s.Website = "https://spam.example.test"
			got := c.submit(t, s)
			if got.status != http.StatusOK || !got.ok {
				t.Errorf("honeypot submit = %d ok=%v code=%q, want 200 ok", got.status, got.ok, got.code)
			}
		})
	}
	if sent := c.sender.messages(); len(sent) != 0 {
		t.Errorf("sent %d mails for a filled honeypot, want 0", len(sent))
	}
}

func TestContactMailCeilingStopsDelivery(t *testing.T) {
	t.Parallel()

	c := newContactApp(t, apiconfig.Config{MailRateLimitBurst: 1, MailRateLimitPer: time.Hour}, newTestClock())

	if got := c.submit(t, validSubmission(c.solved(t))); got.status != http.StatusOK {
		t.Fatalf("first submit = %d %q, want 200", got.status, got.code)
	}
	got := c.submit(t, validSubmission(c.solved(t)))
	if got.status != http.StatusServiceUnavailable || got.code != contact.CodeMailLimit {
		t.Errorf("second submit = %d %q, want 503 %q", got.status, got.code, contact.CodeMailLimit)
	}
	if n := len(c.sender.messages()); n != 1 {
		t.Errorf("sent %d mails, want 1", n)
	}
}
