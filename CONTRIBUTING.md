# Contributing

## Set up

Install [mise](https://mise.jdx.dev), then run `mise install` in the repository. It installs the pinned tools: Go, Node.js, pnpm, Task, Python, Helm and the others. A container engine (Docker or Podman) is needed for `task dev`, `task image`, `task up` and the checks that run the image.

```sh
task install:web   # install the web dependencies
task dev           # the site with reload on http://localhost:3300
task up            # the built image with test operator values on http://localhost:3300
task               # list every task
```

For `task dev`, Compose starts cvd and the API. Nuxt proxies `/api` to port 8080. For `task up`, Caddy serves both images on one origin. To try the API on an origin of its own, run `CV_API_URL=http://localhost:3301 PAGE_ORIGIN=http://localhost:3300 task up`. The local reader fixture is made up. Run `task reset` before switching modes. A plain site build enables the API unless `SIMON_OSTENDORF_CV_API` is set to an empty string.

## Checks

`task check` runs every check in parallel. Each check is its own task `check:<name>` and CI runs the same task in its own job. Run `task check` before every push. `task fmt` formats the code, and `task generate` renders the chart README, API models and CV data.

## Commits

- A Conventional Commit subject, for example `feat(site): add the privacy policy`.
- Every commit is signed (`git commit -S`) and signed off (`git commit -s`).
- The hook `hooks/git/commit-msg` checks the subject. Install it with `git config core.hooksPath hooks/git`.
- Release notes come from the commits. There is no hand-written changelog.

## Update the CV

Run `task generate:cv` to render the data pinned in `go.mod`. The build runs this step automatically. The site and the API use the same public fields from `api/openapi.yaml`. Never edit or commit `apps/site/data/cv`. Renovate updates the Go module and the Compose image together. Keep their versions in sync for manual updates too.

Run `task generate:api` after changing the schema. The checks are `check:api-generated`, `check:go-fmt`, `check:go-lint` and `check:go-test` (requires a C compiler for the race detector).

## The legal text

Change the imprint and the shared sections of the privacy policy in `@ostendorf-cloud/ui`. The sections specific to this site live in `apps/site/app/components/privacy/`. Each section has German and English text. The German text is binding.

- Change a sentence in both languages in the same commit.
- A sentence that differs from the text that the owner confirmed carries `<!-- legal-change: <id> -->` in both languages. The owner confirms each id. A test checks that every id is in both languages.
- A change of legal text does not merge before the owner has confirmed it.

## Add the privacy section of a new site

1. Write `apps/site/app/components/privacy/sites/<id>.vue` with the German text under `v-if="locale === 'de-DE'"` and the English text under `v-else`. Use an existing file as the model. The file is content, so it gets no SPDX line. Give the first and the last sentence block of each language `<!-- legal-change: site-<id> -->`.
2. Add `{ id: '<id>', name: '<name>' }` to `apps/site/shared/sites.ts`, in the order of the page.
3. Run `task check:site-test`. It fails when a site has no file, a file has no site, or the markers differ between the languages.

## Operator values

The values come from the deployment and never from the repository. The variables `operator_*` are in `build/site/static-server.yaml`. `compose.yaml` sets made-up values for local runs. A required value that is missing stops the start. A value is ASCII only (a rule of static-server), so the imprint writes `Muenster`.

## Release images

Pull requests build the site and API images for `linux/amd64` and `linux/arm64` on native GitHub runners. These jobs have a read-only token and publish nothing. In a release, each platform job pushes by digest with an SBOM and provenance. The shared workflow checks both platforms and their attestations before it sets the version tag and signs the image index. After GitHub makes a stable release public, the promotion jobs move each image's `latest` tag to the signed index.

If a release fails, select **Re-run failed jobs** on the original GitHub Actions run while its digest artifacts are available. After the artifacts expire, release a new patch version.

Use the OIDC issuer `https://token.actions.githubusercontent.com` to verify signatures. New image signatures use the identity in the first item. The chart and older images use the second.

- `https://github.com/ostendorf-cloud/workflows/.github/workflows/common-image.yaml@276a8791650b0023834d02d721ac3f2cc8f06e9b`. When verifying an image signed by the shared workflow, also require `--certificate-github-workflow-repository ostendorf-cloud/simon-ostendorf.de` and `--certificate-github-workflow-ref refs/heads/main`.
- `https://github.com/ostendorf-cloud/simon-ostendorf.de/.github/workflows/release.yaml@refs/heads/main`.
