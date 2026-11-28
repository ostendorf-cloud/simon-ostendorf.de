# internal/routes

The site's one route table. `routes.json` lists every page as a name, a slug and the prerendered
file that answers it. It is checked in and embedded through `//go:embed`.

## Who reads it

- `cmd/frontend`'s build test checks the prerendered output against it.
- `web/scripts/prerender.ts` renders one file per route and locale from it.
- `web/src/router/index.ts` builds one vue-router route per entry.
- `web/src/lib/seo.ts` resolves titles, descriptions and hreflang alternates from it.
- `web/src/lib/routeTable.ts` is the shared reader on the Vue side.

A page added to one side and not the other can no longer happen, because there is one list.

## Rules

- Add a page by adding one entry here, then its view in `views` of `router/index.ts`, its
  catalogue keys and its title and description keys in `seo.ts`.
- Path rule: the home page is `/<lang>/`. Every other page is `/<lang>/<slug>`, with no
  trailing slash. `pagePath` in `routeTable.ts` is the one place that builds a path.
- A route marked `"legal": true` must have the slug `imprint`, `privacy` or `terms`. The legal
  flag does not change its path.
- `Parse` rejects an entry with no name or no file, a repeated name, slug or file, and a legal
  entry with another slug. `validateRouteTable` in `routeTable.ts` enforces the same rules,
  because the frontend reads `routes.json` through Vite and not through Go.
- `testdata/` holds the fixtures. `routes_test.go` and `routeTable.test.ts` both read them.
  Add a fixture once and both validators check it.
- The Dockerfile copies `routes.json` into the Node stage at the same relative path. Keep that
  path when the file moves.
