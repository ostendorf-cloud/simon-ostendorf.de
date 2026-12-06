package apiconfig

import (
	"log/slog"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/ostendorf-cloud/govue/contact"
	govuemail "github.com/ostendorf-cloud/govue/mail"
)

// testKey is a valid hex challenge key, 32 bytes of the given hex digit.
func testKey(digit string) string {
	return strings.Repeat(digit, 64)
}

// testContactTo is the invented recipient every test loads with, on the
// reserved domain example.test. CONTACT_TO has no default, so a test that
// expects Load to succeed needs one.
const testContactTo = "inbox@example.test"

// env builds a getenv function over a fixed map. A key absent from the map
// behaves like an unset environment variable. The one exception is
// CONTACT_TO, which Load requires: it reads testContactTo unless the map
// names it, an empty value included. A test of the unset case builds its
// getenv by hand.
func env(values map[string]string) func(string) string {
	return func(key string) string {
		if value, ok := values[key]; ok {
			return value
		}
		if key == "CONTACT_TO" {
			return testContactTo
		}
		return ""
	}
}

// TestLoadRequiresContactTo proves CONTACT_TO has no default: unset, empty
// and blank all stop the start with a problem naming it, so no recipient
// address ever lives in the repository. A value that is no mail address is
// refused too, once.
func TestLoadRequiresContactTo(t *testing.T) {
	t.Parallel()

	cases := map[string]func(string) string{
		"unset":              func(string) string { return "" },
		"empty":              env(map[string]string{"CONTACT_TO": ""}),
		"blank":              env(map[string]string{"CONTACT_TO": "  "}),
		"not a mail address": env(map[string]string{"CONTACT_TO": "not an address"}),
	}
	for name, getenv := range cases {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			cfg, err := Load(getenv)
			if err == nil || !strings.Contains(err.Error(), "CONTACT_TO") {
				t.Fatalf("Load() error = %v, want a problem naming CONTACT_TO", err)
			}
			if n := strings.Count(err.Error(), "CONTACT_TO"); n != 1 {
				t.Errorf("Load() error = %q names CONTACT_TO %d times, want once", err.Error(), n)
			}
			if cfg.ContactTo != nil {
				t.Errorf("Load() returned ContactTo %v with an error, want the zero Config", cfg.ContactTo)
			}
		})
	}
}

func TestLoadAppliesDefaultsWhenOnlyTheRecipientIsSet(t *testing.T) {
	t.Parallel()

	cfg, err := Load(env(nil))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.Addr != ":8080" {
		t.Errorf("Addr = %q, want %q", cfg.Addr, ":8080")
	}
	if cfg.AdminAddr != ":8081" {
		t.Errorf("AdminAddr = %q, want %q", cfg.AdminAddr, ":8081")
	}
	if cfg.LogLevel != slog.LevelInfo {
		t.Errorf("LogLevel = %v, want %v", cfg.LogLevel, slog.LevelInfo)
	}
	if cfg.AllowPlainHTTP {
		t.Error("AllowPlainHTTP is on by default")
	}
	if len(cfg.TrustedProxies) != 0 {
		t.Errorf("TrustedProxies = %v, want none", cfg.TrustedProxies)
	}
	if cfg.CVDURL != "" {
		t.Errorf("CVDURL = %q, want none: the process starts without it", cfg.CVDURL)
	}
	if cfg.SiteURL.String() != "https://simon-ostendorf.de" {
		t.Errorf("SiteURL = %q, want the apex", cfg.SiteURL)
	}
	if cfg.ContactTo == nil || cfg.ContactTo.Address != testContactTo {
		t.Errorf("ContactTo = %v, want %s", cfg.ContactTo, testContactTo)
	}
	if cfg.ContactFrom.Name != "simon-ostendorf.de" || cfg.ContactFrom.Address != "no-reply@ostendorf.cloud" {
		t.Errorf("ContactFrom = %v, want the site name and no-reply@ostendorf.cloud", cfg.ContactFrom)
	}
	if cfg.RateLimitBurst != 120 || cfg.RateLimitPer != time.Minute {
		t.Errorf("general limit = %d per %v, want 120 per 1m", cfg.RateLimitBurst, cfg.RateLimitPer)
	}
	if cfg.ChallengeRateLimitBurst != contact.DefaultChallengeBurst || cfg.ChallengeRateLimitPer != contact.DefaultChallengePer {
		t.Errorf("challenge limit = %d per %v, want govue's default", cfg.ChallengeRateLimitBurst, cfg.ChallengeRateLimitPer)
	}
	if cfg.ContactRateLimitBurst != contact.DefaultClientBurst || cfg.ContactRateLimitPer != contact.DefaultClientPer {
		t.Errorf("contact limit = %d per %v, want govue's default", cfg.ContactRateLimitBurst, cfg.ContactRateLimitPer)
	}
	if cfg.MailRateLimitBurst != contact.DefaultMailBurst || cfg.MailRateLimitPer != contact.DefaultMailPer {
		t.Errorf("mail limit = %d per %v, want govue's default", cfg.MailRateLimitBurst, cfg.MailRateLimitPer)
	}
	if cfg.SMTP != nil {
		t.Error("SMTP is set without SMTP_HOST")
	}
	if len(cfg.ChallengeKey) != 0 || len(cfg.ChallengeKeyPrevious) != 0 {
		t.Error("a challenge key is set from an empty environment")
	}
}

