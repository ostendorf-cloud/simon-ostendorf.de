// SPDX-License-Identifier: LicenseRef-Proprietary

import { defaultLocale, locales, pageUrl, type Settings } from './settings'

// The pages at the stable addresses /, /cv, /imprint and /privacy. Every page of the site lives under a
// locale, so these only send a visitor on: a script reads the stored choice and the language of the
// browser, and a link for each language works without a script. They are written once at build time.
// The script is a file of its own (public/choose-language.js), so the pages have no inline code.

export type RootTarget = '' | 'cv' | 'imprint' | 'privacy'

const names: Record<(typeof locales)[number], string> = { 'de-DE': 'Deutsch', 'en-US': 'English' }

const titles: Record<RootTarget, string> = {
  '': 'Simon Ostendorf',
  cv: 'Lebenslauf / Curriculum vitae',
  imprint: 'Impressum / Imprint',
  privacy: 'Datenschutzerklärung / Privacy policy',
}

export function rootPage(settings: Settings, target: RootTarget): string {
  const path = target === '' ? '' : `/${target}`
  const alternates = [
    ...locales.map(
      (code) => `    <link rel="alternate" hreflang="${code}" href="${pageUrl(settings, code, path)}">`,
    ),
    `    <link rel="alternate" hreflang="x-default" href="${pageUrl(settings, defaultLocale, path)}">`,
  ].join('\n')
  const links = locales
    .map(
      (code) =>
        `        <li><a href="${settings.basePath}/${code}${path}" lang="${code}">${names[code]}</a></li>`,
    )
    .join('\n')
  return `<!doctype html>
<html lang="${defaultLocale}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${titles[target]}</title>
    <meta name="robots" content="noindex, follow">
    <link rel="icon" type="image/svg+xml" href="${settings.basePath}/favicon.svg">
    <link rel="stylesheet" href="${settings.basePath}/root.css">
${alternates}
    <script src="${settings.basePath}/choose-language.js"></script>
  </head>
  <body>
    <main>
      <h1>${titles[target]}</h1>
      <ul>
${links}
      </ul>
    </main>
  </body>
</html>
`
}
