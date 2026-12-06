# Personal hub: about, CV, contact, imprint, privacy

## Problem

- `www.simon-ostendorf.de` has no content yet, only the govue scaffold and a placeholder page.
- The domain used to carry the event technology business, now at ostendorf.tech, and is
  deliberately not redirected: ostendorf.dev (development) also exists, and neither sibling
  brand should swallow the person's own name.
- A visitor landing on this domain today has no way to find the person, the CV, a contact
  channel, or the two sibling sites.
- This domain needs its own imprint and privacy content: it is not the business entity
  ostendorf.tech is, and is not redirected to it.

## Goals

- A short landing page about the person, linking out to ostendorf.dev and ostendorf.tech.
- A CV page rendered from the cv repository's public data, with the PDF offered for download.
- A contact page.
- An imprint and a privacy page that describe this domain's own, actual processing.
- Every page passes the same `task check` this repository already runs.

## Non goals

- No project, skill or technology portfolio content: that lives on ostendorf.dev.
- No event technology service content, and no second copy of that business's own imprint,
  privacy or AGB: that lives on ostendorf.tech.
- No authentication or session. The contact form is the one form, and it is stateless.
- No change to the cv repository's own data model, API or release pipeline.
- No second record of the image split: ADR 0001 holds it.

## Approach

- Five pages: about/hub, CV, contact, imprint, privacy. About is a short landing page with
  two links out, not a duplicate of either sibling's own content.
- **Two images: a frontend and an API.** The frontend serves the prerendered Vue build and
  holds no data and no secret. The API serves the data under `/api` as JSON. The Ingress
  routes `/api` to the API and every other path to the frontend, so the browser sees one
  origin. ADR 0001 records the decision and the reasons.
- **CV data: read at runtime by the API, rendered in the browser.** The API is the only
  workload that talks to the cv API service (`GET /api/v1/cv`). The frontend fetches the
  data from `/api` and renders the cv page on the client. A new cv release reaches the site
  without a rebuild.
  - Cost: the cv page depends on the API and on the cv API service being up. The page shell
    still loads without them, and only the cv content is missing.
  - Cost: a crawler that runs no script sees the cv page shell and none of its content.
    Accepted by the owner. The prerendered page carries the heading, the loading state and a
    note that the page needs JavaScript. No cv content is prerendered or embedded.
  - The page lists experience, education, certificates, skills, projects and spoken
    languages. A section without an entry is left out. A certificate whose `valid_until`
    month is before the current month is marked expired. The PDF link names the language of
    the PDF and shows only while the API has a document. Skill evidence and project releases
    are not shown.
  - The API reads the cv API service through the cv repository's public Go client, with its
    own timeout and a short in-memory cache per language. `GET /api/cv?lang=de|en` returns
    the document. When cvd fails, the API serves the last good copy, and answers 503 only
    when nothing was ever loaded. The base URL comes from `CVD_URL`, optional: cvd may be
    reachable only inside the owner's private network. Without it the two cv routes answer 503
    `not_configured` and the rest of the API runs. The cv page treats that 503 as no data and
    shows a neutral placeholder.
- **PDF delivery: rendered by cvd on demand, passed through by the API.** `GET /api/cv.pdf?lang=de|en`
  fetches `/api/v1/cv.pdf` from the configured cvd base URL and streams it. The URL never
  comes from the request. The API checks the status, the `application/pdf` content type and a
  size cap, and answers 503 when cvd has no PDF. Requests that arrive together share one
  read, and a failed read is not repeated for a short backoff.
- **Visibility: filtered at the source, not in this site.** The public CV page and the
  downloadable PDF only ever carry entries the cv data model marks public. An entry marked
  non-public, such as a postal address or an NDA-bound client project, is never sent to this
  site at all. Filtering happens in the cv repository or in the API, before the data leaves
  the cluster, not as a client-side rule in this site's frontend: a browser's developer
  tools can always see what the frontend received, so a field that must never reach a
  visitor must never be sent in the first place.
- **Prerendering of the shell: yes, following ostendorf.tech's pattern.** A build step
  renders every route to static HTML (`task prerender`), embedded into the frontend binary
  and served by govue's `frontend` package, with a route table and a test proving every
  table entry has a matching prerendered file. Reason: the pages that hold static content,
  such as the landing page and the legal pages, are worth indexing, and prerendering is
  proven in this organisation's own govue scaffold family.
