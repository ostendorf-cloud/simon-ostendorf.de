# simon-ostendorf.de

Simon Ostendorf's personal domain: the way to development or event technology, plus the CV.

The global baseline already applies here and is not repeated below.

## Layout

The tree and the root `README.md` show the directories. Path specific knowledge lives in
nested `AGENTS.md` files that load when a file below their directory is read.

- The site runs as two images, released under one tag and deployed together: the frontend
  (`cmd/frontend`, binary `bin/frontend`) and the API (`cmd/api`, binary `bin/api`). The
  Ingress routes `/api` to the API and every other path to the frontend. See
  `docs/adr/0001-split-the-site-into-frontend-and-api-images.md`.
- `internal/frontendconfig` loads and validates the frontend's environment once, aggregated
  into one error, `internal/apiconfig` the API's. The frontend has no secret-shaped variable.
  The API has three: `CHALLENGE_KEY`, `SMTP_USERNAME` and `SMTP_PASSWORD`, each with a `_FILE`
  twin. See the README's Configuration tables.
- `cmd/frontend/embed.go` embeds `dist/`, the built SPA with the prerendered pages written into
  it (`task web:build`, then `task prerender`).
- `internal/embedfs` fails the frontend's start when the embedded build is missing.
- The operator of the imprint and the privacy page comes from the deployment, never from the
  repository. The frontend reads `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_POSTAL_CODE`,
  `OPERATOR_CITY` and `OPERATOR_EMAIL` (required) and seven optional `OPERATOR_*` variables
  through govue's `operator` package. A missing, empty or placeholder required value stops the
  start. The chart's `operator` block feeds them and fails the render naming each empty
  required value. The operator reaches the imprint and the privacy page as text, through
  govue's `Fill` tokens the frontend fills at start, so no script is needed, and as a meta tag
  through `Inject` for the page script. A build with a token it does not fill is refused. The
  imprint shows `phone`, `representative`, `register`, `vatId` and
  `contentResponsible`, the privacy page `phone` and `dataProtection`, and `country` stays part
  of the English address only. Tests use a fixture.
- `CONTACT_TO`, the recipient of every contact mail, has no default either. The API refuses
  to start without it and the chart fails the render on an empty `config.contactTo`. Tests
  use an address on the reserved domain `example.test`.
- `internal/routes` is the one route table, `routes.json`.
- `internal/depsync` holds the tests behind `task check:govue-version`.
- `web/` is the Vue SPA.
- `charts/simon-ostendorf.de/` is the Helm chart. Its `README.md` covers installing and
  configuring it. Values are nested by workload (`frontend`, `api`) with shared settings under
  `config`. The routing is fixed: `/api` goes to the API, the rest to the frontend. Images are
  `simon-ostendorf-de-frontend` and `simon-ostendorf-de-api`.
- One `Dockerfile` has a final stage per image, `frontend` and `api`.
  `docker-compose.yaml` runs both for local development.
- Both `simon-ostendorf.de` and `www.simon-ostendorf.de` exist in production, with `www`
  redirecting to the apex. `SITE_URL`, `.env.example` and `web/src/lib/seo.ts` name the apex as
  the canonical host. The chart's `ingress.hosts` default serves both.

## Nested files

- `cmd/frontend/AGENTS.md`: govue's frontend, legal aliases, counting, access log, dev proxy.
- `cmd/api/AGENTS.md`: the API, its JSON 404 and the rule that it embeds no frontend.
- `internal/routes/AGENTS.md`: the route table, its two validators and the path rule.
- `charts/AGENTS.md`: the chart's shape, the NetworkPolicy rules and its checks.
- `web/AGENTS.md`: the Vue SPA, i18n, legal texts, the contact form, the generated theme and
  the prerender.

## Docs

- `docs/adr/0001-split-the-site-into-frontend-and-api-images.md`: why two images.
- `docs/concepts/hub.md`: the concept of the personal hub and its pages, including the contact
  form.
- `docs/govue-and-pnpm.md`: govue's two halves, the Renovate setup, the three pnpm pins.

## A build needs the frontend first

`cmd/frontend` cannot compile against an empty `dist/` directory, because `go:embed` fails
when its pattern matches no file at all. `cmd/frontend/dist/` is gitignored, written by
`task web:build` and completed by `task prerender`.

