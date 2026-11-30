# 0002. Render the NetworkPolicy through the shared library chart

Status: proposed

## Context

- ADR 0001 gave the chart one NetworkPolicy per workload, off by default, with its own values.
- Every chart of the organisation needs a policy that is on by default and reads the same way.
- The charts differed in value shape, in the DNS rule and in how an empty destination list reads.
- The chart cannot derive cvd's address from `config.cvd.url`, so a destination stays a value.
- No release carried the old keys `frontend.networkPolicy` and `api.networkPolicy`.

## Decision

The chart depends on the library chart `ostendorf-netpol` and renders both policies through its helpers.

- One top level `networkPolicy` block serves both workloads and follows the library's contract.
- The policy is on by default. `networkPolicy.enabled: false` turns it off.
- Each target has one `to` list: `dns.to`, `umami.to` (frontend) and `cvd.to` (API).
- Umami and cvd render only while their URL is set. An empty `to` opens only that port.
- The old per workload keys are ignored. The chart README lists the migration.

## Consequences

Better:

- A fix to a policy helper reaches the chart with a version bump of the dependency.
- The default is a policy, not open egress and ingress.
- One install test per chart shows that the pods run under their policy.

Worse:

- The chart now has a dependency. A checkout builds it before lint, template and install.
- The release job and the CI jobs read the library package from ghcr and need it public.
- A default policy can break a pod that makes a call nobody listed as a target.
- A values file that still sets an old key loses its rule without an error.

## Alternatives

- Keep the per workload policy of ADR 0001: it stays off by default and drifts from the other charts.
- Copy the templates of another chart: a later fix reaches no copy.
- Vendor the library into the chart: the copy drifts and a fix needs a manual sync.

## Links

- Supersedes in part: ADR 0001, the NetworkPolicy bullet of the Decision.
- Concept: <https://github.com/ostendorf-cloud/charts/blob/main/docs/concepts/ostendorf-netpol.md>.
- Issue #83.
