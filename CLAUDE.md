# simon-ostendorf.de

A Nuxt 4 site (`apps/site`) served by static-server, with the central imprint and privacy policy of the owner. An optional Go service (`cmd/api`) gives it the current CV and the PDF. Read `README.md` and `CONTRIBUTING.md` first.

- Rules come from the skills of the plugin `ostendorf-cloud-skills` (`.claude/settings.json`): `website`, `i18n`, `seo`, `theming`, `ui-components`, `checks`, `commit` and the others.
- All visible text is a message key in `apps/site/i18n/locales/`. The exceptions are the legal text in `app/components/privacy/` (German and English in one component, the German text is binding), the shared legal text in `@ostendorf-cloud/ui` and `apps/site/shared/site-text.ts`.
- The code is Apache-2.0, the content is all rights reserved. A new content file goes into `NOTICE`, and into `EXEMPT_PATHS` of `scripts/license_files.py` when the license check covers its type.
- A changed legal sentence carries a `legal-change` marker in both languages. Never change legal text without that marker.
- The operator values (name, address, email) never appear in the repository.
- Go commands live in `cmd/`, their packages in `internal/` and the public schema in `api/`. Never edit or commit `apps/site/data/cv`.
- Scripts are Python in `scripts/`, with tests in `tests/`. Every check is a task `check:<name>`.
- Commits are signed and signed off, with a Conventional Commit subject and no AI attribution.
