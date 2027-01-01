// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from 'vitest'
import { defaultLocale, locales, normalizeUrl, pageUrl, readSettings, variables } from '../shared/settings'

describe('readSettings', () => {
  it('takes the defaults without an environment', () => {
    const settings = readSettings({})
    expect(settings.siteUrl).toBe('https://simon-ostendorf.de')
    expect(settings.imprintUrl).toBe('https://simon-ostendorf.de/imprint')
    expect(readSettings({ SIMON_OSTENDORF_CV_API: '' }).cvApi).toBe('')
    expect(settings.cvApiUrl).toBe('')
    expect(settings.basePath).toBe('')
    expect(settings.showSkillLevels).toBe('')
  })

  it('reads every setting from its variable and drops a trailing slash', () => {
    const settings = readSettings({
      [variables.siteUrl]: 'https://example.test/site/',
      [variables.repositoryUrl]: 'https://git.example.test/org/site',
      [variables.imprintUrl]: 'https://example.test/imprint',
      [variables.privacyUrl]: 'https://example.test/privacy',
      [variables.basePath]: '/site',
      [variables.showSkillLevels]: 'true',
      [variables.cvApiUrl]: 'https://api.example.test/',
    })
    expect(settings).toEqual({
      siteUrl: 'https://example.test/site',
      repositoryUrl: 'https://git.example.test/org/site',
      imprintUrl: 'https://example.test/imprint',
      privacyUrl: 'https://example.test/privacy',
      basePath: '/site',
      showSkillLevels: 'true',
      cvApi: 'true',
      cvApiUrl: 'https://api.example.test',
    })
  })

  it('counts an empty variable as unset', () => {
    expect(readSettings({ [variables.siteUrl]: '  ' }).siteUrl).toBe('https://simon-ostendorf.de')
  })

  it('rejects a value that is no address', () => {
    expect(() => readSettings({ [variables.siteUrl]: 'not an address' })).toThrow(/not an address/)
    expect(() => readSettings({ [variables.siteUrl]: 'ftp://example.test' })).toThrow(/http/)
    expect(() => readSettings({ [variables.siteUrl]: 'https://example.test/?a=1' })).toThrow(/query/)
  })
})

describe('normalizeUrl', () => {
  it('keeps the path and removes only trailing slashes', () => {
    expect(normalizeUrl('x', 'https://example.test/a/b//')).toBe('https://example.test/a/b')
  })
})

describe('pageUrl', () => {
  it('puts the locale between the address and the path', () => {
    const settings = readSettings({})
    expect(pageUrl(settings, 'en-US')).toBe('https://simon-ostendorf.de/en-US')
    expect(pageUrl(settings, 'de-DE', '/imprint')).toBe('https://simon-ostendorf.de/de-DE/imprint')
  })
})

describe('locales', () => {
  it('has German first and as the default, because the German legal text is binding', () => {
    expect(locales).toEqual(['de-DE', 'en-US'])
    expect(defaultLocale).toBe('de-DE')
  })
})