func TestLoadOverridesEachVariable(t *testing.T) {
	t.Parallel()

	cases := []struct {
		name  string
		env   map[string]string
		check func(t *testing.T, cfg Config)
	}{
		{
			name: "ADDR",
			env:  map[string]string{"ADDR": ":9090"},
			check: func(t *testing.T, cfg Config) {
				if cfg.Addr != ":9090" {
					t.Errorf("Addr = %q, want %q", cfg.Addr, ":9090")
				}
			},
		},
		{
			name: "ADMIN_ADDR",
			env:  map[string]string{"ADMIN_ADDR": ":9091"},
			check: func(t *testing.T, cfg Config) {
				if cfg.AdminAddr != ":9091" {
					t.Errorf("AdminAddr = %q, want %q", cfg.AdminAddr, ":9091")
				}
			},
		},
		{
			name: "ALLOW_PLAIN_HTTP",
			env:  map[string]string{"ALLOW_PLAIN_HTTP": "true"},
			check: func(t *testing.T, cfg Config) {
				if !cfg.AllowPlainHTTP {
					t.Error("AllowPlainHTTP = false, want true")
				}
			},
		},
		{
			name: "LOG_LEVEL",
			env:  map[string]string{"LOG_LEVEL": "debug"},
			check: func(t *testing.T, cfg Config) {
				if cfg.LogLevel != slog.LevelDebug {
					t.Errorf("LogLevel = %v, want %v", cfg.LogLevel, slog.LevelDebug)
				}
			},
		},
		{
			name: "CVD_URL",
			env:  map[string]string{"CVD_URL": "https://cv.example.org/"},
			check: func(t *testing.T, cfg Config) {
				if cfg.CVDURL != "https://cv.example.org" {
					t.Errorf("CVDURL = %q, want %q", cfg.CVDURL, "https://cv.example.org")
				}
			},
		},
		{
			name: "TRUSTED_PROXIES",
			env:  map[string]string{"TRUSTED_PROXIES": "10.0.0.0/8, 192.0.2.1"},
			check: func(t *testing.T, cfg Config) {
				if len(cfg.TrustedProxies) != 2 {
					t.Errorf("TrustedProxies = %v, want two", cfg.TrustedProxies)
				}
			},
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			cfg, err := Load(env(tc.env))
			if err != nil {
				t.Fatalf("Load() error = %v, want nil", err)
			}
			tc.check(t, cfg)
		})
	}
}

