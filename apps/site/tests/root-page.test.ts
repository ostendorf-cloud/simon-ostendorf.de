// SPDX-License-Identifier: LicenseRef-Proprietary

import { describe, expect, it } from 'vitest'
import { rootPage, type RootTarget } from '../shared/root-page'
import { readSettings, variables } from '../shared/settings'

const targets: RootTarget[] = ['', 'cv', 'imprint', 'privacy']

describe('rootPage', () => {
  it.each(targets)('keeps the root page %j out of the index and loads the script from a file', (target) => {
    const html = rootPage(readSettings({}), target)
    expect(html).toContain('<meta name="robots" content="noindex, follow">')
    expect(html).toContain('<script src="/choose-language.js"></script>')
    // No inline code: the policy of the file server allows scripts by file or by hash only.
    expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/)
    expect(html).not.toMatch(/\son[a-z]+=/)
  })

  it.each(targets)('links both languages without a script for %j', (target) => {
    const html = rootPage(readSettings({}), target)
    const path = target === '' ? '' : `/${target}`
    expect(html).toContain(`<a href="/de-DE${path}" lang="de-DE">Deutsch</a>`)
    expect(html).toContain(`<a href="/en-US${path}" lang="en-US">English</a>`)
  })

  it.each([
    ['', 'Simon Ostendorf'],
    ['cv', 'Lebenslauf / Curriculum vitae'],
    ['imprint', 'Impressum / Imprint'],
    ['privacy', 'Datenschutzerklärung / Privacy policy'],
  ] as const)('gives the root page %j its title', (target, title) => {
    const html = rootPage(readSettings({}), target)
    expect(html).toContain(`<title>${title}</title>`)
    expect(html).toContain(`<h1>${title}</h1>`)
  })

  it('puts the base path in front of every local address', () => {
    const html = rootPage(readSettings({ [variables.basePath]: '/site' }), 'privacy')
    expect(html).toContain('href="/site/de-DE/privacy"')
    expect(html).toContain('src="/site/choose-language.js"')
    expect(html).toContain('href="/site/root.css"')
  })

  it('names the alternates with absolute addresses and x-default', () => {
    const html = rootPage(readSettings({}), 'imprint')
    expect(html).toContain('hreflang="x-default" href="https://simon-ostendorf.de/de-DE/imprint"')
    expect(html).toContain('hreflang="en-US" href="https://simon-ostendorf.de/en-US/imprint"')
  })
})
