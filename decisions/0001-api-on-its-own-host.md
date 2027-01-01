---
status: accepted
date: 2027-01-01
---

# Serve the API on a host of its own

## Context

The CV service answered only below `/api` on the host of the page. The owner decided on 2027-01-01 that the API of every site and app lives at `api.<domain>`.

## Options

- `/api` on the host of the page: no CORS and one certificate, but the prefix has to be cut off on the way to the service.
- `api.<domain>` only: one way to run it, but every installation needs a second name and certificate.
- `api.<domain>` as a setting, with `/api` on the host of the page while it is empty.

## Decision

The chart value `api.host` gives the API its own Ingress or HTTPRoute. The paths keep their version and lose `/api`: `https://api.<domain>/v1/cv`. An empty value keeps one host.

The service allows one origin by CORS, the one of the page, and only for reading. It sends no credentials header. The page names the API host in `connect-src`.

## Consequences

- With `api.host` set, `/api` answers on neither host. Nothing redirects, because there is no compatibility layer before 1.0.0.
- The page and the API need the same scheme. The chart takes it from the public address of the page.
- A new endpoint that changes data needs its own CORS decision: preflight requests get 405 today.
- The privacy policy names the separate address.
