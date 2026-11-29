# charts

`charts/simon-ostendorf.de/` is the Helm chart of both images. The chart `name` and every
rendered object name use `simon-ostendorf-de`: a literal dot is invalid in a `Service`'s
`metadata.name`.

## Shape

- Two workloads under one tag: `frontend` and `api`. Each has its own `Deployment`, `Service`,
  `ServiceAccount` and `NetworkPolicy`, in `templates/<kind>-frontend.yaml` and
  `templates/<kind>-api.yaml`.
- The values nest per workload (`frontend.*`, `api.*`), with `ingress`, `httpRoute` and
  `config` shared at the top level. Both images default to the chart's `appVersion` as tag.
- One `Ingress` or `HTTPRoute` sends `/api` to the API and every other path to the frontend.
  The paths are fixed, not values driven. An admin port is never routed.
- Ingress and HTTPRoute are mutually exclusive. The `fail` guard sits in
  `deployment-frontend.yaml`, the one template that always renders.
- The chart never sets `FRONTEND_DEV_API_PROXY`. `tests/no_dev_proxy_test.yaml` holds that.
- Neither image holds a secret, so no template references a `Secret`.
- `config.cvd.url` (`CVD_URL`, API only) is required and has no default, because the public cvd
  address is undecided. `deployment-api.yaml` fails the render without it. The binary itself
  starts without the URL, the chart does not. Every test suite that renders the API Deployment
  sets it.

## NetworkPolicy

- `enabled` defaults to false per workload: the ingress controller's `namespaceSelector` has
  no default that fits every cluster, and enabling without it fails the render.
- The API's egress is DNS and cvd. `api.networkPolicy.cvd` (a `cidr`, a `namespaceSelector` or a
  `podSelector`, plus `port`) has no default: the chart cannot derive cvd's address from
  `config.cvd.url`, so enabling the policy without it fails the render. The chart assumes cvd
  answers on a public HTTPS address, port 443.
- The frontend has no egress rule without `config.umami.url`, so its policy denies all egress.
  While the URL is set it gets DNS and Umami, and then needs a `cidr`, a `namespaceSelector`
  or a `podSelector`.
- A values override of a default map is asserted to replace it, not to merge into it.

## Checks

- `task lint:helm` lints each documented combination, every one with `config.cvd.url` set.
- `task test:helm` runs helm-unittest. `helm lint` cannot see a render-time `fail`, so every
  guard has a `failedTemplate` case.
- `task validate:kubeconform` validates the rendered output. It reads the CRDs catalog over
  the network for `HTTPRoute`.
- A change to `values.yaml` changes `values.schema.json` and the values table in the chart
  `README.md` with it. The schema root sets `additionalProperties: false`: a new top level
  key needs its schema entry, and `tests/values_schema_test.yaml` holds the rejection cases.