- **Imprint and privacy: this domain's own texts, on govue's legal routes.** Both pages are
  written for what this site does and state only what the code and the repository documents
  back. The operator comes from the deployment: the prerender writes govue's tokens into the
  text of both pages, the frontend fills them at start, so the facts are in the served HTML
  without JavaScript, and the same facts sit in a meta tag for the page script. The imprint
  names the operator (name, address, phone, e-mail, VAT ID) and has no
  dispute resolution section. The privacy page covers the controller, what the site itself
  stores (no cookie, the theme choice in local storage), the server side page view counting
  from the README's section "Page view counting", the contact form, contact by e-mail or
  phone, the rights of
  data subjects and the right to complain. Since 2026-11-30 the structure follows the
  ostendorf.tech texts (see `web/AGENTS.md`). Section 4 "Server log files" names the
  application's access log (time, method, route pattern, status, bytes, duration, the client
  address resolved behind the trusted proxies, request id; no user agent, no referrer, never
  the path or query) and the cluster ingress log as a separate log (the owner's facts). Section
  2 "Hosting" states the operator's facts: the site runs on the owner's own hardware in
  Germany with no hosting provider and no processor for hosting. Both logs are kept 30 days,
  Umami statistics 14 months, and the legal basis for logs and counting is Art. 6(1)(f) GDPR.
  Section 4 "Visitor statistics with Umami" holds the right to object (Art. 21 GDPR) and the
  Do Not Track and Global Privacy Control rule for counting. Section 4 "CV from our own
  service" states that the API reads the CV from cvd. Served at
  `/de/imprint`, `/en/imprint`, `/de/privacy` and `/en/privacy` with govue's
  redirects from `/imprint`, `/privacy` and the German aliases. No terms page: this site
  sells nothing.
- **Contact: govue's contact form, delivered by mail.** The contact page shows govue's
  `GovueContactForm`. The API serves govue's `contact` handlers at `/api/v1/contact/challenge`
  and `/api/v1/contact`. A visitor ticks a consent box, the browser solves a proof of work in a
  worker from the site's own origin, and the API sends one mail to the address in the required
  `CONTACT_TO` from `simon-ostendorf.de <no-reply@ostendorf.cloud>` through
  `mail.ostendorf.cloud` on port 587 with STARTTLS.
  - The form is stateless: no cookie, no session, no CSRF token. The origin check, a signed
    single use challenge and three rate limits plus a mail ceiling protect it.
  - The limiters and the replay record of solved challenges live in the memory of the API
    process. The chart runs one replica with the Recreate strategy for that reason.
  - `CHALLENGE_KEY`, `SMTP_USERNAME` and `SMTP_PASSWORD` are secrets. The chart mounts them from
    an existing Secret and the API reads them through their `_FILE` twins.
  - Without a key both routes answer 503 `not_configured`. Without `SMTP_HOST` the challenge
    route answers 200 and only the submission answers 503 `not_configured`. The page then says
    the form is not set up, and the API stays ready.
  - The mail holds the name, the email address as Reply-To and the message. It holds no client
    address and no user agent. The privacy texts describe this in both languages.
  - The form works only with JavaScript. The prerendered page carries a `noscript` note with
    the operator's email address.
- Runs on govue: `cmd/frontend` uses its `frontend` package for the five pages, `cmd/api`
  its HTTP packages for `/api`. Each binary has a govue admin listener that keeps health,
  readiness and metrics internal. The Helm chart in this repository ships both.
- Path rule: the home page is `/<lang>/`, every other page has no trailing slash, for example
  `/de/cv`. govue's `frontend` package answers the slash form with a redirect.

## Alternatives

- **CV data as a build input of the frontend.** Dropped by the owner decision of 2026-11-28:
  a new cv release would reach the site only after a rebuild, and the cv content would sit
  in the static pages instead of behind the API.
- **One binary that fetches the cv data and renders the pages.** Dropped: it puts the data
  source next to every page handler. ADR 0001 has the full reasons.
- **Render the PDF on demand per request.** Dropped: adds render cost and a new failure mode
  for a document that is only ever as current as the last cv release regardless, since the
  JSON and the PDF share one source.
- **Client-side filtering of a full, unfiltered cv payload.** Dropped: relies on the frontend
  never rendering a field it was never supposed to show, which a browser's own developer
  tools defeat trivially; the cv data model's visibility marker exists specifically to avoid
  this.
- **Redirect this domain to ostendorf.tech or ostendorf.dev.** Dropped before this document:
  the domain carries the person's own name, and neither sibling brand should absorb it.

## Open questions

- Does the cv API service already exclude non-public entries from what the API client reads.
  Owner: confirm with the cv repository's maintainer before the API client is written.
- Who operates `mail.ostendorf.cloud` and the `ostendorf.dev` mailbox, and whether the privacy
  texts may call the mail server a recipient of the same operator. Owner: the site's operator.
- No test has sent a real mail. The handler tests use a fake sender. Owner: the site's
  operator, with the first deployment.
