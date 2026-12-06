# cmd/frontend

The frontend image: govue's `frontend` package over the embedded build. It holds no secret,
reads no data source and serves no API.

## Files

- `main.go` loads `internal/frontendconfig`, opens the embedded build and runs the server.
- `site.go` builds govue's `frontend.Server`: languages, theme colours, security headers,
  page view counting and the development proxy.
- `site.go` also writes the operator: `Inject` fills the meta tag of every page, `Fill` the
  tokens of the imprint and the privacy page. Start fails for a page without them or a token
  elsewhere. `operator_test.go` reads the served pages without a script.
- `embed.go` embeds `dist/`, the Vite build with the prerendered pages written into it.
  `go:embed` resolves relative to its file, so `dist/` sits here and not under `internal/`.
- `build_test.go` runs against the real `dist/`. It needs `task web:build` and `task prerender`.

## Rules

- `dist/` is gitignored and generated. Never edit it by hand.
- A bare `go build ./cmd/frontend` fails on an empty `dist/`. Run `task build:frontend`.
- `task test:routes` runs `TestPrerenderedOutputMatchesRouteTable` alone. It catches a route
  with no prerendered file and a prerendered file that answers no route.
- The pages, `sitemap.xml` and `robots.txt` carry the origin of the build (`VITE_SITE_URL`).
  `SITE_URL` only names the host page views are reported under.
- `languages` in `site.go` lists English first, the default. German follows `Accept-Language`.
- `themeColorLight` and `themeColorDark` mirror `--color-bg` in
  `web/src/theme/simon-ostendorf-de.css`. `TestThemeColorsMatchTheTheme` fails on drift.

## Legal pages and aliases

- `routes.json` marks the imprint and the privacy page `"legal": true`. `task prerender` ends
  with `govue-check-legal`, which fails the build when a legal page or its footer link is
  missing.
- govue serves `/imprint`, `/privacy` and the German aliases `/impressum`, `/datenschutz` and
  `/datenschutzerklaerung` as 302 redirects. Analytics never counts them.
- This site has no terms. Adding one takes a terms page, `Terms: true` and `--require-terms`
  together.
- A change to what the site stores or sends (a form, a cookie, a third party) changes the
  privacy texts in both languages in the same pull request.

## Page view counting and the access log

- govue's chain keeps analytics innermost, directly around the mux. It reads the route pattern
  the mux sets, so nothing may sit between analytics and the mux.
- The access log writes the route pattern, the client address, no user agent and no path or
  query. The privacy text section "Server log files" (4) names exactly these fields. Change
  both together.
- The README's "Page view counting" and "Access log" sections state the same facts.
- `TRUSTED_PROXIES` decides which address counts and is logged. Behind an ingress it must be set.

## Development proxy

- `FRONTEND_DEV_API_PROXY` forwards `/api/` to the API and turns on govue's development mode.
  Only `docker-compose.yaml` sets it. The Helm chart never does.