func TestLoadRejectsInvalidValues(t *testing.T) {
	t.Parallel()

	cases := []struct {
		name string
		env  map[string]string
		want string
	}{
		{name: "log level", env: map[string]string{"LOG_LEVEL": "verbose"}, want: "verbose"},
		{name: "proxy list", env: map[string]string{"TRUSTED_PROXIES": "not-a-cidr"}, want: "trusted proxy"},
		{name: "plain http flag", env: map[string]string{"ALLOW_PLAIN_HTTP": "maybe"}, want: "ALLOW_PLAIN_HTTP"},
		{name: "cvd url without a scheme", env: map[string]string{"CVD_URL": "cv.example.org"}, want: "CVD_URL"},
		{name: "cvd url with credentials", env: map[string]string{"CVD_URL": "https://user:pw@cv.example.org"}, want: "CVD_URL"},
		{name: "cvd url with a query", env: map[string]string{"CVD_URL": "https://cv.example.org/?lang=de"}, want: "CVD_URL"},
		{name: "site url without a scheme", env: map[string]string{"SITE_URL": "simon-ostendorf.de"}, want: "SITE_URL"},
		{name: "rate limit burst of zero", env: map[string]string{"RATE_LIMIT_BURST": "0"}, want: "RATE_LIMIT_BURST"},
		{name: "rate limit window", env: map[string]string{"RATE_LIMIT_PER": "soon"}, want: "RATE_LIMIT_PER"},
		{name: "challenge limit burst", env: map[string]string{"CHALLENGE_RATE_LIMIT_BURST": "many"}, want: "CHALLENGE_RATE_LIMIT_BURST"},
		{name: "challenge limit window", env: map[string]string{"CHALLENGE_RATE_LIMIT_PER": "0s"}, want: "CHALLENGE_RATE_LIMIT_PER"},
		{name: "contact limit burst", env: map[string]string{"CONTACT_RATE_LIMIT_BURST": "-1"}, want: "CONTACT_RATE_LIMIT_BURST"},
		{name: "contact limit window", env: map[string]string{"CONTACT_RATE_LIMIT_PER": "48h"}, want: "CONTACT_RATE_LIMIT_PER"},
		{name: "mail limit burst", env: map[string]string{"MAIL_RATE_LIMIT_BURST": "0"}, want: "MAIL_RATE_LIMIT_BURST"},
		{name: "mail limit window", env: map[string]string{"MAIL_RATE_LIMIT_PER": "never"}, want: "MAIL_RATE_LIMIT_PER"},
		{name: "recipient", env: map[string]string{"CONTACT_TO": "not an address"}, want: "CONTACT_TO"},
		{name: "sender", env: map[string]string{"CONTACT_FROM": "<>"}, want: "CONTACT_FROM"},
		{name: "smtp port out of range", env: map[string]string{"SMTP_HOST": "mail.example.test", "SMTP_PORT": "70000"}, want: "SMTP_PORT"},
		{name: "smtp user name without a password", env: map[string]string{"SMTP_HOST": "mail.example.test", "SMTP_USERNAME": "user"}, want: "username and password"},
		{name: "challenge key that is not hex", env: map[string]string{"CHALLENGE_KEY": "zz"}, want: "CHALLENGE_KEY"},
		{name: "challenge key that is too short", env: map[string]string{"CHALLENGE_KEY": "abcd"}, want: "CHALLENGE_KEY"},
		{name: "previous key that is not hex", env: map[string]string{"CHALLENGE_KEY": testKey("1"), "CHALLENGE_KEY_PREVIOUS": "zz"}, want: "CHALLENGE_KEY_PREVIOUS"},
		{name: "previous key without a key", env: map[string]string{"CHALLENGE_KEY_PREVIOUS": testKey("2")}, want: "CHALLENGE_KEY_PREVIOUS"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()

			_, err := Load(env(tc.env))
			if err == nil {
				t.Fatal("Load() error = nil, want an error")
			}
			if !strings.HasPrefix(err.Error(), "apiconfig:") {
				t.Errorf("Load() error = %q, want it wrapped with \"apiconfig:\"", err.Error())
			}
			if !strings.Contains(err.Error(), tc.want) {
				t.Errorf("Load() error = %q, want it to name %q", err.Error(), tc.want)
			}
		})
	}
}

