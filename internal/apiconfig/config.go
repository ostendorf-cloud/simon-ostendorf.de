// Package apiconfig loads and validates the API image's environment once,
// in cmd/api's main, aggregating every problem into one error. Three
// variables are secret shaped: CHALLENGE_KEY, SMTP_USERNAME and SMTP_PASSWORD.
// Each has a _FILE twin, and the chart sets only the twin.
package apiconfig

import (
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"net/mail"
	"net/netip"
	"net/url"
	"time"

	"github.com/ostendorf-cloud/govue/clientip"
	"github.com/ostendorf-cloud/govue/contact"
	"github.com/ostendorf-cloud/govue/envconf"
	"github.com/ostendorf-cloud/govue/logging"
	govuemail "github.com/ostendorf-cloud/govue/mail"
	"github.com/ostendorf-cloud/govue/pow"
)

// Defaults applied to a setting left unset in the environment.
const (
	// DefaultSiteURL is this site's own production origin: the challenge is
	// bound to its host and the contact form trusts its origin.
	DefaultSiteURL = "https://simon-ostendorf.de"
	// DefaultContactFrom is the envelope sender of every contact mail, the
	// owner's decision of 2026-12-03. The recipient has no default: CONTACT_TO
	// is required.
	DefaultContactFrom = "simon-ostendorf.de <no-reply@ostendorf.cloud>"

	// The general limit applies to both contact routes per client address.
	DefaultRateLimitBurst = 120
	DefaultRateLimitPer   = time.Minute

	// The three contact limits are govue's own defaults.
	DefaultChallengeRateLimitBurst = contact.DefaultChallengeBurst
	DefaultChallengeRateLimitPer   = contact.DefaultChallengePer
	DefaultContactRateLimitBurst   = contact.DefaultClientBurst
	DefaultContactRateLimitPer     = contact.DefaultClientPer
	DefaultMailRateLimitBurst      = contact.DefaultMailBurst
	DefaultMailRateLimitPer        = contact.DefaultMailPer
)

// Config is every setting the API reads from the environment.
type Config struct {
	// Addr is the public HTTP listener's address.
	Addr string
	// AdminAddr is the admin listener's address: /healthz, /readyz and
	// /metrics, reached only from inside the cluster, never through the
	// chart's own Ingress.
	AdminAddr string
	LogLevel  slog.Level
	// TrustedProxies are the reverse proxies whose X-Forwarded-For header is
	// believed when resolving a client's address for the access log and the
	// rate limits. Empty trusts nothing, so a client behind a proxy then
	// counts as the proxy.
	TrustedProxies []netip.Prefix
	// AllowPlainHTTP drops the Strict-Transport-Security header, for a plain
	// HTTP development run.
	AllowPlainHTTP bool
	// CVDURL is the base URL of cvd, the cv repository's service, for
	// example https://cv.example.org. Empty leaves /api/cv and /api/cv.pdf
	// answering 503 not_configured: the process still starts. Not a secret.
	CVDURL string

	// SiteURL is this site's public origin. Its host is the audience of the
	// proof of work challenge and its origin is the one the contact form
	// trusts.
	SiteURL *url.URL
	// RateLimitBurst and RateLimitPer bound the requests of one client
	// address to the contact routes.
	RateLimitBurst int
	RateLimitPer   time.Duration
	// The three limits of the contact form, see the Default constants.
	ChallengeRateLimitBurst int
	ChallengeRateLimitPer   time.Duration
	ContactRateLimitBurst   int
	ContactRateLimitPer     time.Duration
	// MailRateLimitBurst and MailRateLimitPer bound every contact mail the
	// process sends, whoever asks.
	MailRateLimitBurst int
	MailRateLimitPer   time.Duration

	// ContactTo and ContactFrom are the fixed addresses of every contact mail.
	// ContactTo is required (CONTACT_TO, no default), ContactFrom defaults to
	// DefaultContactFrom.
	ContactTo   *mail.Address
	ContactFrom *mail.Address
	// SMTP is the submission server, read by govue's mail.LoadConfig. Nil
	// while SMTP_HOST is unset: both contact routes then answer 503
	// not_configured and the process still starts.
	SMTP *govuemail.Config
	// ChallengeKey signs the proof of work challenge. Empty leaves both
	// contact routes answering 503 not_configured. Secret.
	ChallengeKey []byte
	// ChallengeKeyPrevious verifies a challenge issued under the key a
	// rotation just replaced. It needs ChallengeKey. Secret.
	ChallengeKeyPrevious []byte
}

