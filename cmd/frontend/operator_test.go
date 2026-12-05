package main

import (
	"errors"
	"io/fs"
	"log/slog"
	"net/http"
	"strings"
	"testing"
	"testing/fstest"

	"github.com/ostendorf-cloud/govue/operator"

	"github.com/ostendorf-cloud/simon-ostendorf.de/internal/frontendconfig"
)

// operatorPaths is every page that carries the operator: each route and the
// 404 page of each language, with the status the page answers.
func operatorPaths(t *testing.T) map[string]int {
	t.Helper()
	paths := map[string]int{}
	for _, p := range pagePaths(t) {
		paths[p] = http.StatusOK
	}
	for _, code := range languages {
		paths["/"+code+"/nope"] = http.StatusNotFound
	}
	return paths
}

func TestOperatorIsInjectedIntoEveryPage(t *testing.T) {
	t.Parallel()

	h := server(t, nil, options{}).Handler()
	for path, status := range operatorPaths(t) {
		t.Run(path, func(t *testing.T) {
			t.Parallel()
			rec := visit(t, h, path, nil)
			if rec.Code != status {
				t.Fatalf("GET %s status = %d, want %d", path, rec.Code, status)
			}
			body := rec.Body.String()
			if strings.Contains(body, operatorPlaceholder) {
				t.Errorf("GET %s still carries the placeholder", path)
			}
			for _, want := range []string{
				`name="operator"`,
				"&#34;name&#34;:&#34;Example Operator&#34;",
				"&#34;email&#34;:&#34;operator@example.test&#34;",
			} {
				if !strings.Contains(body, want) {
					t.Errorf("GET %s lacks %s", path, want)
				}
			}
		})
	}
}

func TestOperatorLeavesAnUnsetOptionalValueOut(t *testing.T) {
	t.Parallel()

	body := visit(t, server(t, nil, options{}).Handler(), "/en/imprint", nil).Body.String()
	for _, key := range []string{"country", "phone", "vatId"} {
		if strings.Contains(body, "&#34;"+key+"&#34;") {
			t.Errorf("the page carries %q although its variable is unset", key)
		}
	}

	env := map[string]string{"OPERATOR_PHONE": "+00 000 0000000", "OPERATOR_VAT_ID": "XX000000000"}
	body = visit(t, server(t, env, options{}).Handler(), "/en/imprint", nil).Body.String()
	for _, want := range []string{"&#34;phone&#34;:&#34;+00 000 0000000&#34;", "&#34;vatId&#34;:&#34;XX000000000&#34;"} {
		if !strings.Contains(body, want) {
			t.Errorf("the page lacks %s although its variable is set", want)
		}
	}
}

// TestOperatorIsEscapedForTheAttribute proves a value that holds markup, a
// quote and an ampersand cannot leave the content attribute of the meta tag.
func TestOperatorIsEscapedForTheAttribute(t *testing.T) {
	t.Parallel()

	const name = `Example "Operator" & <script>x</script>`
	h := server(t, map[string]string{"OPERATOR_NAME": name}, options{}).Handler()
	body := visit(t, h, "/de/imprint", nil).Body.String()

	if strings.Contains(body, "<script>x</script>") {
		t.Error("the page carries the operator's markup unescaped")
	}
	if strings.Contains(body, `Example "Operator"`) {
		t.Error("the page carries the operator's quote unescaped")
	}
	// The JSON encoder writes < > & as unicode escapes, and the attribute
	// escape turns the quotes into entities. The browser undoes both.
	const slash = `\`
	unicode := strings.NewReplacer(
		"<", slash+"u003c",
		">", slash+"u003e",
		"&", slash+"u0026",
	)
	for _, want := range []string{
		unicode.Replace("<script>x</script>"),
		slash + "&#34;Operator" + slash + "&#34; " + unicode.Replace("& "),
	} {
		if !strings.Contains(body, want) {
			t.Errorf("the page lacks the escaped form %q of the operator's value", want)
		}
	}
}

// buildWith is a build whose every page the operator goes into holds content.
func buildWith(t *testing.T, content string) fs.FS {
	t.Helper()
	files, err := operatorFiles()
	if err != nil {
		t.Fatalf("operatorFiles() error = %v", err)
	}
	m := fstest.MapFS{}
	for _, name := range files {
		m[name] = &fstest.MapFile{Data: []byte(content)}
	}
	return m
}

func TestNewServerRefusesWithoutAValidOperator(t *testing.T) {
	t.Parallel()

	logger := slog.New(slog.DiscardHandler)
	page := `<meta name="operator" content="` + operatorPlaceholder + `">`

	t.Run("no operator", func(t *testing.T) {
		t.Parallel()
		cfg := loadConfig(t, nil)
		cfg.Operator = operator.Operator{}
		_, err := newServer(cfg, buildWith(t, page), logger, options{})
		if !errors.Is(err, operator.ErrRequired) {
			t.Fatalf("newServer() error = %v, want operator.ErrRequired", err)
		}
	})

	t.Run("a placeholder operator", func(t *testing.T) {
		t.Parallel()
		cfg := loadConfig(t, nil)
		cfg.Operator.City = "[City]"
		_, err := newServer(cfg, buildWith(t, page), logger, options{})
		if !errors.Is(err, operator.ErrPlaceholder) {
			t.Fatalf("newServer() error = %v, want operator.ErrPlaceholder", err)
		}
	})

	t.Run("a page without the placeholder", func(t *testing.T) {
		t.Parallel()
		_, err := newServer(loadConfig(t, nil), buildWith(t, "<html></html>"), logger, options{})
		if err == nil {
			t.Fatal("newServer() error = nil, want a refusal for a page that cannot carry the operator")
		}
	})

	t.Run("a missing page", func(t *testing.T) {
		t.Parallel()
		_, err := newServer(loadConfig(t, nil), fstest.MapFS{}, logger, options{})
		if !errors.Is(err, fs.ErrNotExist) {
			t.Fatalf("newServer() error = %v, want fs.ErrNotExist", err)
		}
	})
}

// TestFrontendConfigRefusesWithoutAnOperator is the start: Load fails before
// newServer runs, so the process exits with a message and serves nothing.
func TestFrontendConfigRefusesWithoutAnOperator(t *testing.T) {
	t.Parallel()

	_, err := frontendconfig.Load(func(string) string { return "" })
	if !errors.Is(err, operator.ErrRequired) {
		t.Fatalf("Load() error = %v, want operator.ErrRequired", err)
	}
}
