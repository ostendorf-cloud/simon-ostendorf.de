// SPDX-License-Identifier: LicenseRef-Proprietary

import { defaultLocale, locales, pageUrl, type Settings } from './settings'
import { siteName } from './site-text'

// The head of a page and the two files for search engines. Pure functions, so tests can read them.

// The pages of the site below a locale: the path after the locale. The home page has none.
export const pagePaths = ['', '/cv', '/imprint', '/privacy'] as const
export type PagePath = (typeof pagePaths)[number]

export interface HeadInput {
  settings: Settings
  locale: string
  path: PagePath
  title: string
  description: string
}

// The language of a locale in the form of Open Graph: en_US.
const ogLocale = (locale: string) => locale.replace('-', '_')

type LinkTag = { rel: 'canonical'; href: string } | { rel: 'alternate'; hreflang: string; href: string }

export function buildHead(input: HeadInput) {
  const { settings, locale, path, title, description } = input
  const canonical = pageUrl(settings, locale, path)
  const meta = [
    { name: 'description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: siteName },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    { property: 'og:locale', content: ogLocale(locale) },
    ...locales
      .filter((other) => other !== locale)
      .map((other) => ({ property: 'og:locale:alternate', content: ogLocale(other) })),
    { name: 'twitter:card', content: 'summary' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
  ]
  const link: LinkTag[] = [
    { rel: 'canonical', href: canonical },
    ...locales.map((other) => ({
      rel: 'alternate' as const,
      hreflang: other,
      href: pageUrl(settings, other, path),
    })),
    { rel: 'alternate', hreflang: 'x-default', href: pageUrl(settings, defaultLocale, path) },
  ]
  const script = [{ type: 'application/ld+json' as const, innerHTML: structuredData(input) }]
  return { htmlAttrs: { lang: locale }, title, meta, link, script }
}

// A `<` in a string of the data would end the script element, so it is written as an escape.
const lessThan = '\\' + 'u003c'

/**
 * The structured data of the page for search engines: the site, and on the home page the person
 * it is about. It holds only what the page says: the name, the address and the language.
 */
export function structuredData(input: HeadInput): string {
  const { settings, locale, path, title } = input
  const page = pageUrl(settings, locale, path)
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      // One entity for each language: the address and the language differ, so the identifier does too.
      '@id': `${pageUrl(settings, locale)}#website`,
      name: siteName,
      url: pageUrl(settings, locale),
      inLanguage: locale,
    },
    { '@type': 'WebPage', '@id': `${page}#page`, name: title, url: page, inLanguage: locale },
  ]
  if (path === '') {
    graph.push({ '@type': 'Person', '@id': `${page}#person`, name: siteName, url: page })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', lessThan)
}

// robots.txt exists at the root of a host only. It allows everything and names the sitemap.
export function robotsTxt(settings: Settings): string {
  return `${['User-agent: *', 'Allow: /', '', `Sitemap: ${settings.siteUrl}/sitemap.xml`].join('\n')}\n`
}

// The sitemap lists every page of every locale, each with its alternates.
export function sitemapXml(settings: Settings): string {
  const entries = pagePaths
    .flatMap((path) =>
      locales.map((locale) => {
        const alternates = [
          ...locales.map(
            (other) =>
              `    <xhtml:link rel="alternate" hreflang="${other}" href="${pageUrl(settings, other, path)}"/>`,
          ),
          `    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(settings, defaultLocale, path)}"/>`,
        ].join('\n')
        return `  <url>\n    <loc>${pageUrl(settings, locale, path)}</loc>\n${alternates}\n  </url>`
      }),
    )
    .join('\n')
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    `${entries}\n</urlset>\n`
  )
}
