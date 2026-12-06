# charts

`charts/simon-ostendorf.de/` is the Helm chart of both images. The chart `name` and every
rendered object name use `simon-ostendorf-de`: a literal dot is invalid in a `Service`'s
`metadata.name`.

## Shape

- Two workloads under one tag: `frontend` and `api`. Each has its own `Deployment`, `Service`,
  `ServiceAccount` and `NetworkPolicy` (on by default), in `templates/<kind>-frontend.yaml` and
  `templates/<kind>-api.yaml`.
- The values nest per workload (`frontend.*`, `api.*`), with `ingress`, `httpRoute` and
  `config` shared at the top level. Both images default to the chart's `appVersion` as tag.
- One `Ingress` or `HTTPRoute` sends `/api` to the API and every other path to the frontend.
  The paths are fixed, not values driven. An admin port is never routed.
- Ingress and HTTPRoute are mutually exclusive. The `fail` guard sits in
  `deployment-frontend.yaml`, the one template that always renders.
- The chart never sets `FRONTEND_DEV_API_PROXY`. `tests/no_dev_proxy_test.yaml` holds that.
- The frontend holds no secret. The API reads three secret-shaped settings of the contact form
  (challenge key, SMTP user name and password) from files. `existingSecret.name` names a
  `Secret` that the chart never creates. Each key under `existingSecret.keys` is mounted as a
  file below `/run/secrets/contact` and read through a `_FILE` variable. No secret value goes
  into an env variable, a value or a rendered manifest.
- The API keeps rate limits, the mail ceiling and solved challenges in memory. So
  `api.replicaCount` above 1 fails the render in `deployment-api.yaml` and the Deployment uses
  `Recreate`. `tests/deployment_default_test.yaml` holds both.
- `tests/deployment_contact_test.yaml` holds the contact settings, the secret files and the
  SMTP egress rule.
- `config.cvd.url` (`CVD_URL`, API only) is optional and has no default: cvd may sit on a
  private address. Empty or unset renders no `CVD_URL` and no cvd egress rule, the API starts
  and its CV routes answer 503. `tests/deployment_default_test.yaml` holds the unset case.

## NetworkPolicy

- The `ostendorf-netpol` library chart renders both policies, see `templates/networkpolicy-*.yaml`
  and the `simon-ostendorf-de.networkPolicy.*` helpers. The dependency is an OCI reference in
  `Chart.yaml`. Never commit a `file://` path or a `Chart.lock` made from one. `charts/*/charts/`
  is gitignored. `task helm:deps` builds the dependency before lint, kubeconform and the unit tests.
- One top level `networkPolicy` block serves both workloads and follows the contract of the
  library: `enabled` defaults to `true`, `dns.to` is a raw peer list that may not be empty,
  `<target>.to` is a raw peer list where empty opens the port only, `extraIngress` and
  `extraEgress` are raw rule lists appended as they are. The values and the schema are copies of
  the library's fragments. `networkPolicy` sets `additionalProperties: false`.
- The targets are DNS, Umami (frontend), cvd and the mail server (API). Umami and cvd render
  only while their URL is set, with the port of the URL, or `networkPolicy.<target>.port`. The
  mail server renders only while `config.smtpHost` is set, on `networkPolicy.smtp.port` or
  `config.smtpPort`. A target with an empty `to` opens that port to any destination. Nothing
  else is allowed.
- Ingress is the http port from `networkPolicy.ingressController.from`, where empty admits any
  source, and the admin port from `networkPolicy.scraper.from` through the library's
  `scraperRule`. The admin rule is always on while the policy is on. The default peer is the
  namespace `monitoring`, an empty list fails the render. The old key `networkPolicy.metrics`
  is rejected by the schema.
- `templates/servicemonitor.yaml` is the reference ServiceMonitor of the library's metrics
  contract, with the helpers of this chart. It renders two objects, the API's and the
  frontend's, because their selector labels differ. Nothing renders while
  `metrics.serviceMonitor.enabled` is false, the default. The endpoint is the Service port
  `admin`, path `/metrics`. `tests/servicemonitor_test.yaml` and `tests/service_test.yaml`
  hold it. The CRD is never part of the chart.
- A route with the policy on needs `networkPolicy.ingressController.from`, or the render fails.
  The guard sits in `deployment-frontend.yaml` and counts a missing `enabled` key as on. It
  applies only while `networkPolicy.enabled` is true. With the policy off it does not apply,
  and the trusted proxy list is required either way.
- `config.trustedProxies` is required while a route is on, and lists the controller or
  Gateway pods, not the whole pod range. A value of only commas and whitespace counts as
  empty. The helper `simon-ostendorf-de.trustedProxies` is the one test of that, shared by the
  route guard and the `TRUSTED_PROXIES` variable of both workloads, so a value the guard
  refuses never renders. `values.schema.json` refuses a prefix length 0
  (`not.pattern` `/0+([^0-9]|$)`). Any non digit ends the prefix, since govue trims whitespace
  of every kind around an entry. The cases are in `tests/trusted_proxies_schema_test.yaml`,
  `tests/route_guards_test.yaml` and `tests/deployment_umami_test.yaml`, with `10.42.1.10/32`
  as the single pod example. No case accepts a prefix length 0. `ci/route.yaml` holds the
  values a route needs for the lint and kubeconform combinations.
- The `operator` block feeds `OPERATOR_*` into the frontend only. The five required values
  (`name`, `street`, `postalCode`, `city`, `email`) have no default and the guard in
  `deployment-frontend.yaml` fails the render naming each empty one. An empty optional value
  sets no variable. The schema takes strings of at most 300 characters, no control character,
  no outer space. Every suite takes `tests/fixtures/operator.yaml` as `values`, and so do the
  lint and kubeconform targets. `tests/operator_test.yaml` holds the cases.
- `config.contactTo` is required too and has no default. `templates/deployment-api.yaml` fails
  the render naming it when empty, and the schema marks it required without `minLength`, so
  the guard's message is the one shown. `tests/fixtures/operator.yaml` carries an
  `example.test` value for it, and `tests/contact_to_test.yaml` holds the cases.
- A new outbound call of a pod is a new target: a `networkPolicy.<target>` value, its schema
  entry with `$ref` to `#/definitions/target`, a rule in the template and a test case.
- A values override of a default list is asserted to replace it, not to merge into it.

## Checks

- `task lint:helm` lints each documented combination, with and without `config.cvd.url`, with
  the policy off, with `ci/egress.yaml` and with the ServiceMonitor on.
- `task test:chart-install` installs the chart in a kind cluster with `helm install --wait` and
  checks both pods run under their policy. CI runs it as the `chart-install` job.
- `task test:helm` runs helm-unittest. `helm lint` cannot see a render-time `fail`, so every
  guard has a `failedTemplate` case.
- `task validate:kubeconform` validates the rendered output. It reads the CRDs catalog over
  the network for `HTTPRoute` and `ServiceMonitor`.
- A change to `values.yaml` changes `values.schema.json` and the values table in the chart
  `README.md` with it. The schema root sets `additionalProperties: false`: a new top level
  key needs its schema entry, and `tests/values_schema_test.yaml` holds the rejection cases.
