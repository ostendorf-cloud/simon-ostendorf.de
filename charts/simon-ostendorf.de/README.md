# simon-ostendorf-de

Installs [simon-ostendorf.de](https://github.com/ostendorf-cloud/simon-ostendorf.de) on a
Kubernetes cluster. The site is two workloads released under one tag and deployed together from
one release:

| Part | Image | Serves | Values |
| --- | --- | --- | --- |
| frontend | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` | the pages, `/` | `frontend.*` |
| API | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` | the data, `/api` | `api.*` |

Each part has its own `Deployment`, `Service`, `ServiceAccount` and `NetworkPolicy`,
named `<release>-simon-ostendorf-de-frontend` and `<release>-simon-ostendorf-de-api`, with its
own selector labels. One `Ingress` or `HTTPRoute` routes `/api` to the API and every other path
to the frontend, so both share one origin and the browser needs no CORS. The API serves the CV
and the contact form.

## Prerequisites

- Kubernetes 1.27 or newer.
- Only if `httpRoute.enabled` is set: the Gateway API CRDs and a running `Gateway` with a
  listener that allows this release's namespace. See "External routing" below. This chart
  ships neither.
- Only if `metrics.serviceMonitor.enabled` is set: the `ServiceMonitor` CRD of the Prometheus
  Operator. This chart does not ship it.
- A CNI that enforces `NetworkPolicy`, because the policy is on by default. On any other
  cluster the objects render and do nothing, with no error or warning.
- For a checkout: `helm dependency build charts/simon-ostendorf.de`, which pulls the
  `ostendorf-netpol` library chart from `oci://ghcr.io/ostendorf-cloud/charts`.

- For the contact form: an existing `Secret` in the release's namespace, named by
  `existingSecret.name`. See "Contact form" below. This chart never creates it.

The API reads the CV from cvd, the `cv` repository's service. cvd is optional. Its base URL,
`config.cvd.url`, has no default and may name a host that is reachable only inside a private
network. Without it the chart renders no `CVD_URL` and no cvd egress rule, the API starts and
`/api/cv` and `/api/cv.pdf` answer 503 `not_configured`.

## Installing

```sh
helm dependency build charts/simon-ostendorf.de
helm install simon-ostendorf-de charts/simon-ostendorf.de --values operator.yaml
```

`operator.yaml` holds the five required `operator.*` values, see "Operator", and
`config.contactTo`, the recipient of every contact mail. The chart ships no default for them and
the install fails while one is empty. An empty `config.contactTo` fails the render naming it.

To serve the CV, point the API at cvd:

```sh
helm install simon-ostendorf-de charts/simon-ostendorf.de --set config.cvd.url=https://cv.example.org
```

This chart is also published as an OCI artifact, at
`oci://ghcr.io/ostendorf-cloud/charts/simon-ostendorf-de`, versioned in lock-step with every
release:

```sh
helm install simon-ostendorf-de oci://ghcr.io/ostendorf-cloud/charts/simon-ostendorf-de --version <version>
```

or pull it without installing:

```sh
helm pull oci://ghcr.io/ostendorf-cloud/charts/simon-ostendorf-de --version <version>
```

Both images default to the chart's `appVersion` as tag.

## Configuration

Every value is plain, non-secret configuration. The `frontend` and `api` blocks hold what
belongs to one part, and `config` holds what both parts read. See `values.yaml` for the full,
commented list and the root `README.md`'s Configuration table for what each environment
variable does. This chart never offers a values-driven way to create a `Secret`. The secrets
of the contact form come from an existing one, see "Contact form".

The values schema is strict at the top level: an unknown key fails the install or upgrade
instead of being ignored, so a misspelled or outdated key cannot pass silently.

`config.addr`, `config.adminAddr`, `config.logLevel` and `config.trustedProxies` reach both
parts. `config.umami` reaches the frontend only. `config.cvd` reaches the API only: it becomes
`CVD_URL` while `config.cvd.url` is set, and the frontend never reads cvd.

The chart never sets `FRONTEND_DEV_API_PROXY`. It points the frontend at a development API and
belongs on a developer's machine only.

## Operator

The imprint and the privacy page name the person behind the site. The chart passes the facts to
the frontend as `OPERATOR_*` variables. The API reads none. The frontend writes them into the
text of both pages at start, so they show without JavaScript, and into a meta tag for the page
script. No value is part of the image.

- The five required values have no default. The render fails and names each empty one.
- The schema refuses an unknown key, a value that is not a string, a control character, a space
  at either end and a value over 300 characters. Quote a numeric looking value such as the
  postal code, or pass it with `--set-string`.
- The frontend refuses to start when a required value is missing or a placeholder such as
  `TODO`, `changeme` or `[Postal address]`. The chart cannot see placeholders, the frontend does.
- An empty optional value sets no variable. The pages show `phone` when set. The imprint shows
  `vatId`, `representative`, `register` and `contentResponsible` when set. The privacy page
  shows `dataProtection` in the controller block when set. The English imprint and privacy
  page show `country`, the German ones do not.

## Replicas

`frontend.replicaCount` defaults to `1` and has no upper bound. The frontend keeps no
server-side state and rolls out with the default `RollingUpdate` strategy.

`api.replicaCount` defaults to `1`, and a value above `1` fails the render. The contact form
keeps its rate limits, the mail ceiling and the solved challenges in the memory of one pod, so
a second pod would double every limit and accept a replayed challenge. The API rolls out with
`Recreate`, so two pods never run at once. A deploy therefore has a short gap in which the API
is down. The gap resets the in-memory state, which is harmless: a challenge expires after ten
minutes anyway. `0` is allowed as a deliberate scale down.

## Contact form

The API serves the contact form at `GET /api/v1/contact/challenge` and `POST /api/v1/contact`.
It needs a signing key for the proof of work challenge and a mail server. Without the key both
routes answer 503 `not_configured`. Without `config.smtpHost` only the submission does, and the
challenge route answers 200. The API stays ready either way.

- `config.siteUrl` (`SITE_URL`) is the public origin. It is the challenge audience and the only
  origin a submission may come from. It defaults to `https://simon-ostendorf.de` and reaches
  the API only.
- `config.contactTo` and `config.contactFrom` (`CONTACT_TO`, `CONTACT_FROM`) are the recipient
  and the sender. `config.contactTo` is required and has no default: an empty value fails the
  render, and the API refuses to start without `CONTACT_TO`.
- `config.smtpHost` and `config.smtpPort` (`SMTP_HOST`, `SMTP_PORT`) name the mail server. The
  host has no default and the port defaults to `587` with STARTTLS. Setting the host also
  renders the SMTP egress rule, see "NetworkPolicy".
- `config.rateLimitBurst` and `config.rateLimitPer`, and the same pairs prefixed `challenge`,
  `contact` and `mail`, set the limits. An empty value leaves the default of the application:
  120 per 1m for all routes, 10 per 20s for the challenge, 5 per 10m for a submission and a
  ceiling of 50 mails per 1h.
- `existingSecret.name` is the `Secret` that holds the secrets. `existingSecret.keys` names the
  key for each setting: `challengeKey` (`challenge-key`), `challengeKeyPrevious` (empty, for a
  key rotation), `smtpUsername` (`smtp-username`) and `smtpPassword` (`smtp-password`). An empty
  key name leaves the setting out. A previous key without a current key fails the render.

The chart mounts each key as a file below `/run/secrets/contact` and sets the matching
`CHALLENGE_KEY_FILE`, `CHALLENGE_KEY_PREVIOUS_FILE`, `SMTP_USERNAME_FILE` and
`SMTP_PASSWORD_FILE`. No secret value passes through a value, an environment variable or a
rendered manifest. The key is at least 32 bytes long.

```sh
kubectl create secret generic simon-ostendorf-de-contact \
  --from-file=challenge-key=./challenge-key \
  --from-file=smtp-username=./smtp-username \
  --from-file=smtp-password=./smtp-password
helm install simon-ostendorf-de charts/simon-ostendorf.de \
  --set existingSecret.name=simon-ostendorf-de-contact \
  --set config.smtpHost=mail.example.org
```

## Trusted proxies and shutdown

`config.trustedProxies` becomes `TRUSTED_PROXIES` on both parts, the proxies whose
`X-Forwarded-For` the site believes. Behind an `Ingress` or a `Gateway` it lists the pods of the
controller or the Gateway, as a comma separated list of addresses or CIDRs, for example
`10.42.1.10/32` or a small range that only those pods use. It does not name the whole pod range
or the whole Service range of the cluster: a client IP header from any other pod would then be
believed. `values.schema.json` refuses a range with the prefix length 0, such as `0.0.0.0/0` or
`::/0`, because it names every address. Such a range trusts `X-Forwarded-For` from any peer, so
any client could choose the address that page view counting reports, the access log shows and
the per client limits of the contact routes use. Where the controller pods get new addresses on
a restart, use the narrowest range that covers them.

Left empty, every request comes from the proxy's own address. A value with no entry, only
commas and whitespace, counts as empty. Page view counting then sees only the proxy, the access
log shows its address, and every visitor shares the proxy's one bucket in each contact limiter,
so one visitor can use up the contact form for all. The chart refuses to render a route without it.

While a route is on and `networkPolicy.enabled` is true, `networkPolicy.ingressController.from`
must name the controller or Gateway, so the http port admits that source only. The chart
refuses to render the combination without a source. With the policy off the chart renders no
rule and the guard does not apply.

The frontend's shutdown budget is about 28 seconds: 2 seconds readiness drain, up to 20 seconds
for requests in flight, up to 5 seconds to send queued page views and 1 second of grace inside
govue's `analytics` close. `terminationGracePeriodSeconds` defaults to 30 to cover it and applies
to both parts. Lower it only together with the application's own timeouts.

## Health, readiness and metrics

`/healthz`, `/readyz` and `/metrics` are served on a second, administrative listener of each
part (`<part>.service.adminPort`, matching `config.adminAddr`, default `8081`), never on the
public port. The probes in `templates/deployment-frontend.yaml` and
`templates/deployment-api.yaml` point at the `admin` container port. `templates/ingress.yaml`
and `templates/httproute.yaml` only ever route to the two public ports. Both Services name the
admin port `admin`.

With `metrics.serviceMonitor.enabled` set, the chart renders two `ServiceMonitor` objects, one
for the API and one for the frontend. Each selects the `Service` of its part by the selector
labels and scrapes the port `admin`, path `/metrics`. One object cannot select both, because
the two parts have different selector labels. The switch is off by default, because the
`ServiceMonitor` CRD of the Prometheus Operator must exist first. The chart never ships the CRD.

```yaml
metrics:
  serviceMonitor:
    enabled: true
    interval: 30s
    labels:
      release: prometheus
```

The `NetworkPolicy` admits the scraper to the admin port either way, from
`networkPolicy.scraper.from`. See "NetworkPolicy" below.

## External routing

This chart reaches external traffic to its own `Service` objects two ways, chosen by
`ingress.enabled` and `httpRoute.enabled`. Both default to `false`: a default install creates
neither, reachable only from inside the cluster, until one is deliberately turned on. They are
mutually exclusive: turning both on fails the install or upgrade with a readable message
naming which one to turn off, enforced once in `templates/deployment-frontend.yaml`, a template
that always renders regardless of which routing flag is set.

Either route also needs `config.trustedProxies` and, while the policy is on,
`networkPolicy.ingressController.from`. The render fails without them, see "Trusted proxies and
shutdown".

The routing is fixed, the same for both and for every host:

| Path | Backend | Port |
| --- | --- | --- |
| `/api` (prefix) | the API's `Service` | `api.service.port` |
| `/` (prefix) | the frontend's `Service` | `frontend.service.port` |

The longest prefix wins, so `/api` reaches the API whatever the rule order. An admin port is
never routed. There is no values-driven way to add a backend or a per-path rule.

### Ingress

Set `ingress.enabled: true`. `ingress.hosts` lists host names only, each as `{host: ...}`, and
`ingress.tls` carries the certificate configuration directly on the `Ingress` object: this chart
owns that configuration. `ingress.hosts` defaults to both `simon-ostendorf.de`, the canonical
apex, and `www.simon-ostendorf.de`, which redirects to it in production. Both rules route to the
same backends, since this chart ships no ingress-controller-specific redirect annotation of its
own. An operator whose ingress controller should answer `www` with a redirect instead of serving
it directly adds that controller's own annotation through `ingress.annotations`.

### Gateway API HTTPRoute

Set `httpRoute.enabled: true`, `httpRoute.parentRefs.name` and `httpRoute.parentRefs.namespace`
to the `Gateway` this release attaches to. The namespace is required, not optional the way
`ingress.className` is: a `Gateway` is almost always platform owned and lives in a different
namespace than this release, and the Gateway API's own default for an unset
`parentRefs.namespace` is the `HTTPRoute`'s own namespace, normally wrong here. Both are checked
at render time, with the same fail guard style as the mutual exclusion above.

This chart never creates the `Gateway` and never ships the Gateway API CRDs (`Gateway`,
`HTTPRoute` and the rest): both are cluster-level prerequisites, installed and operated once
per cluster by the cluster operator, outside this chart. The `Gateway`'s own `allowedRoutes`
decides whether it actually accepts this `HTTPRoute`. A `httpRoute.enabled: true` release that
the `Gateway` does not allow installs without error but never actually receives traffic.

Unlike `Ingress`, an `HTTPRoute` carries no `tls` field of its own. TLS terminates on the
`Gateway`'s listener instead, which the cluster operator, not this chart, owns and configures.
`httpRoute.hostnames` only has to match a hostname the listener itself already serves for
traffic to reach this `HTTPRoute` at all.

## NetworkPolicy

The policy is rendered by the `ostendorf-netpol` library chart and is on by default. One
`networkPolicy` block configures both parts, and each part gets its own `NetworkPolicy`
selecting only its own pods. Enabled, a policy denies all other ingress and egress for its
pods. The values follow the contract of the library:

- `networkPolicy.enabled` defaults to `true`.
- `networkPolicy.dns.to` is a raw peer list. The default is CoreDNS: pods labelled
  `k8s-app=kube-dns` in `kube-system`. An empty list fails the render, because an egress policy
  with no DNS rule stops every lookup.
- `networkPolicy.<target>.to` is a raw peer list for each target the chart opens a port to. A
  peer is a `podSelector`, a `namespaceSelector`, both, or an `ipBlock`. An empty list opens the
  port only, to any destination. The targets are `umami`, `cvd` and `smtp`.
- `networkPolicy.extraEgress` and `networkPolicy.extraIngress` are raw rule lists appended as
  they are. A non empty `extraIngress` makes `Ingress` a policy type.

The pods need these targets and nothing else:

| Direction | Part | Target | Rule |
| --- | --- | --- | --- |
| Egress | both | DNS | UDP and TCP 53 to `networkPolicy.dns.to`. Always rendered first. |
| Egress | frontend | Umami, only while `config.umami.url` is set | The port of the URL to `networkPolicy.umami.to` |
| Egress | API | cvd, only while `config.cvd.url` is set | The port of the URL to `networkPolicy.cvd.to` |
| Egress | API | the mail server, only while `config.smtpHost` is set | `config.smtpPort` to `networkPolicy.smtp.to` |
| Ingress | both | the http port, `<part>.service.port` | From `networkPolicy.ingressController.from`. Empty admits any source, which a route refuses. |
| Ingress | both | the admin port, `<part>.service.adminPort` | From `networkPolicy.scraper.from`, by default the namespace `monitoring`. Always rendered. An empty list fails the render. |

The frontend reaches Umami only because page views are counted on the server. The API reaches
cvd only to read the CV and the mail server only to deliver a contact mail. Neither part makes
any other outbound call. Without its URL or host a part has DNS and nothing else, and the rule
for the target is not rendered even when `networkPolicy.umami.to`, `networkPolicy.cvd.to` or
`networkPolicy.smtp.to` is set.

The port of a target comes from the base URL: the port the URL names, else `80` for `http` and
`443` for `https`. The mail port is `networkPolicy.smtp.port`, else `config.smtpPort`. Set
`networkPolicy.umami.port` or `networkPolicy.cvd.port` when the pods listen on another port
than the URL names. That port is a pod port, not a Service port. Behind a Service that maps
one port to another it is the Service's `targetPort`.

`networkPolicy.umami.to`, `networkPolicy.cvd.to` and `networkPolicy.smtp.to` are empty by
default. The port then opens to
any destination. Name the destination to narrow it, for example:

```yaml
networkPolicy:
  cvd:
    to:
      - podSelector:
          matchLabels:
            app.kubernetes.io/name: cvd
```

A `namespaceSelector` and a `podSelector` in one peer form one peer that a pod must match both
ways. Two peers are two list items. A peer of an `ipBlock` that names a CDN or a shared load
balancer is wider than the target itself, so name the narrowest range that holds it.

`networkPolicy.ingressController.from` and `networkPolicy.scraper.from` follow the same peer
list. Naming the ingress controller's namespace and pods narrows the http port to them. While
`ingress.enabled` or `httpRoute.enabled` is set and the policy is on, the controller must be
named, or the render fails: an empty list would admit the http port from any pod.

`networkPolicy.scraper.from` names the scraper of the metrics. The library renders the rule
with its `scraperRule` helper, on the admin port of each part. The default peer is every pod
of the namespace `monitoring`, selected by the label `kubernetes.io/metadata.name`. That
namespace is an unverified default: check it against the collector of the cluster and override
the list where it differs. An empty list fails the render, because a rule with no peer would
admit the admin port from every source. The rule exists whether or not
`metrics.serviceMonitor.enabled` is set.

No rule admits kubelet probe traffic: traffic from the node a pod runs on is always allowed.

Helm replaces a list override as a whole, so a `networkPolicy.dns.to` of your own replaces the
default CoreDNS peer instead of adding to it. Set `networkPolicy.enabled` to `false` to render
no policy at all.

## Values

See `values.yaml` for the full, commented list. The `frontend` and `api` blocks have the same
shape. The ones most deployments touch:

| Key | Description | Default |
| --- | --- | --- |
| `frontend.image.repository` | The frontend's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` |
| `api.image.repository` | The API's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` |
| `<part>.image.tag` | The part's image tag | `.Chart.AppVersion` |
| `<part>.replicaCount` | The part's pod replicas. The API takes `0` or `1`, more fails the render | `1` |
| `<part>.service.port` | The part's public Service and container port, the only one `Ingress` and `HTTPRoute` route to | `8080` |
| `<part>.service.adminPort` | The part's admin listener: health, readiness and metrics, in-cluster only | `8081` |
| `<part>.resources` | The part's pod resource requests and limits | see `values.yaml` |
| `networkPolicy.enabled` | Render a `NetworkPolicy` for each part; see "NetworkPolicy" above | `true` |
| `networkPolicy.dns.to` | Raw peer list of the DNS egress rule, port 53 over UDP and TCP. An empty list fails the render | `kube-system`, `k8s-app: kube-dns` |
| `networkPolicy.umami.to` | Raw peer list of the frontend's egress to Umami, rendered while `config.umami.url` is set. Empty opens the port only | `[]` |
| `networkPolicy.umami.port` | Port of the Umami pods, when it differs from the one the URL names | the port of `config.umami.url` |
| `networkPolicy.cvd.to` | Raw peer list of the API's egress to cvd, rendered while `config.cvd.url` is set. Empty opens the port only | `[]` |
| `networkPolicy.cvd.port` | Port of the cvd pods, when it differs from the one the URL names | the port of `config.cvd.url` |
| `networkPolicy.smtp.to` | Raw peer list of the API's egress to the mail server, rendered while `config.smtpHost` is set. Empty opens the port only | `[]` |
| `networkPolicy.smtp.port` | Port of the mail server pods, when it differs from `config.smtpPort` | `config.smtpPort` |
| `networkPolicy.ingressController.from` | Raw peer list of who may reach the http port. Empty admits any source, and fails the render while a route is on and the policy is enabled | `[]` |
| `networkPolicy.scraper.from` | Raw peer list of who may reach the admin port, the metrics scraper. An empty list fails the render | every pod of the namespace `monitoring` |
| `metrics.serviceMonitor.enabled` | Render a `ServiceMonitor` for the API and one for the frontend. Needs the CRD of the Prometheus Operator | `false` |
| `metrics.serviceMonitor.interval` | Scrape interval as a Prometheus duration such as `30s`. Empty leaves the field out, so the interval of the Prometheus applies | `""` |
| `metrics.serviceMonitor.labels` | Extra labels on both `ServiceMonitor` objects, for example the label the Prometheus selects monitors by. They win on a key the chart sets too | `{}` |
| `networkPolicy.extraIngress` | Raw ingress rules appended as they are | `[]` |
| `networkPolicy.extraEgress` | Raw egress rules appended as they are | `[]` |
| `ingress.enabled` | Create an `Ingress`. Mutually exclusive with `httpRoute.enabled`; see "External routing" above. | `false` |
| `ingress.hosts` | Host names for the `Ingress`, each `{host: ...}`. The paths are fixed. | the apex and its `www` alias |
| `ingress.annotations` | Annotations for the `Ingress` | `{}` |
| `ingress.tls` | TLS configuration for the `Ingress` | `[]` |
| `httpRoute.enabled` | Create a Gateway API `HTTPRoute`. Mutually exclusive with `ingress.enabled`; see "External routing" above. | `false` |
| `httpRoute.hostnames` | Hostnames the `HTTPRoute` matches | `[]` |
| `httpRoute.annotations` | Annotations for the `HTTPRoute` | `{}` |
| `httpRoute.parentRefs.name` | Name of the `Gateway` to attach to. Required when `httpRoute.enabled` is true | `""` |
| `httpRoute.parentRefs.namespace` | Namespace the `Gateway` lives in. Required when `httpRoute.enabled` is true; see "External routing" above for why this has no same-namespace fallback | `""` |
| `httpRoute.parentRefs.sectionName` | Specific listener on the `Gateway` to attach to, when it exposes more than one | `""` |
| `operator.name` | Name of the operator, wired into `OPERATOR_NAME`. Required | `""` |
| `operator.street` | Street and number, wired into `OPERATOR_STREET`. Required | `""` |
| `operator.postalCode` | Postal code, wired into `OPERATOR_POSTAL_CODE`. Required | `""` |
| `operator.city` | City, wired into `OPERATOR_CITY`. Required | `""` |
| `operator.email` | Contact address, wired into `OPERATOR_EMAIL`. Required | `""` |
| `operator.country` | Country, wired into `OPERATOR_COUNTRY`. Optional, shown on the English pages only | `""`, unset |
| `operator.phone` | Phone number, wired into `OPERATOR_PHONE`. Optional, shown on the imprint and the privacy page | `""`, unset |
| `operator.vatId` | VAT ID, wired into `OPERATOR_VAT_ID`. Optional, shown on the imprint | `""`, unset |
| `operator.representative` | Authorised representative, wired into `OPERATOR_REPRESENTATIVE`. Optional, shown in the imprint | `""`, unset |
| `operator.register` | Register entry, wired into `OPERATOR_REGISTER`. Optional, shown in the imprint | `""`, unset |
| `operator.contentResponsible` | Person responsible for the content, wired into `OPERATOR_CONTENT_RESPONSIBLE`. Optional, shown in the imprint | `""`, unset |
| `operator.dataProtection` | Data protection contact, wired into `OPERATOR_DATA_PROTECTION`. Optional, shown in the privacy page | `""`, unset |
| `config.addr` | Address both parts' public HTTP servers listen on | `:8080` |
| `config.adminAddr` | Address of both parts' admin listeners (`ADMIN_ADDR`); must match each `adminPort` | `:8081` |
| `config.logLevel` | `debug`, `info`, `warn` or `error` | `info` |
| `config.trustedProxies` | `TRUSTED_PROXIES`, read by both parts: addresses or CIDRs of the controller or Gateway pods, not the whole pod range. Required with a route, and a value of only commas and whitespace counts as empty. Without it page view counting sees no visitor, the access log shows the proxy and every visitor shares the proxy's one bucket in each contact limiter. A range with the prefix length 0 is refused | `""` |
| `config.cvd.url` | Base URL of cvd (`CVD_URL`), read by the API only, for example `https://cv.example.org`. Optional: empty renders no `CVD_URL` and no cvd egress rule, and the CV routes answer 503. Not a secret. No credentials, query or fragment | `""` |
| `config.umami.url` | Base URL of the Umami instance (`UMAMI_URL`), read by the frontend only. Not a secret. Counting is on only when this and `config.umami.websiteId` are both set | `""` |
| `config.umami.websiteId` | The website's UUID in Umami (`UMAMI_WEBSITE_ID`), read by the frontend only. Not a secret | `""` |
| `config.siteUrl` | Public origin of the site (`SITE_URL`), read by the API only: the challenge audience and the only origin a submission may come from. No path, query or credentials | `https://simon-ostendorf.de` |
| `config.contactTo` | Required. Recipient of every contact mail (`CONTACT_TO`). An empty value fails the render | none |
| `config.contactFrom` | Sender of every contact mail (`CONTACT_FROM`) | `simon-ostendorf.de <no-reply@ostendorf.cloud>` |
| `config.smtpHost` | Mail server host (`SMTP_HOST`), no scheme or port. Empty renders no `SMTP_HOST` and no mail egress rule, and the form answers 503 | `""` |
| `config.smtpPort` | Mail server port (`SMTP_PORT`), STARTTLS on `587` | `587` |
| `config.rateLimitBurst`, `config.rateLimitPer` | Limit of all routes (`RATE_LIMIT_BURST`, `RATE_LIMIT_PER`). Empty keeps the default of the application | `""` |
| `config.challengeRateLimitBurst`, `config.challengeRateLimitPer` | Limit of the challenge route per client (`CHALLENGE_RATE_LIMIT_*`) | `""` |
| `config.contactRateLimitBurst`, `config.contactRateLimitPer` | Limit of a submission per client (`CONTACT_RATE_LIMIT_*`) | `""` |
| `config.mailRateLimitBurst`, `config.mailRateLimitPer` | Ceiling of delivered mails for the whole site (`MAIL_RATE_LIMIT_*`) | `""` |
| `existingSecret.name` | Name of the existing `Secret` with the form's secrets, mounted as files. Empty mounts nothing | `""` |
| `existingSecret.keys.challengeKey` | Key of the challenge signing key | `challenge-key` |
| `existingSecret.keys.challengeKeyPrevious` | Key of the previous signing key, for a rotation. Empty leaves it out | `""` |
| `existingSecret.keys.smtpUsername` | Key of the mail server user name. Empty leaves it out | `smtp-username` |
| `existingSecret.keys.smtpPassword` | Key of the mail server password. Empty leaves it out | `smtp-password` |
| `terminationGracePeriodSeconds` | Time each pod has to shut down, see "Trusted proxies and shutdown" | `30` |

## Upgrading

This release splits the single workload into the two parts above and nests the values by part.
It is a breaking change for an existing release:

- The one `Deployment`, `Service` and `ServiceAccount` named `<release>-simon-ostendorf-de`
  become `<release>-simon-ostendorf-de-api` and `<release>-simon-ostendorf-de-frontend`. The
  old objects are removed on upgrade and the new ones created.
- The pod selector labels change from `app.kubernetes.io/name: simon-ostendorf-de` to
  `simon-ostendorf-de-api` and `simon-ostendorf-de-frontend`. Anything outside the chart that
  selects the old labels, such as a `ServiceMonitor` or a `NetworkPolicy`, needs the new ones.
- The top level `image`, `replicaCount`, `service`, `resources`, `serviceAccount`, the probes,
  the security contexts, `podAnnotations`, `podLabels`, `nodeSelector`, `tolerations` and
  `affinity` moved under `frontend` and `api`. The old top level image named the site's own
  image. Set `frontend.image.repository` and `api.image.repository` when your values pin the
  old repository.
- The `NetworkPolicy` is on by default and rendered by the `ostendorf-netpol` library chart.
  An upgrade adds one policy per part. One top level `networkPolicy` block replaces
  `frontend.networkPolicy` and `api.networkPolicy`. The old per part keys are ignored without an
  error, so move them to the new block: `<part>.networkPolicy.ingressController` becomes
  `networkPolicy.ingressController.from`, `metrics` becomes `networkPolicy.scraper.from`,
  `dns` becomes `networkPolicy.dns.to`, `frontend.networkPolicy.umami` becomes
  `networkPolicy.umami.to` and `api.networkPolicy.cvd` becomes `networkPolicy.cvd.to`, each
  as a raw peer list. A `cidr` becomes an `ipBlock`. Set `networkPolicy.enabled` to `false`
  to keep the previous behaviour. See "NetworkPolicy".
- `networkPolicy.metrics.from` is gone and the values schema rejects it. Use
  `networkPolicy.scraper.from` instead. It differs in two ways. The admin port rule is always
  rendered, and the default admits the namespace `monitoring`, where `metrics.from` left the
  port closed while it was empty. An empty `networkPolicy.scraper.from` fails the render. Set
  the list to the namespace of your collector before the upgrade where it is not `monitoring`.
- `metrics.serviceMonitor` is new. It is off by default and adds no object. Switching it on
  needs the `ServiceMonitor` CRD of the Prometheus Operator, see "Health, readiness and
  metrics".
- The chart pins `ostendorf-netpol` 0.2.0, which adds the `scraperRule` helper.
- An empty `networkPolicy.ingressController.from` admits any source to the http port while no
  route is on. With `ingress.enabled` or `httpRoute.enabled` and the policy on, the render
  fails until the controller is named. An empty `config.trustedProxies` fails the render with a
  route as well. Set both before an upgrade that has a route on.
- The chart now has a dependency, `ostendorf-netpol`, a library chart. A checkout runs
  `helm dependency build charts/simon-ostendorf.de` before `helm lint`, `helm template` or
  `helm install`. The published package carries the dependency.
- `config.cvd.url` is new, optional and has no default. An upgrade that does not set it renders
  no `CVD_URL`, and the CV routes answer 503. While it is set, the policy opens its port to
  `networkPolicy.cvd.to`.
- The contact form adds `config.siteUrl`, `config.contactTo`, `config.contactFrom`,
  `config.smtpHost`, `config.smtpPort`, the limits, `existingSecret` and `networkPolicy.smtp`.
  Without `config.smtpHost` and a Secret the form answers 503. `config.contactTo` has no
  default and is required: set it before the upgrade, or the render fails.
- The API Deployment now uses the `Recreate` strategy, and `api.replicaCount` above `1` fails
  the render. A values file that sets a higher count needs the change before the upgrade.
- `umami.url` and `umami.websiteId` moved to `config.umami.url` and `config.umami.websiteId`.
- The values schema rejects an unknown top level key, so a values file that still sets one of
  the old top level keys above fails the install or upgrade instead of being ignored.
- `ingress.hosts[].paths` is gone and the values schema rejects it: the paths are fixed, see
  "External routing". Reduce each host to `{host: ...}`.
- `Ingress` and `HTTPRoute` names are unchanged, `<release>-simon-ostendorf-de`, but both now
  carry the two rules above.

## Uninstalling

```sh
helm uninstall simon-ostendorf-de
```

Removes both `Deployment` objects, both `Service` objects, both `ServiceAccount` objects, the
`NetworkPolicy` objects, and the `Ingress` or `HTTPRoute`, whichever was enabled,
all created by this same chart. Nothing stays behind.

## Verification

This chart is verified with:

- `helm lint`, over the default values and the documented ingress-enabled, httpRoute-enabled
  and NetworkPolicy-enabled combinations. `helm lint` never propagates a template's `fail` call.
  It logs it at INFO and still exits zero, so it covers a values mistake schema validation would
  catch, not this chart's own render-time guards.
- `helm template`, for the same combinations as `helm lint` above. The render-time guards in
  `templates/deployment-frontend.yaml`, `templates/httproute.yaml` and both NetworkPolicy
  templates are asserted by `helm-unittest` below, each to fail with its own message rather
  than merely to render.
- `kubeconform -strict`, against the rendered manifests of the must-succeed combinations. The
  `HTTPRoute` needs a second `-schema-location` for the Gateway API kinds, since the default
  schema set has none.
- [`helm-unittest`](https://github.com/helm-unittest/helm-unittest), run with
  `helm unittest charts/simon-ostendorf.de`; see `mise.toml` for how the plugin is pinned. Its
  `failedTemplate` suites cover every render-time guard.
- An install in a kind cluster, `task test:chart-install`: it builds both images, runs
  `helm install --wait` with the defaults and with `ci/egress.yaml`, and checks that both
  pods run under their `NetworkPolicy`. The `chart-install` job of the checks workflow runs it.
