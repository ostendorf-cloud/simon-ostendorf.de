# simon-ostendorf-de

Installs [simon-ostendorf.de](https://github.com/ostendorf-cloud/simon-ostendorf.de) on a
Kubernetes cluster.

## Parts

The site is two workloads, released under one tag and deployed together from one release:

| Part | Image | Serves | Values |
| --- | --- | --- | --- |
| frontend | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` | the pages, `/` | `frontend.*` |
| API | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` | the data, `/api` | top level `replicaCount`, `image`, `service`, `resources` and the rest |

Each part has its own `Deployment`, `Service` and `ServiceAccount`, named
`<release>-simon-ostendorf-de-frontend` and `<release>-simon-ostendorf-de-api`, and its own
selector labels. The `config` and `umami` blocks are shared: both parts read the same listen
addresses, log level and trusted proxies from `config`, and only the frontend reads `umami`.
The API serves no endpoint yet. It is deployed so the routing and the image exist before the
first one lands.

## Prerequisites

- Kubernetes 1.27 or newer.
- Only if `httpRoute.enabled` is set: the Gateway API CRDs and a running `Gateway` with a
  listener that allows this release's namespace. See "External routing" below; this chart
  ships neither.
- Only if `frontend.networkPolicy.enabled` is set: a CNI that enforces `NetworkPolicy`. See
  "NetworkPolicy" below.

There is no secret-shaped configuration yet, and so no `Secret` prerequisite: see
"Configuration" below.

## Installing

```sh
helm install simon-ostendorf-de charts/simon-ostendorf.de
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

## Configuration

Every setting is plain, non-secret configuration, read from `config.*` and `umami.*`; see
`values.yaml` for the full, commented list and the root `README.md`'s own Configuration table
for what each environment variable does. This chart never offers a values-driven way to create
a `Secret`: there is nothing secret-shaped to put in one yet.

The chart never sets `FRONTEND_DEV_API_PROXY`. It points the frontend at a development API and
belongs on a developer's machine only.

## Replicas

`replicaCount` (the API) and `frontend.replicaCount` both default to `1` and have no upper
bound: neither part keeps server-side session state, so more than one replica, or two pods
briefly coexisting during an ordinary rolling update, is harmless. Both Deployments roll out
with the default `RollingUpdate` strategy. The API's default is the frontend's, until the API
has an endpoint that says otherwise.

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
part (`service.adminPort` and `frontend.service.adminPort`, matching `config.adminAddr`, default
`8081`), never on the public port: both Deployments' `startupProbe`, `livenessProbe` and
`readinessProbe` point at the `admin` container port, and `templates/ingress.yaml` and
`templates/httproute.yaml` only ever route to the two public ports. A `ServiceMonitor` or
`PodMonitor` (not part of this chart) can scrape either admin port directly, in-cluster.

## External routing

This chart reaches external traffic to its own `Service` objects two ways, chosen by
`ingress.enabled` and `httpRoute.enabled`. Both default to `false`: a default install creates
neither, reachable only from inside the cluster, until one is deliberately turned on. They are
mutually exclusive: turning both on fails the install or upgrade with a readable message
naming which one to turn off, enforced once in `templates/deployment.yaml`, a template that
always renders regardless of which routing flag is set.

The routing is fixed, the same for both and for every host:

| Path | Backend | Port |
| --- | --- | --- |
| `/api` (prefix) | the API's `Service` | `service.port` |
| `/` (prefix) | the frontend's `Service` | `frontend.service.port` |

The longest prefix wins, so `/api` reaches the API whatever the rule order. An admin port is
never routed. There is no values-driven way to add a backend or a per-path rule.

### Ingress

Set `ingress.enabled: true`. `ingress.hosts` lists host names only, each as `{host: ...}`, and
`ingress.tls` carries the certificate configuration directly on the `Ingress` object: this chart
owns that configuration. `ingress.hosts` defaults to both `simon-ostendorf.de`, the canonical
apex, and `www.simon-ostendorf.de`, which redirects to it in production; both rules route to the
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
decides whether it actually accepts this `HTTPRoute`; a `httpRoute.enabled: true` release that
the `Gateway` does not allow installs without error but never actually receives traffic.

Unlike `Ingress`, an `HTTPRoute` carries no `tls` field of its own. TLS terminates on the
`Gateway`'s listener instead, which the cluster operator, not this chart, owns and configures;
`httpRoute.hostnames` only has to match a hostname the listener itself already serves for
traffic to reach this `HTTPRoute` at all.

## NetworkPolicy

The frontend has a `NetworkPolicy` (`templates/networkpolicy-frontend.yaml`), guarded by
`frontend.networkPolicy.enabled`, default `false`. It cannot render without
`frontend.networkPolicy.ingressController.namespaceSelector`, the namespace of your ingress
controller or Gateway, which no default could name for every cluster. A cluster whose CNI does
not enforce `NetworkPolicy` ignores the object, with no error or warning. The API has none yet.

The policy selects only the frontend's pods and governs both directions:

| Direction | Rule |
| --- | --- |
| Ingress | `frontend.service.port` from the ingress controller, by `frontend.networkPolicy.ingressController` |
| Ingress, optional | `frontend.service.adminPort` from `frontend.networkPolicy.metrics`, only when one of its selectors is set |
| Egress | DNS, UDP and TCP 53 to `frontend.networkPolicy.dns`, kube-dns by default |
| Egress, only while `umami.url` is set | `frontend.networkPolicy.umami.port` to `frontend.networkPolicy.umami` |

No rule admits kubelet probe traffic: traffic from the node a pod runs on is always allowed.

While `umami.url` is set, `frontend.networkPolicy.umami` needs a `cidr` (a Umami outside the
cluster), a `namespaceSelector` or a `podSelector` (one inside it), or the render fails: the
frontend's page views would be dropped without the rule. `umami.port` is the port `umami.url`
names, `443` by default.

Helm merges a map override into the default key by key. To replace the default DNS destination,
set the keys of the default you do not want to `null`, for example `podSelector.k8s-app: null`
next to the new key.

## Values

See `values.yaml` for the full, commented list. The ones most deployments touch:

| Key | Description | Default |
| --- | --- | --- |
| `image.repository` | The API's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-api` |
| `image.tag` | The API's image tag | `.Chart.AppVersion` |
| `replicaCount` | The API's pod replicas | `1` |
| `service.port` | The API's public Service and container port, the one `/api` routes to | `8080` |
| `service.adminPort` | The API's admin listener: health, readiness and metrics, in-cluster only | `8081` |
| `resources` | The API's pod resource requests/limits | see `values.yaml` |
| `frontend.image.repository` | The frontend's container image | `ghcr.io/ostendorf-cloud/simon-ostendorf-de-frontend` |
| `frontend.image.tag` | The frontend's image tag | `.Chart.AppVersion` |
| `frontend.replicaCount` | The frontend's pod replicas | `1` |
| `frontend.service.port` | The frontend's public Service and container port, the one `/` routes to | `8080` |
| `frontend.service.adminPort` | The frontend's admin listener | `8081` |
| `frontend.resources` | The frontend's pod resource requests/limits | see `values.yaml` |
| `frontend.networkPolicy.enabled` | Create the frontend's `NetworkPolicy`; see "NetworkPolicy" above | `false` |
| `frontend.networkPolicy.ingressController` | Who may reach the http port. `namespaceSelector` is required when enabled | `{}` |
| `frontend.networkPolicy.metrics` | Who may reach the admin port. Both selectors empty renders no rule | `{}` |
| `frontend.networkPolicy.dns` | DNS egress destination | `kube-system`, `k8s-app: kube-dns` |
| `frontend.networkPolicy.umami` | Egress to Umami: `cidr`, `namespaceSelector`, `podSelector`, `port` | `port: 443` |
| `ingress.enabled` | Create an `Ingress`. Mutually exclusive with `httpRoute.enabled`; see "External routing" above. | `false` |
| `ingress.hosts` | Host names for the `Ingress`, each `{host: ...}` | the apex and its `www` alias |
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
| `terminationGracePeriodSeconds` | Time each pod has to shut down, see "Trusted proxies and shutdown" | `30` |
| `config.logLevel` | `debug`, `info`, `warn` or `error` | `info` |
| `config.trustedProxies` | Comma separated CIDRs of the reverse proxies whose `X-Forwarded-For` is believed (`TRUSTED_PROXIES`). Set it behind an ingress or Gateway, or page view counting sees no visitor | `""` |
| `umami.url` | Base URL of the Umami instance (`UMAMI_URL`), read by the frontend only. Not a secret. Counting is on only when this and `umami.websiteId` are both set | `""` |
| `umami.websiteId` | The website's UUID in Umami (`UMAMI_WEBSITE_ID`), read by the frontend only. Not a secret | `""` |

## Upgrading

This release splits the single workload into the two parts above. It is a breaking change for an
existing release:

- The one `Deployment`, `Service` and `ServiceAccount` named `<release>-simon-ostendorf-de`
  become `<release>-simon-ostendorf-de-api` and `<release>-simon-ostendorf-de-frontend`. The
  old objects are removed on upgrade and the new ones created.
- The pod selector labels change from `app.kubernetes.io/name: simon-ostendorf-de` to
  `simon-ostendorf-de-api` and `simon-ostendorf-de-frontend`. Anything outside the chart that
  selects the old labels, such as a `ServiceMonitor` or a `NetworkPolicy`, needs the new ones.
- The top level `image.repository` now names the API image. The site's own image is
  `frontend.image.repository`. Set both when your values pin the old repository.
- `ingress.hosts[].paths` is gone and the values schema rejects it: the paths are fixed, see
  "External routing". Reduce each host to `{host: ...}`.
- `Ingress` and `HTTPRoute` names are unchanged, `<release>-simon-ostendorf-de`, but both now
  carry the two rules above.

## Uninstalling

```sh
helm uninstall simon-ostendorf-de
```

Removes both `Deployment` objects, both `Service` objects, both `ServiceAccount` objects, the
frontend's `NetworkPolicy` when enabled, and the `Ingress` or `HTTPRoute`, whichever was
enabled, all created by this same chart. Nothing stays behind.

## Verification

This chart is verified with:

- `helm lint`, over the default values and the documented ingress-enabled and httpRoute-enabled
  combinations. `helm lint` never propagates a template's `fail` call; it logs it at INFO and
  still exits zero, so it covers a values mistake schema validation would catch, not this
  chart's own render-time guards.
- `helm template`, for the same combinations as `helm lint` above, plus the frontend
  `NetworkPolicy` enabled with and without Umami, and for each render-time guard, asserted to
  fail with that guard's own message rather than merely to render: the mutual exclusion in
  `templates/deployment.yaml`, the `parentRefs` checks in `templates/httproute.yaml` and the
  selector checks in `templates/networkpolicy-frontend.yaml`.
- `kubeconform -strict`, against the rendered manifests of the must-succeed combinations. The
  `HTTPRoute` needs a second `-schema-location` for the Gateway API kinds, since the default
  schema set has none.
- [`helm-unittest`](https://github.com/helm-unittest/helm-unittest), run with
  `helm unittest charts/simon-ostendorf.de`; see `mise.toml` for how the plugin is pinned. Its
  `failedTemplate` suites cover the same render-time guards as the must-fail set above,
  independently: both have to agree before a guard counts as checked.
