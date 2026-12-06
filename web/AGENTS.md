# web

The Vue 3 single page application. It consumes govue's Vue package as a pnpm git dependency.
`task web:build` writes the bundle into `cmd/frontend/dist`, `task prerender` adds the pages.

## Layout

- `src/i18n` holds the German and English catalogues. German is the source of truth. English
  falls back to German for a key not yet translated. `locales.test.ts` fails the build on a key
  present in one catalogue and missing from the other.
- `src/router/index.ts` builds one vue-router route per `routes.json` entry, the locale
  redirect and the 404 route.
- `src/lib/seo.ts` resolves each route's title, meta description and hreflang alternates from
  the same table. `src/lib/routeTable.ts` reads and validates it.
- `src/views` holds the pages: home, cv, contact, imprint, privacy and the 404 page.
- `src/lib/cv.ts` reads the cv document in the browser, after mount, from `/api/cv?lang=`
  through govue's client. One request, the language only, same origin. `isCvDocument` accepts
  schema version 1 with all sections present, anything else is "unavailable". `cv.fixture.ts`
  holds the test document and the fetch stubs.
- `src/components` holds `AppHeader.vue`, `AppFooter.vue`, the locale switch and the theme
  toggle. The footer is govue's `GovueFooter` with `legal`.
- `src/legal` holds the site's own imprint and privacy texts, one component per page and
  language. `operator.ts` reads the operator facts the frontend binary injects as a meta tag.
  The repository holds none, tests use `operator.fixture.ts` (`Example Operator`,
  `contact@example.org`). Without an operator the imprint and the controller block of the
  privacy text show one `role="status"` line and name nobody, in both languages. An optional
  field the deployment left empty leaves its line out. `representative`, `register` and
  `contentResponsible` appear on the imprint only, the last in place of the name in the
  editorial block. `dataProtection` appears in the controller block of the privacy text only.
- `scripts/prerender.ts` server renders every route of every locale into `cmd/frontend/dist`,
  plus the 404 page per language and `sitemap.xml`. `pnpm run prerender` ends with
  `govue-check-legal`.

## Rules

- Paths are `/<locale>/` for the home page and `/<locale>/<slug>` for every other page, with no
  trailing slash. Build them with `pagePath` from `routeTable.ts`. govue's `frontend` package
  refuses a sitemap `loc` with a trailing slash below the language root.
- The canonical origin comes from `VITE_SITE_URL`, default `https://simon-ostendorf.de`. The
  image serves one production origin.
- `src/theme/simon-ostendorf-de.css` is generated from `src/theme/seeds.json`. Change a seed,
  run `pnpm run theme:generate` here and commit both files. `contrast.test.ts` fails a text
  pair below WCAG 2.2 AA in either mode.
- A change to the theme background also moves `themeColorLight` and `themeColorDark` in
  `cmd/frontend/site.go`. `TestThemeColorsMatchTheTheme` fails on drift.
- The privacy texts state what the site stores and sends. A change to that edits both language
  files in the same pull request. The README's "Page view counting" is their factual basis.
- The imprint and privacy texts follow the ostendorf.tech texts in structure and wording, with
  "wir" and the formal "Sie". Keep its sections wherever the site behaves the same. The site has
  no cookie, so that passage is dropped. The h3 "Kontaktformular" and "Contact form" describe
  the form: data, purpose, legal basis, recipient, proof of work, the rate limit counters in
  memory and no cookie. Their facts come from govue's contact package. Retention, the own
  hardware and the ingress log fields are the owner's promise, no code shows them.
  `legal.test.ts` pins the headings and the claims.
- The contact page is govue's `GovueContactForm` in `ContactView.vue`. The site builds no form,
  proof of work or mail code. The client is `createClient({ credentials: 'omit' })`, because the
  API sets no cookie and the form needs no CSRF token. The form requires consent and links the
  privacy page of the current language. `i18n/index.ts` sets `formality: 'formal'`, so govue's
  own German texts say "Sie". The form, consent and noscript texts are drafts for the owner's
  review. `ContactView.test.ts` pins that every request stays on the page's own origin.
- The cv page fetches only in the browser. The prerender never fetches, so the prerendered cv
  page is the heading, the loading state and a `noscript` note, with no cv content.
- Every failure of the cv read shows the same neutral placeholder: a 503 `not_configured`, a
  503 `unavailable`, a network failure, an unknown schema version, a missing section and a
  document with no entry. Never an error page. The PDF link points at `/api/cv.pdf?lang=`
  and shows only while a document is shown. A section with no entry is left out.
- A certificate is expired when its `valid_until` month (`YYYY-MM`) is before the current
  UTC month. `isExpired` in `lib/cv.ts` is the one rule.
- `task web:lint`, `web:format`, `web:types` and `web:test` run the package's own checks.
