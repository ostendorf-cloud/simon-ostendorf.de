# Contributing

## Set up

Install [mise](https://mise.jdx.dev), then run `mise install` in the repository. It installs the pinned tools: Node.js, pnpm, Task, Python, Helm and the others. A container engine (Docker or Podman) is needed for `task image`, `task up` and the checks that run the image.

```sh
task install:web   # install the web dependencies
task dev           # the site with reload on http://localhost:3300
task up            # the built image with test operator values on http://localhost:3300
task               # list every task
```

## Checks

`task check` runs every check in parallel. Each check is its own task `check:<name>` and CI runs the same task in its own job. Run `task check` before every push. `task fmt` formats the code, and `task generate` renders the chart README.

## Commits

- A Conventional Commit subject, for example `feat(site): add the privacy policy`.
- Every commit is signed (`git commit -S`) and signed off (`git commit -s`).
- The hook `hooks/git/commit-msg` checks the subject. Install it with `git config core.hooksPath hooks/git`.
- Release notes come from the commits. There is no hand-written changelog.

## Update the CV

The CV page shows `apps/site/data/cv/cv.de.json` and `cv.en.json`. They are a copy of the website data of `ostendorf-cloud/cv`, made by `scripts/cv_import.py`. The script keeps the sections the page shows and drops the contact data and the references. Do not edit the files by hand.

```sh
git clone https://github.com/ostendorf-cloud/cv.git && cd cv
mise install
task build:cv
bin/cv render json --dir data --out /tmp/cv-json
cd ../simon-ostendorf.de
task cv:import -- /tmp/cv-json
```

Name the commit of `cv` in the commit message. A change of the data is its own pull request.

## The legal text

The text of the imprint and the privacy policy is German and English, in `apps/site/app/components/privacy/` and `apps/site/shared/operator.ts`. The German text is binding.

- Change a sentence in both languages in the same commit.
- A sentence that differs from the text that the owner confirmed carries `<!-- legal-change: <id> -->` in both languages (in `operator.ts`: `// legal-change: <id>`). The owner confirms each id. A test checks that every id is in both languages.
- A change of legal text does not merge before the owner has confirmed it.

## Add the privacy section of a new site

1. Write `apps/site/app/components/privacy/sites/<id>.vue` with the German text under `v-if="locale === 'de-DE'"` and the English text under `v-else`. Use an existing file as the model. Give the first and the last sentence block of each language `<!-- legal-change: site-<id> -->`.
2. Add `{ id: '<id>', name: '<name>' }` to `apps/site/shared/sites.ts`, in the order of the page.
3. Run `task check:site-test`. It fails when a site has no file, a file has no site, or the markers differ between the languages.

## Change what the site processes

`privacy.yaml` describes the processing: the host, the log fields, forms, third parties and stored keys. Change it in the same pull request as the processing. `task check:privacy` fails when

- a key of the schema is missing,
- an origin in the content security policy of `build/site/static-server.yaml` has no entry in `third_parties` (its `origin` names it),
- a key that the site stores in the browser has no entry in `storage`, or an entry has no code behind it.

## Operator values

The values come from the deployment and never from the repository. The variables `operator_*` are in `build/site/static-server.yaml`. `compose.yaml` sets made-up values for local runs. A required value that is missing stops the start. A value is ASCII only (a rule of static-server), so the imprint writes `Muenster`.
