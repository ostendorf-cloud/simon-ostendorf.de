// SPDX-License-Identifier: LicenseRef-Proprietary

import { describe, expect, it } from 'vitest'
import { buildHead, pagePaths, robotsTxt, sitemapXml, structuredData } from '../shared/seo'
import { readSettings } from '../shared/settings'

const settings = readSettings({})
const input = {
  settings,
  locale: 'en-US',
  path: '/imprint' as const,
  title: 'Imprint',
  description: 'Who runs the site',
}

describe('buildHead', () => {
  const head = buildHead(input)

  it('names the page itself as canonical', () => {
    expect(head.link[0]).toEqual({ rel: 'canonical', href: 'https://simon-ostendorf.de/en-US/imprint' })
  })

  it('links every language and x-default, which is German', () => {
    const alternates = head.link.filter((link) => link.rel === 'alternate')
    expect(alternates.map((link) => ('hreflang' in link ? link.hreflang : ''))).toEqual([
      'de-DE',
      'en-US',
      'x-default',
    ])
    expect(alternates.at(-1)?.href).toBe('https://simon-ostendorf.de/de-DE/imprint')
  })

  it('sets the language of the page and the Open Graph locale with the other language', () => {
    expect(head.htmlAttrs.lang).toBe('en-US')
    expect(head.meta).toContainEqual({ property: 'og:locale', content: 'en_US' })
    expect(head.meta).toContainEqual({ property: 'og:locale:alternate', content: 'de_DE' })
  })

  it('names the site', () => {
    expect(head.meta).toContainEqual({ property: 'og:site_name', content: 'Simon Ostendorf' })
  })

  it('has a description and a card', () => {
    expect(head.meta).toContainEqual({ name: 'description', content: 'Who runs the site' })
    expect(head.meta).toContainEqual({ name: 'twitter:card', content: 'summary' })
  })
})

describe('structuredData', () => {
  it('describes the person on the home page only', () => {
    const home = JSON.parse(structuredData({ ...input, path: '' }))['@graph']
    const imprint = JSON.parse(structuredData(input))['@graph']
    expect(home.map((node: { '@type': string }) => node['@type'])).toEqual(['WebSite', 'WebPage', 'Person'])
    expect(imprint.map((node: { '@type': string }) => node['@type'])).toEqual(['WebSite', 'WebPage'])
  })

  it('names the site and the person', () => {
    const home = JSON.parse(structuredData({ ...input, path: '' }))['@graph']
    expect(home[0]).toMatchObject({ '@type': 'WebSite', name: 'Simon Ostendorf' })
    expect(home[2]).toMatchObject({ '@type': 'Person', name: 'Simon Ostendorf' })
  })

  it('escapes a less-than sign so the data cannot end the script element', () => {
    const text = structuredData({ ...input, title: '</script><b>' })
    expect(text).not.toContain('<')
    expect(JSON.parse(text)['@graph'][1].name).toBe('</script><b>')
  })
})

describe('robotsTxt', () => {
  it('allows everything and names the sitemap', () => {
    expect(robotsTxt(settings)).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://simon-ostendorf.de/sitemap.xml\n',
    )
  })
})

describe('sitemapXml', () => {
  const xml = sitemapXml(settings)

  it('lists every page in every language, and nothing else', () => {
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
    expect(locs).toHaveLength(pagePaths.length * 2)
    expect(locs).toContain('https://simon-ostendorf.de/de-DE')
    expect(locs).toContain('https://simon-ostendorf.de/en-US/privacy')
    expect(locs).toContain('https://simon-ostendorf.de/de-DE/cv')
    expect(locs).toContain('https://simon-ostendorf.de/en-US/cv')
    expect(
      locs.some((loc) => /\/(cv|imprint|privacy)$/.test(loc ?? '') && !/\/(de-DE|en-US)\//.test(loc ?? '')),
    ).toBe(false)
  })

  it('gives each CV page its alternates', () => {
    const entry = xml
      .split('<url>')
      .find((part) => part.includes('<loc>https://simon-ostendorf.de/en-US/cv</loc>'))
    expect(entry).toContain('hreflang="de-DE" href="https://simon-ostendorf.de/de-DE/cv"')
    expect(entry).toContain('hreflang="en-US" href="https://simon-ostendorf.de/en-US/cv"')
    expect(entry).toContain('hreflang="x-default" href="https://simon-ostendorf.de/de-DE/cv"')
  })

  it('gives each entry the alternates and x-default', () => {
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(pagePaths.length * 2)
  })
})
