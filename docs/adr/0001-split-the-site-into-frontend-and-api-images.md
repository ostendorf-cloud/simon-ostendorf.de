# 0001. Split the site into a frontend image and an API image

Status: proposed, superseded in part by 0002 (the NetworkPolicy bullet of the Decision)

## Context

- The site was one Go binary that served the pages, the sitemap and the admin listener.
- The cv page needs data from cvd. Serving it from the page binary would put the data
  source next to every page handler.
- Pages and data cannot be restarted, scaled or given network rights apart in one binary.
- The browser must keep one origin, and every response keeps govue's security headers.
- The prerendered pages, the legal pages and the build's legal check must stay.
- The sibling site ostendorf.tech made the same choice in its ADR 0001.

## Decision

The site ships as two images under one tag: a frontend and an API.

- `cmd/frontend` is govue's `frontend` package over the embedded, prerendered `dist/`. It holds no
  secret, reads no data source and serves no API.
- `cmd/api` serves the data under `/api` as JSON and is the only workload that talks to cvd. It
  embeds no frontend.
- The Ingress sends `/api` to the API and every other path to the frontend. The browser sees one
  origin and needs no CORS.
- One `Dockerfile` has a final stage per image. Only the frontend stage runs the Node stage.
- The cv page renders on the client from the API.
- The chart ships one NetworkPolicy per workload, off by default, with egress. The frontend may
  reach DNS and, only while `config.umami.url` is set, Umami. The API may reach DNS and, only
  while `config.cvd.url` is set, cvd. The chart cannot derive cvd's address from
  `config.cvd.url`, so `api.networkPolicy.cvd` names the destination and has no default.
- The chart nests its values by workload under `frontend` and `api`, with the shared settings
  under `config`. This is a breaking change, and the chart README lists every move.

## Consequences

Better:

- The frontend pod holds no secret and gets a NetworkPolicy of its own.
- The API pod serves no HTML. Page requests survive an API rollout.
- The API build skips the Node stage and needs no frontend build first.

Worse:

- Two images, two Deployments and a second route rule to run and release.
- The chart values break: the workloads get their own values and object names.
- The cv content is not in the prerendered HTML, so a crawler that runs no script sees none of it.
- An image serves one production origin, since the pages, the sitemap and `robots.txt` carry
  `VITE_SITE_URL`.
- The API serves the CV at `/api/cv` and `/api/cv.pdf`. The cv page in the frontend, which
  renders it, is a separate issue.

## Alternatives

- Keep one `cmd/website` binary that renders data pages: the page handler would sit next to the
  data source, and pages and data would share one replica set.
- A general static web server such as nginx: it replaces govue's tested headers, legal aliases and
  language redirect with hand written config, and page view counting would have no home.
- Fetch the cv data at build time, as the concept first planned: a new cv release would reach the
  site only after a rebuild.

## Links

- Reference: ADR 0001 of ostendorf.tech,
  <https://github.com/ostendorf-cloud/ostendorf.tech/blob/main/docs/adr/0001-split-the-website-into-three-images.md>.
- Concept: `docs/concepts/hub.md`.
- Issue #75. Issues #5 and #6 move to rendering from the API.
