# cmd/api

The API image. It serves the site's data under `/api` as JSON and is the only workload that
talks to cvd. The Ingress routes `/api` here and every other path to `cmd/frontend`.

## Files

- `main.go` loads `internal/apiconfig` and runs the public and the admin listener.
- `app.go` builds both handlers. The public chain is `Recover`, `RequestID`, the security
  headers, the metrics and the access log around the mux.
- `main_test.go` holds `TestAPIEmbedsNoFrontend`.

## Rules

- The API embeds no frontend. `TestAPIEmbedsNoFrontend` fails on an `embed` import or a
  `go:embed` directive. `task build:api` declares no frontend dependency on purpose.
- Every path answers govue's JSON 404 until an endpoint exists. The API has no endpoint yet.
- A new endpoint goes under `/api`, registered on the mux in `app.go`.
- Health, readiness and metrics live on the admin listener only. Never route them through the
  Ingress.
- The API holds no secret yet. A secret-shaped variable is read through govue's
  `envconf.SecretOrFile` and gets a line in the README's Configuration table.
- The cvd client belongs here and nowhere else. The frontend must never reach cvd.
