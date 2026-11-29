# cmd/api

The API image. It serves the site's data under `/api` as JSON and is the only workload that
talks to cvd. The Ingress routes `/api` here and every other path to `cmd/frontend`.

## Files

- `main.go` loads `internal/apiconfig` and runs the public and the admin listener.
- `app.go` builds both handlers. The public chain is `Recover`, `RequestID`, the security
  headers, the metrics and the access log around the mux.
- `main_test.go` holds `TestAPIEmbedsNoFrontend`.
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
- The API holds no secret. `CVD_URL` is a plain URL. A secret-shaped variable is read through
  govue's `envconf.SecretOrFile` and gets a line in the README's Configuration table.
- The cvd client belongs here and nowhere else. The frontend must never reach cvd.
