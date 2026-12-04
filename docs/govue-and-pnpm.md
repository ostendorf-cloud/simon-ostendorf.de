# govue and pnpm pins

## govue's two halves move together

govue releases a Go module and a Vue package under one tag. `go.mod`'s
`require github.com/ostendorf-cloud/govue` and `web/package.json`'s `@ostendorf-cloud/govue`
pnpm git dependency must always name the same tag. A mismatch means the repository takes half
of a govue release and not the other half, silently.

- `task check:govue-version` runs `internal/depsync`, which enforces the match.
- It also checks that `web/pnpm-lock.yaml` still resolves govue's Vue package to its `/web`
  subdirectory, and guards against a real pnpm bug (pnpm/pnpm#12304).
- It checks the Dockerfile's pnpm pin against `mise.toml`.
- It checks the Renovate rules that group the pnpm pins and hold `typescript` below 7.

## Renovate

- Renovate proposes both govue halves as one pull request.
- `renovate.json` has a regex manager for the pnpm git dependency, which Renovate's npm
  manager skips.
- One rule groups both halves as `govue`.
- The same rule names the `cv` module. cv's `go.mod` requires govue, so `go mod tidy` raises
  govue in `go.mod` on every cv update. A cv pull request on its own would leave
  `web/package.json` on the old tag. `TestRenovateGroupsCvWithGovue` guards the group.
- The shared `govue-lockfile` preset updates `web/pnpm-lock.yaml`.
- The govue rule's `constraints.pnpm` must equal the pnpm pin in `mise.toml`. `internal/depsync`
  tests it.
- A second rule groups the three pnpm pins as `pnpm`, so they move in one pull request: the
  `mise.toml` pin, the Dockerfile's `ARG PNPM_VERSION` (a regex manager reads it) and the govue
  rule's `constraints.pnpm`.
- `TestDockerfilePnpmMatchesMise` fails when the Dockerfile and `mise.toml` differ.
