# cmd/api

The API image. It serves the site's data under `/api` as JSON and is the only workload that
talks to cvd. The Ingress routes `/api` here and every other path to `cmd/frontend`.

## Files

- `main.go` loads `internal/apiconfig` and runs the public and the admin listener.
- `app.go` builds both handlers. The public chain is `Recover`, `RequestID`, the security
  headers, the metrics and the access log around the mux.
- `contact.go` wires govue's contact handlers and mounts `GET /api/v1/contact/challenge` and
  `POST /api/v1/contact` behind the general rate limit. It holds wiring only.
- `main_test.go` holds `TestAPIEmbedsNoFrontend`.
- `contact_test.go` drives the contact routes through the real chain with a fake `mail.Sender`
  and a moved clock.
- The CV endpoints live in `internal/cvapi`: `GET /api/cv` and `GET /api/cv.pdf`, both with
  `?lang=de|en`.

## Rules

- The API embeds no frontend. `TestAPIEmbedsNoFrontend` fails on an `embed` import or a
  `go:embed` directive. `task build:api` declares no frontend dependency on purpose.
- Every path without an endpoint answers govue's JSON 404.
- A new endpoint goes under `/api`, registered on the mux in `app.go`.
- `CVD_URL` is optional, for the binary and for the chart. Unset, the API starts, logs one
  warning, the two CV routes answer 503 `not_configured` and the rest runs, like govue's
  contact handlers. There is no default: cvd may sit on a private address. A client of the CV
  routes treats the 503 as "no CV data", not as a failure of the site.
- The CV routes read cvd only at the configured base URL. No request value reaches the
  upstream URL: not a path, a host, a query or a header. `lang` is checked against `de` and
  `en` and rebuilt. Keep that when adding a parameter.
- The JSON comes through the cv repository's public `client` package. A short per language
  cache serves the last good copy when cvd fails, and answers 503 `unavailable` only when
  nothing was ever loaded. The PDF is not kept: reads are merged per language and a failed
  read is not repeated within the backoff. It has a size cap, a timeout, a status check and
  an `application/pdf` content type check, and a redirect from cvd is refused.
- Health, readiness and metrics live on the admin listener only. Never route them through the
  Ingress.
- The contact form is govue's `contact` package, nothing of the site's own: no proof of work,
  mail or form code here. The routes carry no method in the mux pattern, so a wrong method gets
  govue's JSON 405. The form is stateless: no session, no cookie, no CSRF token. The origin
  check, a strict JSON content type, a signed single use challenge bound to the site host and
  the rate limits protect it.
- The contact sender is wrapped with govue's `metrics.WrapSender` in `app.go`, so the admin
  port serves `mail_messages_total{result}` with `ok`, `error` and `refused`. No label carries
  an address, a path or an error text. A sender that is nil stays nil and is not wrapped, so
  without `SMTP_HOST` the series is absent and the 503 `not_configured` answer holds.
- The limiters, the mail ceiling and the replay set of the challenge live in the memory of this
  one process. The chart keeps one replica and `Recreate` for that reason. Never add a second
  replica without a shared store, which is out of scope.
- `CONTACT_TO` is required and has no default: an unset, empty, blank or invalid value stops
  the start with an error naming it. The tests use `inbox@example.test`.
- Without `CHALLENGE_KEY` both contact routes answer 503 `not_configured`. Without `SMTP_HOST`
  the challenge route works and only the submission answers 503, which is govue's behaviour.
  The API starts and stays ready either way, and govue logs one warning at start.
- Three variables are secret shaped: `CHALLENGE_KEY`, `SMTP_USERNAME` and `SMTP_PASSWORD`,
  each with a `_FILE` twin read through govue's `envconf.SecretOrFile`. `CHALLENGE_KEY_PREVIOUS`
  is for a rotation. An error names a variable and never a value. `CVD_URL` is a plain URL.
- The cvd client belongs here and nowhere else. The frontend must never reach cvd.