func TestLoadReportsEveryProblemAtOnce(t *testing.T) {
	t.Parallel()

	_, err := Load(env(map[string]string{"LOG_LEVEL": "verbose", "TRUSTED_PROXIES": "not-a-cidr"}))
	if err == nil {
		t.Fatal("Load() error = nil, want an error")
	}
	for _, want := range []string{"verbose", "trusted proxy"} {
		if !strings.Contains(err.Error(), want) {
			t.Errorf("Load() error = %q, want it to name %q", err.Error(), want)
		}
	}
}

func TestLoadReadsTheContactSettings(t *testing.T) {
	t.Parallel()

	cfg, err := Load(env(map[string]string{
		"SITE_URL":                   "https://example.test/",
		"RATE_LIMIT_BURST":           "7",
		"RATE_LIMIT_PER":             "2m",
		"CHALLENGE_RATE_LIMIT_BURST": "3",
		"CHALLENGE_RATE_LIMIT_PER":   "30s",
		"CONTACT_RATE_LIMIT_BURST":   "2",
		"CONTACT_RATE_LIMIT_PER":     "1h",
		"MAIL_RATE_LIMIT_BURST":      "9",
		"MAIL_RATE_LIMIT_PER":        "2h",
		"CONTACT_TO":                 "me@example.test",
		"CONTACT_FROM":               "Site <no-reply@example.test>",
		"SMTP_HOST":                  "mail.example.test",
		"SMTP_PORT":                  "465",
		"SMTP_USERNAME":              "user",
		"SMTP_PASSWORD":              "pw",
		"CHALLENGE_KEY":              testKey("a"),
		"CHALLENGE_KEY_PREVIOUS":     testKey("b"),
	}))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.SiteURL.String() != "https://example.test" {
		t.Errorf("SiteURL = %q, want the origin without a trailing slash", cfg.SiteURL)
	}
	if cfg.RateLimitBurst != 7 || cfg.RateLimitPer != 2*time.Minute {
		t.Errorf("general limit = %d per %v, want 7 per 2m", cfg.RateLimitBurst, cfg.RateLimitPer)
	}
	if cfg.ChallengeRateLimitBurst != 3 || cfg.ChallengeRateLimitPer != 30*time.Second {
		t.Errorf("challenge limit = %d per %v, want 3 per 30s", cfg.ChallengeRateLimitBurst, cfg.ChallengeRateLimitPer)
	}
	if cfg.ContactRateLimitBurst != 2 || cfg.ContactRateLimitPer != time.Hour {
		t.Errorf("contact limit = %d per %v, want 2 per 1h", cfg.ContactRateLimitBurst, cfg.ContactRateLimitPer)
	}
	if cfg.MailRateLimitBurst != 9 || cfg.MailRateLimitPer != 2*time.Hour {
		t.Errorf("mail limit = %d per %v, want 9 per 2h", cfg.MailRateLimitBurst, cfg.MailRateLimitPer)
	}
	if cfg.ContactTo.Address != "me@example.test" {
		t.Errorf("ContactTo = %q, want me@example.test", cfg.ContactTo.Address)
	}
	if cfg.ContactFrom.Name != "Site" || cfg.ContactFrom.Address != "no-reply@example.test" {
		t.Errorf("ContactFrom = %v, want Site <no-reply@example.test>", cfg.ContactFrom)
	}
	if cfg.SMTP == nil {
		t.Fatal("SMTP = nil, want the loaded server")
	}
	if cfg.SMTP.Host != "mail.example.test" || cfg.SMTP.Port != 465 || cfg.SMTP.Security != govuemail.ImplicitTLS {
		t.Errorf("SMTP = %s:%d %v, want mail.example.test:465 implicit-tls", cfg.SMTP.Host, cfg.SMTP.Port, cfg.SMTP.Security)
	}
	if cfg.SMTP.HeloName != "example.test" {
		t.Errorf("SMTP.HeloName = %q, want the site's host name", cfg.SMTP.HeloName)
	}
	if len(cfg.ChallengeKey) != 32 || len(cfg.ChallengeKeyPrevious) != 32 {
		t.Errorf("key lengths = %d and %d, want 32 and 32", len(cfg.ChallengeKey), len(cfg.ChallengeKeyPrevious))
	}
}

