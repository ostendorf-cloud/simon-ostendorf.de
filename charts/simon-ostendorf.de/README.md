# simon-ostendorf-de

Installs [simon-ostendorf.de](https://github.com/ostendorf-cloud/simon-ostendorf.de) on a
Kubernetes cluster. The site is two workloads released under one tag and deployed together from
one release:

| Part | Image | Serves | Values |
| --- | --- | --- | --- |
| frontend | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` | the pages, `/` | `frontend.*` |
| API | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` | the data, `/api` | `api.*` |

Each part has its own `Deployment`, `Service`, `ServiceAccount` and optional `NetworkPolicy`,
named `<release>-simon-ostendorf-de-frontend` and `<release>-simon-ostendorf-de-api`, with its
own selector labels. One `Ingress` or `HTTPRoute` routes `/api` to the API and every other path
to the frontend, so both share one origin and the browser needs no CORS. The API serves no
endpoint yet. It is deployed so the routing and the image exist before the first one lands.

## Prerequisites

- Kubernetes 1.27 or newer.
- Only if `httpRoute.enabled` is set: the Gateway API CRDs and a running `Gateway` with a
  listener that allows this release's namespace. See "External routing" below. This chart
  ships neither.
- Only if a `NetworkPolicy` is enabled: a CNI that enforces `NetworkPolicy`. On any other
  cluster the objects render and do nothing, with no error or warning.

There is no secret-shaped configuration yet, and so no `Secret` prerequisite.

The API reads the CV from cvd, the `cv` repository's service. cvd is optional. Its base URL,
`config.cvd.url`, has no default and may name a host that is reachable only inside a private
network. Without it the chart renders no `CVD_URL` and no cvd egress rule, the API starts and
`/api/cv` and `/api/cv.pdf` answer 503 `not_configured`.

## Installing

```sh
helm install simon-ostendorf-de charts/simon-ostendorf.de
```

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

Every setting is plain, non-secret configuration. The `frontend` and `api` blocks hold what
belongs to one part, and `config` holds what both parts read. See `values.yaml` for the full,
commented list and the root `README.md`'s Configuration table for what each environment
variable does. This chart never offers a values-driven way to create a `Secret`: there is
nothing secret-shaped to put in one yet.

The values schema is strict at the top level: an unknown key fails the install or upgrade
instead of being ignored, so a misspelled or outdated key cannot pass silently.

`config.addr`, `config.adminAddr`, `config.logLevel` and `config.trustedProxies` reach both
parts. `config.umami` reaches the frontend only. `config.cvd` reaches the API only: it becomes
`CVD_URL` while `config.cvd.url` is set, and the frontend never reads cvd.

The chart never sets `FRONTEND_DEV_API_PROXY`. It points the frontend at a development API and
belongs on a developer's machine only.

## Replicas

`frontend.replicaCount` and `api.replicaCount` both default to `1` and have no upper bound.
Neither part keeps server-side session state, so more than one replica, or two pods briefly
coexisting during an ordinary rolling update, is harmless. Both Deployments roll out with the
default `RollingUpdate` strategy.

## Trusted proxies and shutdown

`config.trustedProxies` refuses a `/0` range (`0.0.0.0/0` or `::/0`) in the values schema. Such a
range trusts `X-Forwarded-For` from any peer, so any client could choose the address that page
view counting reports. List the proxy's own range instead. An empty value is allowed, also with
`ingress.enabled`: counting is optional, and it then simply sees no visitor behind the proxy.

The frontend's shutdown budget is about 28 seconds: 2 seconds readiness drain, up to 20 seconds
for requests in flight, up to 5 seconds to send queued page views and 1 second of grace inside
govue's `analytics` close. `terminationGracePeriodSeconds` defaults to 30 to cover it and applies
to both parts. Lower it only together with the application's own timeouts.

## Health, readiness and metrics

`/healthz`, `/readyz` and `/metrics` are served on a second, administrative listener of each
part (`<part>.service.adminPort`, matching `config.adminAddr`, default `8081`), never on the
public port. The probes in `templates/deployment-frontend.yaml` and
`templates/deployment-api.yaml` point at the `admin` container port. `templates/ingress.yaml`
and `templates/httproute.yaml` only ever route to the two public ports. A `ServiceMonitor` or
`PodMonitor` (not part of this chart) can scrape either admin port directly, in-cluster.

## External routing

This chart reaches external traffic to its own `Service` objects two ways, chosen by
`ingress.enabled` and `httpRoute.enabled`. Both default to `false`: a default install creates
neither, reachable only from inside the cluster, until one is deliberately turned on. They are
mutually exclusive: turning both on fails the install or upgrade with a readable message
naming which one to turn off, enforced once in `templates/deployment-frontend.yaml`, a template
that always renders regardless of which routing flag is set.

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

Each part has its own `NetworkPolicy`, `frontend.networkPolicy` and `api.networkPolicy`. Both
default to `enabled: false`, because a policy cannot render without the namespace of your
ingress controller or `Gateway`, and no default fits every cluster. Enabled, a policy denies all
other ingress and egress for its pods. A policy selects only its own part's pods.

| Direction | Rule |
| --- | --- |
| Ingress | `<part>.service.port` from `<part>.networkPolicy.ingressController`. `namespaceSelector` is required and the render fails without it. |
| Ingress, optional | `<part>.service.adminPort` from `<part>.networkPolicy.metrics`, only when one of its selectors is set |
| Egress, API, only while `config.cvd.url` is set | DNS, UDP and TCP 53 to `api.networkPolicy.dns`, kube-dns by default, and `api.networkPolicy.cvd.port` to `api.networkPolicy.cvd` |
| Egress, API, otherwise | none |
| Egress, frontend, only while `config.umami.url` is set | DNS as above, and `frontend.networkPolicy.umami.port` to `frontend.networkPolicy.umami` |
| Egress, frontend, otherwise | none |

The frontend has no egress unless `config.umami.url` is set. Page views are counted on the
server, so the frontend then needs DNS and Umami. While the URL is set,
`frontend.networkPolicy.umami` needs a `cidr` (a Umami outside the cluster), a
`namespaceSelector` or a `podSelector` (one inside it), or the render fails. Without the rule
the page views would be dropped. `frontend.networkPolicy.umami.port` is a pod port, not a
Service port, `443` by default. For a `cidr` it is the port `config.umami.url` names. For the
selectors it is the Umami pod's container port, the Service's `targetPort`. A
`namespaceSelector` and a `podSelector` together form one peer that a pod must match both
ways. Two peers come only from a `cidr` plus a selector.

The API has no egress unless `config.cvd.url` is set. The policy then denies all egress, DNS
included, and the API reaches nothing. While the URL is set the API needs DNS and cvd, and the
chart cannot derive cvd's address from `config.cvd.url`. While the policy is enabled,
`api.networkPolicy.cvd` then needs a `cidr` (the address the URL resolves to, or the load
balancer or gateway in front of it, which may be a private address), a `namespaceSelector` or
a `podSelector` (a cvd inside the cluster), or the render fails. Without the rule every CV
request answers 503. `api.networkPolicy.cvd.port` is a pod port, not a Service port, `443`
by default. For a `cidr` it is the port `config.cvd.url` names. For the selectors it is the
cvd pod's container port, the Service's `targetPort`, which differs from the port in the URL
when the Service maps one to the other. A `namespaceSelector` and a `podSelector` together
form one peer that a pod must match both ways. Two peers come only from a `cidr` plus a
selector. A cidr that names a CDN or a shared load balancer is wider than cvd itself, so name
the narrowest range that holds it.

No rule admits kubelet probe traffic: traffic from the node a pod runs on is always allowed.

Helm merges a map override into the default key by key. To replace the default DNS destination,
set the keys of the default you do not want to `null`, for example `podSelector.k8s-app: null`
next to the new key.

## Values

See `values.yaml` for the full, commented list. The `frontend` and `api` blocks have the same
shape. The ones most deployments touch:

| Key | Description | Default |
| --- | --- | --- |
| `frontend.image.repository` | The frontend's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` |
| `api.image.repository` | The API's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` |
| `<part>.image.tag` | The part's image tag | `.Chart.AppVersion` |
| `<part>.replicaCount` | The part's pod replicas | `1` |
| `<part>.service.port` | The part's public Service and container port, the only one `Ingress` and `HTTPRoute` route to | `8080` |
| `<part>.service.adminPort` | The part's admin listener: health, readiness and metrics, in-cluster only | `8081` |
| `<part>.resources` | The part's pod resource requests and limits | see `values.yaml` |
| `<part>.networkPolicy.enabled` | Create the part's `NetworkPolicy`; see "NetworkPolicy" above | `false` |
| `<part>.networkPolicy.ingressController` | Who may reach the http port. `namespaceSelector` is required when enabled | `{}` |
| `<part>.networkPolicy.metrics` | Who may reach the admin port. Both selectors empty renders no rule | `{}` |
| `<part>.networkPolicy.dns` | DNS egress destination | `kube-system`, `k8s-app: kube-dns` |
| `frontend.networkPolicy.umami` | Egress to Umami: `cidr`, `namespaceSelector`, `podSelector`, `port`. Required when enabled and `config.umami.url` is set | `port: 443` |
| `api.networkPolicy.cvd` | Egress to cvd: `cidr`, `namespaceSelector`, `podSelector`, `port`. Required when enabled and `config.cvd.url` is set, ignored otherwise | `port: 443` |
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
| `config.addr` | Address both parts' public HTTP servers listen on | `:8080` |
| `config.adminAddr` | Address of both parts' admin listeners (`ADMIN_ADDR`); must match each `adminPort` | `:8081` |
| `config.logLevel` | `debug`, `info`, `warn` or `error` | `info` |
| `config.trustedProxies` | Comma separated CIDRs of the reverse proxies whose `X-Forwarded-For` is believed (`TRUSTED_PROXIES`). Set it behind an ingress or Gateway, or page view counting sees no visitor | `""` |
| `config.cvd.url` | Base URL of cvd (`CVD_URL`), read by the API only, for example `https://cv.example.org`. Optional: empty renders no `CVD_URL` and no cvd egress rule, and the CV routes answer 503. Not a secret. No credentials, query or fragment | `""` |
| `config.umami.url` | Base URL of the Umami instance (`UMAMI_URL`), read by the frontend only. Not a secret. Counting is on only when this and `config.umami.websiteId` are both set | `""` |
| `config.umami.websiteId` | The website's UUID in Umami (`UMAMI_WEBSITE_ID`), read by the frontend only. Not a secret | `""` |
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
- `frontend.networkPolicy` and `api.networkPolicy` are new. The previous release had no
  `NetworkPolicy` and no `networkPolicy` value. Both default to off, so an upgrade adds none.
  Once enabled, the frontend's policy allows egress only while `config.umami.url` is set.
  Without it the policy denies all egress, DNS included. See "NetworkPolicy".
- `config.cvd.url` is new, optional and has no default. An upgrade that does not set it renders
  no `CVD_URL`, and the CV routes answer 503. With `api.networkPolicy.enabled` and the URL set,
  `api.networkPolicy.cvd` is required too.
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
`NetworkPolicy` objects when enabled, and the `Ingress` or `HTTPRoute`, whichever was enabled,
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
