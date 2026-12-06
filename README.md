# simon-ostendorf.de

The personal hub at [simon-ostendorf.de](https://simon-ostendorf.de): the way to development
or event technology, plus the CV.

## What it does

Two Go services, shipped as two container images under one tag. The frontend (`cmd/frontend`)
serves a Vue 3 application built on the organisation's own `govue` framework, prerendered to
static HTML in German and English from one shared route table. It holds no secret and reads
no data source. The API (`cmd/api`) serves the site's data under `/api` as JSON. The Ingress
routes `/api` to the API and every other path to the frontend, so the browser sees one
origin. See `docs/adr/0001-split-the-site-into-frontend-and-api-images.md` for the reasons.

## Install

```sh
task setup
```

Installs the pinned toolchain (Go, Node, pnpm, and the lint and release tooling) through
`mise`.

## Use

```sh
task web:build   # builds the SPA into cmd/frontend/dist
task prerender    # renders every route and locale into cmd/frontend/dist
task build        # compiles bin/frontend and bin/api
bin/frontend      # the pages, on :8080
ADDR=:9080 ADMIN_ADDR=:9081 bin/api   # the API, on other ports than the frontend
```

Both binaries read their configuration from the environment; see the Configuration tables
below. Only the API has secret-shaped variables, each with a `_FILE` twin. `/healthz`,
`/readyz` and `/metrics` answer on a second, administrative listener (`ADMIN_ADDR`), never on
the public one.

## Configuration

Both binaries read these.

| Variable | Purpose | Default | Required |
| --- | --- | --- | --- |
| `ADDR` | Address the public HTTP server listens on | `:8080` | no |
| `ADMIN_ADDR` | Address govue's admin listener listens on: `/healthz`, `/readyz` and `/metrics` | `:8081` | no |
| `LOG_LEVEL` | `debug`, `info`, `warn` or `error` | `info` | no |
| `TRUSTED_PROXIES` | Comma separated CIDRs of the reverse proxies whose `X-Forwarded-For` is believed. Needed behind an ingress: the access log, page view counting in the frontend and the per client rate limits of the API's contact routes use the resolved visitor address. Empty, every request counts as the proxy's | empty, trust nothing | no |
| `ALLOW_PLAIN_HTTP` | Drops the `Strict-Transport-Security` header, for a plain HTTP development run. Never set it on a reachable host | `false` | no |

The API reads this as well.

| Variable | Purpose | Default | Required |
| --- | --- | --- | --- |
| `CVD_URL` | Base URL of cvd, the cv repository's service, for example `https://cv.example.org`. cvd may be reachable only inside a private network. `/api/cv` and `/api/cv.pdf` read it. No credentials, query or fragment. Not a secret. Optional: the API starts and runs without it | unset, both routes answer 503 `not_configured` | no |
| `SITE_URL` | This site's own public origin. Its host is the audience of every contact challenge and its origin the only one the contact form accepts | `https://simon-ostendorf.de` | no |
| `CHALLENGE_KEY` | Hex encoded key of at least 32 random bytes that signs the proof of work challenges. Secret. `CHALLENGE_KEY_FILE` reads it from a file | unset, both contact routes answer 503 `not_configured` | no |
| `CHALLENGE_KEY_PREVIOUS` | The key a rotation replaces, still accepted for verifying. Needs `CHALLENGE_KEY`. Secret. `CHALLENGE_KEY_PREVIOUS_FILE` reads it from a file | unset | no |
| `CONTACT_TO` | Recipient of every contact mail. The API refuses to start without it | none | yes |
| `CONTACT_FROM` | Sender of every contact mail, `Name <address>` | `simon-ostendorf.de <no-reply@ostendorf.cloud>` | no |
| `SMTP_HOST` | Mail server the contact form submits through. Port 587 uses STARTTLS, port 465 starts TLS at connect, a server that offers neither is refused | unset, the submission answers 503 `not_configured` | no |
| `SMTP_PORT` | Port of the mail server | `587` | no |
| `SMTP_USERNAME` | AUTH user name, with `SMTP_PASSWORD` or not at all. Secret. `SMTP_USERNAME_FILE` reads it from a file | unset, no AUTH | no |
| `SMTP_PASSWORD` | AUTH password. Secret. `SMTP_PASSWORD_FILE` reads it from a file | unset, no AUTH | no |
| `RATE_LIMIT_BURST`, `RATE_LIMIT_PER` | Requests per client address to both contact routes together | `120` per `1m` | no |
| `CHALLENGE_RATE_LIMIT_BURST`, `CHALLENGE_RATE_LIMIT_PER` | Challenges one client address may ask for | `10` per `20s` | no |
| `CONTACT_RATE_LIMIT_BURST`, `CONTACT_RATE_LIMIT_PER` | Messages one client address may send | `5` per `10m` | no |
| `MAIL_RATE_LIMIT_BURST`, `MAIL_RATE_LIMIT_PER` | Mails the process sends in total, whoever asks | `50` per `1h` | no |

The limiters live in the memory of the process, so run one API replica. A burst is a count, a
`_PER` value a Go duration.

The frontend reads these as well.

| Variable | Purpose | Default | Required |
| --- | --- | --- | --- |
| `SITE_URL` | This site's own public origin. The frontend reads its host name, which page views are reported under. The pages, `/robots.txt` and `/sitemap.xml` carry the origin of the build (`VITE_SITE_URL`) | `https://simon-ostendorf.de` | no |
| `UMAMI_URL` | Base URL of the Umami instance. Counting is on only when this and `UMAMI_WEBSITE_ID` are both set; one alone is a startup error. Not a secret | unset, counting off | no |
| `UMAMI_WEBSITE_ID` | The website's UUID in Umami. Not a secret | unset, counting off | no |
| `UMAMI_TIMEOUT` | Bound of one post to Umami, 1s to 30s | `5s` | no |
| `UMAMI_QUEUE_SIZE` | Views waiting to be sent, 1 to 10000. A full queue drops the view | `256` | no |
| `OPERATOR_NAME` | Name of the operator, shown on the imprint and the privacy page. Not a secret, both pages are public | none | yes |
| `OPERATOR_STREET`, `OPERATOR_POSTAL_CODE`, `OPERATOR_CITY` | Address of the operator | none | yes |
| `OPERATOR_EMAIL` | Contact address, one `@` with text on both sides | none | yes |
| `OPERATOR_PHONE` | Phone number. The imprint and the privacy page show it, and leave the line out when unset | unset | no |
| `OPERATOR_VAT_ID` | VAT ID. The imprint shows it and leaves the section out when unset | unset | no |
| `OPERATOR_COUNTRY` | Country. The English imprint and privacy page show it, the German ones do not | unset | no |
| `OPERATOR_REPRESENTATIVE`, `OPERATOR_REGISTER`, `OPERATOR_CONTENT_RESPONSIBLE`, `OPERATOR_DATA_PROTECTION` | Read and validated, but no page shows them yet | unset | no |
| `FRONTEND_DEV_API_PROXY` | Development only. URL of the API that the frontend forwards `/api/` to, so a compose stack has one origin. The chart never sets it | unset | no |

The five required `OPERATOR_` variables have no default and name nobody in this repository. The
frontend refuses to start while one is missing, empty or a placeholder such as `TODO` or
`[Street]`, and reports every refused variable at once. A value has at most 300 characters, no
control character and no space at either end. A compose stack takes them from `.env`.

The operator reaches the pages in two ways, and no value is part of the image:

- The prerender writes govue's `__GOVUE_OPERATOR_*__` tokens into the text of the imprint and
  the privacy page. The frontend fills them at start, so a visitor without JavaScript reads the
  name and address in the served HTML. The email and phone number are plain text there, the
  links appear once the script runs.
- The frontend writes the operator as JSON into a `<meta name="operator">` tag of every page.
  The page script reads it and renders the same text, so hydration finds no difference.

The frontend refuses a build whose imprint or privacy page has no token, or whose other pages
carry one.

## Page view counting

Page views are counted by the frontend on the server with [Umami](https://umami.is), through
govue's `analytics` package. The API counts nothing. No script runs in the browser and nothing
reaches it.

What is counted, and what is not. This is the factual basis for the privacy page
(`web/src/legal/PrivacyText*.vue`), which states the same in both languages. Change both
together:

- A view is counted after a page was served: a `GET` that answered 200 with an HTML page.
- The URL reported is the route pattern, for example `/de/cv`. The query string, an identifier
  and the raw request path are never sent.
- No cookie is set and nothing is read from the visitor's device.
- The visitor's address is masked to its /24 (IPv4) or /48 (IPv6) before it is sent, and is
  never stored by Umami. The application's own access log is separate, see below.
- Also sent: the user agent, the first language tag of `Accept-Language`, and the origin
  (scheme, host, port, no path) of another site that linked here.
- A visitor who sends `DNT: 1` or `Sec-GPC: 1` is not counted at all.
- A prefetch, a request that is not a document load, a bot, a client on a private address, a
  redirect, a 404, an asset, `robots.txt`, `sitemap.xml` and the health and metrics routes are
  not counted.

Counting is off unless `UMAMI_URL` and `UMAMI_WEBSITE_ID` are both set, and the site logs once
at startup which it is. Behind a reverse proxy set `TRUSTED_PROXIES`, or every request looks
like it came from the proxy and none is counted. A slow or unreachable Umami never delays a
response: views go through a bounded queue and are dropped when it is full, counted in the
`analytics_views_dropped_total` metric.

## Access log

The frontend and the API each write one structured line per request through govue's
`middleware.AccessLog`: time, method, route pattern (never the raw path or query), status,
bytes, duration, the client address and the request id. The client address is resolved through
`TRUSTED_PROXIES`, so behind an ingress it is the visitor and not the proxy. No user agent and
no referrer are logged. The health routes of the admin listener are not on this handler. The
privacy page (section "Server log files") states these fields, and separately the cluster
ingress log, which is outside this repository. Both logs are kept 30 days, operated by the
owner. Change the fields and the text together.

## Container

```sh
cp .env.example .env   # CONTACT_TO is required, the five OPERATOR_ values too
docker compose up --build
```

Builds both images from the one multi-stage `Dockerfile` and serves the site at
`http://localhost:8080`. The `frontend` stage builds the Vue bundle, then a static Go binary,
then a minimal non-root runtime stage with no shell. The `api` stage skips the Node stage. In
the compose stack the frontend forwards `/api/` to the API through `FRONTEND_DEV_API_PROXY`.

The copied `.env` carries a made up `CONTACT_TO` on `example.test`, which the API refuses to
start without. Replace it for a real run.

```sh
docker build --target frontend .
docker build --target api .
```

Each image is one manifest list for `linux/amd64` and `linux/arm64`. Both images are released
under one tag, as `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` and
`ghcr.io/ostendorf-cloud/simon-ostendorf-de-api`. `docker-compose.yaml` is for local
development only; see `charts/simon-ostendorf.de/README.md` for a cluster installation, its
values and its NetworkPolicy objects.

## Development

```sh
task setup
task check
```

`task check` runs every lint, build and test target one after another; `task --list` shows
them individually. `task web:build` and `task prerender` both have to run before `task build`
or `task test:go` can compile `cmd/frontend`, since it embeds both outputs; `task build` and
`task test:go` already declare that dependency, so running either one through Task is enough.
`cmd/api` embeds nothing, so `task build:api` needs no frontend build.

Releases are driven by [release-me](https://github.com/ostendorf-cloud/release-me):
Conventional Commits decide the version, and merging the release pull request it maintains
cuts the release. `CHANGELOG.md` is generated, never hand edited.

## License

Proprietary, all rights reserved. See `LICENSE` and `NOTICE`.