// Load reads every setting through envconf, so a misconfigured deployment
// reports every mistake on the first start instead of one per restart.
func Load(getenv func(string) string) (Config, error) {
	l := envconf.New(getenv)

	cfg := Config{
		Addr:                    l.String("ADDR", ":8080"),
		AdminAddr:               l.String("ADMIN_ADDR", ":8081"),
		AllowPlainHTTP:          l.Bool("ALLOW_PLAIN_HTTP", false),
		SiteURL:                 l.URL("SITE_URL", DefaultSiteURL),
		RateLimitBurst:          l.Int("RATE_LIMIT_BURST", DefaultRateLimitBurst, 1, 100_000),
		RateLimitPer:            l.Duration("RATE_LIMIT_PER", DefaultRateLimitPer, time.Second, time.Hour),
		ChallengeRateLimitBurst: l.Int("CHALLENGE_RATE_LIMIT_BURST", DefaultChallengeRateLimitBurst, 1, 100_000),
		ChallengeRateLimitPer:   l.Duration("CHALLENGE_RATE_LIMIT_PER", DefaultChallengeRateLimitPer, time.Second, time.Hour),
		ContactRateLimitBurst:   l.Int("CONTACT_RATE_LIMIT_BURST", DefaultContactRateLimitBurst, 1, 100_000),
		ContactRateLimitPer:     l.Duration("CONTACT_RATE_LIMIT_PER", DefaultContactRateLimitPer, time.Second, 24*time.Hour),
		MailRateLimitBurst:      l.Int("MAIL_RATE_LIMIT_BURST", DefaultMailRateLimitBurst, 1, 100_000),
		MailRateLimitPer:        l.Duration("MAIL_RATE_LIMIT_PER", DefaultMailRateLimitPer, time.Second, 24*time.Hour),
	}

	var problems []error
	fail := func(err error) {
		if err != nil {
			problems = append(problems, err)
		}
	}

	level, err := logging.Level(l.String("LOG_LEVEL", "info"))
	fail(err)
	cfg.LogLevel = level

	proxies, err := clientip.ParseCIDRs(l.String("TRUSTED_PROXIES", ""))
	fail(err)
	cfg.TrustedProxies = proxies

	// Optional: unset is a valid deployment, a set value must be a clean URL.
	// envconf.URL has no optional form, so it only runs for a set value.
	if l.String("CVD_URL", "") != "" {
		if u := l.URL("CVD_URL", ""); u != nil {
			cfg.CVDURL = u.String()
		}
	}

	if cfg.AdminAddr == "" {
		fail(errors.New("ADMIN_ADDR must not be empty, the probes and the metrics live there"))
	}

	// CONTACT_TO has no default: the recipient is the owner's own address, and
	// none is written into the repository. Required names it when empty or
	// blank, and an empty value is not parsed on top, which would report it
	// twice.
	if contactTo := l.Required("CONTACT_TO"); contactTo != "" {
		cfg.ContactTo, err = mail.ParseAddress(contactTo)
		fail(wrap("CONTACT_TO", err))
	}
	cfg.ContactFrom, err = mail.ParseAddress(l.String("CONTACT_FROM", DefaultContactFrom))
	fail(wrap("CONTACT_FROM", err))

	// SMTP_HOST unset is the contact mail switched off, not a mistake.
	// govue's loader requires the host, so it runs only for a set one. Its
	// messages name the variable at fault, so there is no wrap here.
	if l.String(govuemail.EnvHost, "") != "" {
		smtp, err := govuemail.LoadConfig(getenv)
		fail(err)
		if err == nil {
			// The EHLO name is the site's own host name, not govue's
			// "localhost" default.
			if cfg.SiteURL != nil {
				smtp.HeloName = cfg.SiteURL.Hostname()
			}
			cfg.SMTP = &smtp
		}
	}

	cfg.ChallengeKey, err = decodeKey(l.SecretOrFile("CHALLENGE_KEY"))
	fail(wrap("CHALLENGE_KEY", err))
	cfg.ChallengeKeyPrevious, err = decodeKey(l.SecretOrFile("CHALLENGE_KEY_PREVIOUS"))
	fail(wrap("CHALLENGE_KEY_PREVIOUS", err))
	if len(cfg.ChallengeKeyPrevious) > 0 && len(cfg.ChallengeKey) == 0 {
		// govue signs every fresh challenge with its first key. With only
		// the previous key set, the retired key would issue again.
		fail(wrap("CHALLENGE_KEY_PREVIOUS", errors.New("must not be set without CHALLENGE_KEY, which would then be the one issuing")))
	}

	if err := errors.Join(append(problems, l.Err())...); err != nil {
		return Config{}, fmt.Errorf("apiconfig: %w", err)
	}
	return cfg, nil
}

// wrap names the variable a problem came from, or returns nil for no problem.
func wrap(name string, err error) error {
	if err == nil {
		return nil
	}
	return fmt.Errorf("%s: %w", name, err)
}

// decodeKey decodes raw as hex and checks its length. An empty raw means the
// key is not configured, which is no problem here. The error never carries
// the value: hex's own text names the offending byte.
func decodeKey(raw string) ([]byte, error) {
	if raw == "" {
		return nil, nil
	}
	key, err := hex.DecodeString(raw)
	if err != nil {
		return nil, errors.New("must be hex encoded")
	}
	if len(key) < pow.MinKeyLen {
		return nil, fmt.Errorf("decodes to %d bytes, at least %d are required", len(key), pow.MinKeyLen)
	}
	return key, nil
}
