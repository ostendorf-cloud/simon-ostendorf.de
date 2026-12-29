// SPDX-License-Identifier: Apache-2.0
package app_test

import (
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/app"
)

func freeAddress(t *testing.T) string {
	t.Helper()
	l, err := new(net.ListenConfig).Listen(t.Context(), "tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = l.Close() }()
	return l.Addr().String()
}

// get returns status 0 while nothing listens.
func get(t *testing.T, url string) (int, string) {
	t.Helper()
	req, err := http.NewRequestWithContext(t.Context(), http.MethodGet, url, nil)
	if err != nil {
		t.Fatal(err)
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return 0, ""
	}
	defer func() { _ = resp.Body.Close() }()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		t.Fatal(err)
	}
	return resp.StatusCode, string(body)
}

// The first refresh fails, as when cvd starts after the service. The interval is a day, so only the
// retry can bring the data.
func TestRunRecoversBeforeTheIntervalEnds(t *testing.T) {
	var asked atomic.Bool
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !asked.Swap(true) {
			http.Error(w, "starting", http.StatusServiceUnavailable)
			return
		}
		lang := "de"
		if r.URL.Query().Get("lang") == "en" {
			lang = "en"
		}
		switch r.URL.Path {
		case "/v1/cv":
			fmt.Fprintf(w, `{"schema_version":1,"language":%q,"experience":[{}],"projects":[]}`, lang)
		case "/v1/projects":
			fmt.Fprint(w, `{"items":[]}`)
		case "/v1/cv.pdf":
			fmt.Fprint(w, "%PDF-")
		default:
			t.Errorf("unknown path %s", r.URL.Path)
		}
	}))
	t.Cleanup(upstream.Close)
	file := t.TempDir() + "/reader"
	if err := os.WriteFile(file, []byte("fixture"), 0o600); err != nil {
		t.Fatal(err)
	}
	listen, metrics := freeAddress(t), freeAddress(t)
	for key, value := range map[string]string{
		"CVD_URL": upstream.URL, "CVD_TOKEN_FILE": file, "CVD_REFRESH_INTERVAL": "24h",
		"LISTEN_ADDR": listen, "METRICS_ADDR": metrics,
	} {
		t.Setenv("SIMON_OSTENDORF_API_"+key, value)
	}
	ctx, cancel := context.WithCancel(t.Context())
	done := make(chan error, 1)
	go func() { done <- app.Run(ctx) }()

	deadline := time.After(20 * time.Second)
	tick := time.NewTicker(50 * time.Millisecond)
	defer tick.Stop()
	for {
		if status, _ := get(t, "http://"+listen+"/v1/cv?lang=de"); status == http.StatusOK {
			break
		}
		select {
		case <-deadline:
			t.Fatal("the service did not recover")
		case <-tick.C:
		}
	}
	status, body := get(t, "http://"+metrics+"/metrics")
	for _, want := range []string{`refreshes_total{result="failure"} 1`, `refreshes_total{result="success"} 1`} {
		if status != http.StatusOK || !strings.Contains(body, "simon_ostendorf_api_"+want+"\n") {
			t.Errorf("metrics lack %s: %d", want, status)
		}
	}
	cancel()
	if err := <-done; err != nil {
		t.Errorf("stop: %v", err)
	}
}