func TestLoadSMTPDefaultsToStartTLSOnPort587(t *testing.T) {
	t.Parallel()

	cfg, err := Load(env(map[string]string{"SMTP_HOST": "mail.ostendorf.cloud"}))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.SMTP == nil || cfg.SMTP.Port != 587 || cfg.SMTP.Security != govuemail.StartTLS {
		t.Errorf("SMTP = %+v, want port 587 with STARTTLS", cfg.SMTP)
	}
	if len(cfg.ChallengeKey) != 0 {
		t.Error("a challenge key is set from an environment without one")
	}
}

func TestLoadReadsTheSecretsFromFiles(t *testing.T) {
	t.Parallel()

	dir := t.TempDir()
	write := func(name, content string) string {
		t.Helper()
		path := filepath.Join(dir, name)
		if err := os.WriteFile(path, []byte(content), 0o600); err != nil {
			t.Fatal(err)
		}
		return path
	}

	cfg, err := Load(env(map[string]string{
		"SMTP_HOST":                   "mail.example.test",
		"SMTP_USERNAME_FILE":          write("username", "user\n"),
		"SMTP_PASSWORD_FILE":          write("password", "pw\n"),
		"CHALLENGE_KEY_FILE":          write("current", testKey("c")+"\n"),
		"CHALLENGE_KEY_PREVIOUS_FILE": write("previous", testKey("d")+"\n"),
	}))
	if err != nil {
		t.Fatalf("Load() error = %v, want nil", err)
	}
	if cfg.SMTP == nil || cfg.SMTP.Username != "user" {
		t.Errorf("SMTP.Username = %v, want the trimmed file content", cfg.SMTP)
	}
	if len(cfg.ChallengeKey) != 32 || len(cfg.ChallengeKeyPrevious) != 32 {
		t.Errorf("key lengths = %d and %d, want 32 and 32", len(cfg.ChallengeKey), len(cfg.ChallengeKeyPrevious))
	}
}

func TestLoadRefusesAVariableAndItsFileTwinTogether(t *testing.T) {
	t.Parallel()

	path := filepath.Join(t.TempDir(), "key")
	if err := os.WriteFile(path, []byte(testKey("e")), 0o600); err != nil {
		t.Fatal(err)
	}

	_, err := Load(env(map[string]string{"CHALLENGE_KEY": testKey("e"), "CHALLENGE_KEY_FILE": path}))
	if err == nil {
		t.Fatal("Load() error = nil, want an error for both the variable and its twin")
	}
	if !strings.Contains(err.Error(), "CHALLENGE_KEY") {
		t.Errorf("Load() error = %q, want it to name CHALLENGE_KEY", err.Error())
	}
}

func TestLoadErrorsNeverCarryASecretValue(t *testing.T) {
	t.Parallel()

	_, err := Load(env(map[string]string{
		"CHALLENGE_KEY":          "not-hex-secret-marker",
		"CHALLENGE_KEY_PREVIOUS": testKey("f") + "zz",
		"SMTP_HOST":              "mail.example.test",
		"SMTP_PASSWORD":          "password-marker",
	}))
	if err == nil {
		t.Fatal("Load() error = nil, want an error")
	}
	for _, leak := range []string{"secret-marker", "password-marker", testKey("f")} {
		if strings.Contains(err.Error(), leak) {
			t.Errorf("Load() error carries a secret value, found %q", leak)
		}
	}
}
