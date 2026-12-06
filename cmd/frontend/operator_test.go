package main

import (
	"errors"
	"io/fs"
	"log/slog"
	"net/http"
	"regexp"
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
				"&#34;email&#34;:&#34;contact@example.org&#34;",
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
// The imprint and the privacy page of every language hold tokens as well.
func buildWith(t *testing.T, content, tokens string) fs.FS {
	t.Helper()
	files, err := operatorFiles()
	if err != nil {
		t.Fatalf("operatorFiles() error = %v", err)
	}
	tokenFiles, err := operatorTokenFiles()
	if err != nil {
		t.Fatalf("operatorTokenFiles() error = %v", err)
	}
	m := fstest.MapFS{}
	for _, name := range files {
		m[name] = &fstest.MapFile{Data: []byte(content)}
	}
	for _, name := range tokenFiles {
		m[name] = &fstest.MapFile{Data: []byte(content + tokens)}
	}
	return m
}

// legalPaths are the pages that name the operator in their text.
var legalPaths = []string{"/de/imprint", "/en/imprint", "/de/privacy", "/en/privacy"}

// withoutScript is what a visitor without JavaScript can read: the page minus
// its script elements, its meta tags, the second of which carries the
// operator as JSON for the page script, and the comments that mark Vue's
// fragments.
var withoutScript = regexp.MustCompile(`(?s)<script.*?</script>|<meta[^>]*>|<!--.*?-->`)

// TestLegalPagesNameTheOperatorWithoutScript serves the real prerendered
// pages and reads them as a client that runs no script: the operator's name
// and address are in the text, and no token is left.
func TestLegalPagesNameTheOperatorWithoutScript(t *testing.T) {
	t.Parallel()

	h := server(t, nil, options{}).Handler()
	for _, path := range legalPaths {
		t.Run(path, func(t *testing.T) {
			t.Parallel()
			rec := visit(t, h, path, nil)
			if rec.Code != http.StatusOK {
				t.Fatalf("GET %s status = %d, want %d", path, rec.Code, http.StatusOK)
			}
			body := withoutScript.ReplaceAllString(rec.Body.String(), "")
			for _, want := range []string{
				"Example Operator",
				"Example Street 1",
				"12345 Exampletown",
				"contact@example.org",
			} {
				if !strings.Contains(body, want) {
					t.Errorf("GET %s lacks %q in its text", path, want)
				}
			}
			if strings.Contains(rec.Body.String(), operatorTokenPrefix) {
				t.Errorf("GET %s still carries an operator token", path)
			}
			if strings.Contains(body, `role="status"`) {
				t.Errorf("GET %s shows the line for a missing operator", path)
			}
		})
	}
}

// TestLegalPagesFollowTheOptionalVariables proves an optional line is in the
// text when its variable is set, and gone with its label when it is not.
func TestLegalPagesFollowTheOptionalVariables(t *testing.T) {
	t.Parallel()

	unset := visit(t, server(t, nil, options{}).Handler(), "/en/imprint", nil).Body.String()
	for _, label := range []string{"Phone:", "Represented by:", "Register entry", "VAT ID"} {
		if strings.Contains(unset, label) {
			t.Errorf("the imprint shows %q although its variable is unset", label)
		}
	}
	// The editorial block names the operator when nobody is responsible
	// for the content: the name is there twice, address block and editorial.
	if got := strings.Count(withoutScript.ReplaceAllString(unset, ""), "Example Operator"); got != 2 {
		t.Errorf("the imprint names the operator %d times, want 2", got)
	}

	env := map[string]string{
		"OPERATOR_PHONE":               "+00 000 0000000",
		"OPERATOR_VAT_ID":              "XX000000000",
		"OPERATOR_COUNTRY":             "Exampleland",
		"OPERATOR_CONTENT_RESPONSIBLE": "Example Editor",
		"OPERATOR_DATA_PROTECTION":     "privacy@example.org",
	}
	h := server(t, env, options{}).Handler()
	imprint := withoutScript.ReplaceAllString(visit(t, h, "/en/imprint", nil).Body.String(), "")
	for _, want := range []string{"+00 000 0000000", "XX000000000", "Exampletown, Exampleland", "Example Editor"} {
		if !strings.Contains(imprint, want) {
			t.Errorf("the imprint lacks %q although its variable is set", want)
		}
	}
	if got := strings.Count(imprint, "Example Operator"); got != 1 {
		t.Errorf("the imprint names the operator %d times, want 1 with a content responsible", got)
	}
	privacy := withoutScript.ReplaceAllString(visit(t, h, "/de/privacy", nil).Body.String(), "")
	if !strings.Contains(privacy, "privacy@example.org") {
		t.Error("the privacy page lacks the data protection contact although its variable is set")
	}
}

// TestLegalPagesEscapeTheOperatorInText proves a value with markup cannot
// leave the text node it is filled into.
func TestLegalPagesEscapeTheOperatorInText(t *testing.T) {
	t.Parallel()

	h := server(t, map[string]string{"OPERATOR_NAME": `Example <b id="x">Op</b> & Co`}, options{}).Handler()
	body := withoutScript.ReplaceAllString(visit(t, h, "/de/imprint", nil).Body.String(), "")
	if strings.Contains(body, `<b id="x">`) {
		t.Error("the page carries the operator's markup unescaped")
	}
	if !strings.Contains(body, "Example &lt;b id=&#34;x&#34;&gt;Op&lt;/b&gt; &amp; Co") {
		t.Error("the page lacks the escaped form of the operator's name")
	}
}

func TestNewServerRefusesWithoutAValidOperator(t *testing.T) {
	t.Parallel()

	logger := slog.New(slog.DiscardHandler)
	page := `<meta name="operator" content="` + operatorPlaceholder + `">`
	tokens := `<p>__GOVUE_OPERATOR_NAME__</p>`

	t.Run("no operator", func(t *testing.T) {
		t.Parallel()
		cfg := loadConfig(t, nil)
		cfg.Operator = operator.Operator{}
		_, err := newServer(cfg, buildWith(t, page, tokens), logger, options{})
		if !errors.Is(err, operator.ErrRequired) {
			t.Fatalf("newServer() error = %v, want operator.ErrRequired", err)
		}
	})

	t.Run("a placeholder operator", func(t *testing.T) {
		t.Parallel()
		cfg := loadConfig(t, nil)
		cfg.Operator.City = "[City]"
		_, err := newServer(cfg, buildWith(t, page, tokens), logger, options{})
		if !errors.Is(err, operator.ErrPlaceholder) {
			t.Fatalf("newServer() error = %v, want operator.ErrPlaceholder", err)
		}
	})

	t.Run("a page without the placeholder", func(t *testing.T) {
		t.Parallel()
		_, err := newServer(loadConfig(t, nil), buildWith(t, "<html></html>", tokens), logger, options{})
		if err == nil {
			t.Fatal("newServer() error = nil, want a refusal for a page that cannot carry the operator")
		}
	})

	t.Run("a legal page without a token", func(t *testing.T) {
		t.Parallel()
		_, err := newServer(loadConfig(t, nil), buildWith(t, page, ""), logger, options{})
		if err == nil || !strings.Contains(err.Error(), "carries no "+operatorTokenPrefix+" token") {
			t.Fatalf("newServer() error = %v, want a refusal for a legal page without a token", err)
		}
	})

	t.Run("a legal page with an unknown token", func(t *testing.T) {
		t.Parallel()
		build := buildWith(t, page, tokens+`<p>__GOVUE_OPERATOR_NAMES__</p>`)
		_, err := newServer(loadConfig(t, nil), build, logger, options{})
		if err == nil || !strings.Contains(err.Error(), "names no field of the operator") {
			t.Fatalf("newServer() error = %v, want a refusal for an unknown token", err)
		}
	})

	t.Run("a token on a page the frontend does not fill", func(t *testing.T) {
		t.Parallel()
		// Every page carries the token, the legal pages included, so only the
		// check of the filled build can refuse this.
		_, err := newServer(loadConfig(t, nil), buildWith(t, page+tokens, tokens), logger, options{})
		if err == nil || !strings.Contains(err.Error(), "does not fill") {
			t.Fatalf("newServer() error = %v, want a refusal for a token on another page", err)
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
