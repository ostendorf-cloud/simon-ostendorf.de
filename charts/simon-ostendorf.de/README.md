# simon-ostendorf.de chart

The site simon-ostendorf.de with the central imprint and privacy policy, served by static-server.

The chart deploys one image that starts from the static-server base image, so it runs read-only as user 65532 and needs no volume. The operator of the site, the person the imprint names, is set with the `operator` block. The five required values stop the install when they are empty. An empty optional value removes its line from the pages. Neither routing resource is created by default: turn on `ingressEnabled` or `httpRouteEnabled` and set `ingressHost`.

```sh
helm install simon-ostendorf oci://ghcr.io/ostendorf-cloud/charts/simon-ostendorf.de \
  --version <version> --values values.yaml
```

## Values

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| affinity | object | `{}` | Affinity. |
| api | object | `{"affinity":{},"cvdRefreshInterval":"10m","cvdTokenSecretKey":"token","cvdTokenSecretName":"","cvdUrl":"","enabled":false,"extraEnv":[],"hardeningEnabled":true,"host":"","imageDigest":"","imagePullPolicy":"IfNotPresent","imageRepository":"ghcr.io/ostendorf-cloud/simon-ostendorf-api","imageTag":"","ingressTlsSecret":"","logLevel":"info","metricsEnabled":false,"networkPolicyCvdTo":[],"nodeSelector":{},"podAnnotations":{},"podLabels":{},"podSecurityContext":{},"replicaCount":1,"resources":{},"securityContext":{},"tolerations":[]}` | Optional CV service. |
| api.affinity | object | `{}` | Affinity. |
| api.cvdRefreshInterval | string | `"10m"` | Time between refreshes, from 1m to 24h. |
| api.cvdTokenSecretKey | string | `"token"` | Key in the reader Secret. |
| api.cvdTokenSecretName | string | `""` | Secret holding the reader credential. |
| api.cvdUrl | string | `""` | HTTPS origin of cvd. |
| api.enabled | bool | `false` | Enable the CV service and the PDF download. |
| api.extraEnv | list | `[]` | Extra container variables. The API prefix, STATIC_SERVER_ and GODEBUG are reserved. |
| api.hardeningEnabled | bool | `true` | Container hardening: user 65532 that is not root, read-only root file system, no capabilities, no privilege escalation and seccomp `RuntimeDefault`. Turn it off only when your platform needs other settings, for example a user that it assigns. With it off the chart sets no security context of its own and `podSecurityContext` and `securityContext` apply. With it on they must be empty, and the schema rejects any other value. |
| api.host | string | `""` | Host of the API, for example `api.simon-ostendorf.de`. The API then has an Ingress or HTTPRoute of its own and answers at `/v1`, and only the page may call it from a browser. Set `publicUrl` or `ingressHost` too. Without `ingressTlsSecret`, set `publicUrl` with `https://` when a proxy or Gateway ends TLS, because the page calls the API with the scheme of its own address. Empty keeps the API below `/api` on `ingressHost`. |
| api.imageDigest | string | `""` | Image digest, for example `sha256:...`. It wins over the tag. |
| api.imagePullPolicy | string | `"IfNotPresent"` | Image pull policy. |
| api.imageRepository | string | `"ghcr.io/ostendorf-cloud/simon-ostendorf-api"` | Image repository. |
| api.imageTag | string | `""` | Image tag. Empty means the `appVersion` of the chart. |
| api.ingressTlsSecret | string | `""` | Name of the TLS Secret of the Ingress for `api.host`. Empty means `ingressTlsSecret`, whose certificate must then name this host too. |
| api.logLevel | string | `"info"` | Log level: `debug`, `info`, `warn` or `error`. |
| api.metricsEnabled | bool | `false` | Turn on the Prometheus endpoint of the server, with a Service of its own. The server binds the port to all addresses of the pod, because the Service reaches it through the pod address. It has no sign-in: with `networkPolicyEnabled` only the sources in `networkPolicyMetricsFrom` may reach it, and without a network policy keep the Service off the public network. |
| api.networkPolicyCvdTo | list | `[]` | Destination peers for cvd. Empty allows all on its port. |
| api.nodeSelector | object | `{}` | Node selector. |
| api.podAnnotations | object | `{}` | Annotations of the pod. |
| api.podLabels | object | `{}` | Labels of the pod. |
| api.podSecurityContext | object | `{}` | Security context of the pod. It applies only when `hardeningEnabled` is `false`. |
| api.replicaCount | int | `1` | Number of pods. |
| api.resources | object | `{}` | Resources of the container. Empty means none are set. For example `{requests: {cpu: 10m, memory: 16Mi}, limits: {memory: 64Mi}}`. |
| api.securityContext | object | `{}` | Security context of the container. It applies only when `hardeningEnabled` is `false`. |
| api.tolerations | list | `[]` | Tolerations. |
| behindTlsProxy | bool | `false` | A proxy ends TLS in front of the server. The server then sends `Strict-Transport-Security`. |
| extraEnv | list | `[]` | Extra environment variables of the container, as a list of Kubernetes `env` entries. A name that the chart sets itself, `STATIC_SERVER_VAR_OPERATOR_*`, any other `STATIC_SERVER_` name except `STATIC_SERVER_VAR_*`, and `GODEBUG` fail the install. Use the values of the chart for these settings. |
| fullnameOverride | string | `""` | Override of the base name of the resources. |
| hardeningEnabled | bool | `true` | Container hardening: user 65532 that is not root, read-only root file system, no capabilities, no privilege escalation and seccomp `RuntimeDefault`. Turn it off only when your platform needs other settings, for example a user that it assigns. With it off the chart sets no security context of its own and `podSecurityContext` and `securityContext` apply. With it on they must be empty, and the schema rejects any other value. |
| httpRouteEnabled | bool | `false` | Create an HTTPRoute of the Gateway API when `ingressHost` is set. |
| httpRouteParentRefs | list | `[]` | Parent references of the HTTPRoute, also of the one for `api.host`, as a list of `{name, namespace, sectionName}`. |
| imageDigest | string | `""` | Image digest, for example `sha256:...`. It wins over the tag. |
| imagePullPolicy | string | `"IfNotPresent"` | Image pull policy. |
| imagePullSecrets | list | `[]` | Secrets for pulling the image, as a list of `{name: secret}`. |
| imageRepository | string | `"ghcr.io/ostendorf-cloud/simon-ostendorf-site"` | Image repository. |
| imageTag | string | `""` | Image tag. Empty means the `appVersion` of the chart. |
| imprintUrl | string | `"https://simon-ostendorf.de/imprint"` | Address of the imprint. On this site the pages of the site itself, for example `https://simon-ostendorf.de/imprint`. The footer links it. Empty removes the link. |
| ingressAnnotations | object | `{}` | Annotations of the Ingress, also of the one for `api.host`. |
| ingressClassName | string | `""` | Ingress class name. Empty means the default class of the cluster. |
| ingressEnabled | bool | `false` | Create an Ingress when `ingressHost` is set. |
| ingressHost | string | `""` | Host of the Ingress and the HTTPRoute. Empty means the site has no route. |
| ingressTlsSecret | string | `""` | Name of the TLS Secret of the Ingress. A Secret of the type `kubernetes.io/tls`. |
| logLevel | string | `"info"` | Log level: `debug`, `info`, `warn` or `error`. |
| metricsEnabled | bool | `false` | Turn on the Prometheus endpoint of the server, with a Service of its own. The server binds the port to all addresses of the pod, because the Service reaches it through the pod address. It has no sign-in: with `networkPolicyEnabled` only the sources in `networkPolicyMetricsFrom` may reach it, and without a network policy keep the Service off the public network. |
| nameOverride | string | `""` | Override of the chart name. Empty means `simon-ostendorf`. |
| networkPolicyEnabled | bool | `false` | Create a NetworkPolicy. |
| networkPolicyIngressFrom | list | `[]` | `from` entries for the site port. Empty allows every source. |
| networkPolicyMetricsFrom | list | `[]` | `from` entries for the metrics port. Empty creates no rule for the port, so no source may reach it. |
| nodeSelector | object | `{}` | Node selector. |
| operator.city | string | `""` | City. Required. |
| operator.contentResponsible | string | `""` | Person responsible for the content in the sense of Section 18(2) MStV, when it is not the operator. Optional: an empty value removes the line. |
| operator.country | string | `""` | Country. Optional: an empty value removes the line. |
| operator.dataProtection | string | `""` | Contact for questions about data protection, shown in the privacy policy. Optional: an empty value removes the line. |
| operator.email | string | `""` | Email address. Required. The imprint links it, and so does the home page. |
| operator.name | string | `""` | Name of the operator. Required. |
| operator.phone | string | `""` | Phone number. Optional: an empty value removes the line. |
| operator.postalCode | string | `""` | Postal code. Required. |
| operator.register | string | `""` | Register entry. Optional: an empty value removes the section. |
| operator.representative | string | `""` | Representative. Optional: an empty value removes the line. |
| operator.street | string | `""` | Street and number. Required. |
| operator.vatId | string | `""` | VAT identification number. Optional: an empty value removes the section. |
| podAnnotations | object | `{}` | Annotations of the pod. |
| podLabels | object | `{}` | Labels of the pod. |
| podSecurityContext | object | `{}` | Security context of the pod. It applies only when `hardeningEnabled` is `false`. |
| privacyCloudflare | bool | `false` | Enable when Cloudflare proxies requests and connects to the server over TLS. Leave off for DNS alone. |
| privacyHetznerHosting | bool | `false` | Enable for a rented server in the European Union. Choose only one hosting setting. |
| privacyHetznerMail | bool | `false` | Enable when you run your mail server on a server rented from Hetzner. |
| privacySelfHosting | bool | `false` | Enable for your own hardware in Germany. Choose only one hosting setting. |
| privacyUrl | string | `"https://simon-ostendorf.de/privacy"` | Address of the privacy policy, for example `https://simon-ostendorf.de/privacy`. Empty removes the link. |
| publicUrl | string | `""` | Public address of the site, without a trailing slash, for example `https://simon-ostendorf.de`. Canonical links, the sitemap and `robots.txt` carry it. Empty builds it from `ingressHost` and `ingressTlsSecret`, and without a host the image keeps its default. |
| replicaCount | int | `1` | Number of pods. |
| repositoryUrl | string | `"https://github.com/ostendorf-cloud/simon-ostendorf.de"` | Address of the source repository. Empty removes the link. |
| resources | object | `{}` | Resources of the container. Empty means none are set. For example `{requests: {cpu: 10m, memory: 16Mi}, limits: {memory: 64Mi}}`. |
| securityContext | object | `{}` | Security context of the container. It applies only when `hardeningEnabled` is `false`. |
| serviceType | string | `"ClusterIP"` | Type of the Service. |
| showSkillLevels | bool | `false` | Shows the level of each skill on the CV page. Off by default. The levels of languages always show. |
| testImage.digest | string | `"sha256:7e4453d5b75226300a567e6b7b865d8c0da503d1550bbf5cd57849d69c8d9d4c"` | Digest of the test image. The default pins the tag. Renovate keeps all three values current. |
| testImage.repository | string | `"curlimages/curl"` | Repository of the image of `helm test`, a small image with `curl`. The test pod requests the Service with it. |
| testImage.tag | string | `"8.24.0"` | Tag of the test image. |
| tlsSecretName | string | `""` | Name of a TLS Secret that the pod mounts, so the server itself speaks TLS 1.3. Empty means plain HTTP, for a proxy in front. |
| tlsServerName | string | `""` | Name in the certificate of `tlsSecretName`, for `helm test`. The test pod requests the Service by its own name and checks the certificate against this name. Empty means `ingressHost`, and without a host the name of the Service. |
| tolerations | list | `[]` | Tolerations. |
