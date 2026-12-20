# simon-ostendorf.de

A static Nuxt 4 site (`apps/site`) served by static-server, with the central imprint and privacy policy of the owner. Read `README.md` and `CONTRIBUTING.md` first.

- Rules come from the skills of the plugin `ostendorf-cloud-skills` (`.claude/settings.json`): `website`, `i18n`, `seo`, `theming`, `ui-components`, `checks`, `commit` and the others.
- All visible text is a message key in `apps/site/i18n/locales/`. The legal text in `app/components/privacy/` is the exception: it is German and English in one component, and the German text is binding.
- A changed legal sentence carries a `legal-change` marker in both languages. Never change legal text without that marker.
- The operator values (name, address, email) never appear in the repository.
- Scripts are Python in `scripts/`, with tests in `tests/`. Every check is a task `check:<name>`.
- Commits are signed and signed off, with a Conventional Commit subject and no AI attribution.