`task build`, `task test:go`, `lint:vet` and `lint:golangci` declare that dependency, so
running one through Task always populates the frontend first. A bare
`go build ./cmd/frontend` or `go test ./...` outside Task fails on a fresh checkout for that
reason. Run `task web:build && task prerender` once by hand before reaching for the Go
toolchain directly.

`cmd/api` embeds nothing and needs none of this. `task build:api` declares no frontend
dependency on purpose, and `cmd/api`'s own test fails when it gains a `go:embed` directive.

## Hard constraints

- The frontend holds no secret and reads no data source. Only the API talks to cvd and to the
  mail server.
- The contact form is optional too. Without `CHALLENGE_KEY` both contact routes answer 503
  `not_configured`. Without `SMTP_HOST` only the submission does, the challenge route answers
  200. The API stays ready either way. The key and the SMTP credentials reach the pod as files
  from an existing Secret, never as a value in `values.yaml`.
- The API keeps its limiters and the proof of work replay record in process memory, so the
  chart runs one replica with the Recreate strategy. A second replica needs a shared store.
- cvd is optional. The site starts and runs without `CVD_URL`, in the binary and in the chart.
  Its address is a deployment value, never a default: cvd may be reachable only inside a
  private network.
- Paths: the home page is `/<lang>/`, every other page has no trailing slash, for example
  `/de/cv` and `/de/imprint`. govue refuses a sitemap `loc` with a slash below the root.
- govue's Go module and Vue package must name the same tag. `task check:govue-version`
  enforces it. See `docs/govue-and-pnpm.md`.
- pnpm is pinned in `mise.toml`, the Dockerfile and `renovate.json`, and moves once. See
  `docs/govue-and-pnpm.md`.
- A change to what the site stores or sends (a form, a cookie, a third party) changes the
  privacy texts in both languages in the same pull request.
- `dist/` and the generated theme file are never edited by hand.

## Verify before committing

```sh
task check
```

`task --list` shows the individual targets, including the small ones `task check` aggregates.

## Scope of this milestone

The tooling, CI, the Helm chart, the two image build, the bilingual page shell, the route
table with its prerendering, the landing page, the imprint and the privacy page are in place.
The cv page and the contact page are done:

- Done: the API serves the CV at `/api/cv` and `/api/cv.pdf`, read from cvd (`CVD_URL`).
- Done: the CV as a page, rendered in the browser from those routes. cvd is optional, so the
  page treats a 503 or a network failure as "no data" and shows a neutral placeholder, not an
  error page.
- Done: the contact form. The API serves govue's `/api/v1/contact/challenge` and
  `/api/v1/contact` with a proof of work challenge and SMTP delivery. The page uses govue's
  `GovueContactForm`. The privacy texts in both languages describe it. The form, consent and
  privacy texts are drafts until the owner has reviewed them.
- Open: no test sends a real mail. The handler tests use a fake sender, and no SMTP server
  has been exercised.

## Deviations

- `LICENSE` is proprietary, all rights reserved, not the baseline's Apache-2.0: this is Simon
  Ostendorf's own personal domain, and reusing it would misidentify the source of a service.
  No per-file licence header and no reusable license-header workflow for the same reason; the
  single `LICENSE` carries it. `NOTICE` records what `LICENSE` does not cover.
- The Helm chart lives at `charts/simon-ostendorf.de/`, matching the repository's own name, but
  its `Chart.yaml` `name` and every rendered object name use `simon-ostendorf-de` instead: a
  literal dot is invalid in a `Service`'s `metadata.name` (RFC 1035 label), which a chart named
  `simon-ostendorf.de` would otherwise produce by default.
- `helm-unittest` is pinned in `mise.toml` through mise's generic `github:` backend with a
  `postinstall` hook, not a plain registry entry: it is not in the mise registry, and
  `helm plugin install <url>` is forbidden by the baseline regardless of Helm version.
- The chart bounds `api.replicaCount` to one and renders `strategy.type: Recreate` for the API:
  the contact limiters and the proof of work replay record live in process memory. The
  frontend has neither guard.
- `config.trustedProxies` (`TRUSTED_PROXIES`) exists because page view counting, the access log
  and the per client rate limits of the contact routes resolve the visitor address, so
  the chart refuses an Ingress or an HTTPRoute without the list. An empty value behind a route
  means no visitor is counted, the access log shows the proxy's address and every visitor
  shares the proxy's one bucket in each contact limiter.
