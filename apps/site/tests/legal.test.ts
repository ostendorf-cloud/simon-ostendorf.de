// SPDX-License-Identifier: Apache-2.0

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { privacySites } from '../shared/sites'

// The legal text is German and English. Every sentence that differs from the old text of the owner
// carries `<!-- legal-change: <id> -->` in both languages, so the owner can confirm each id in one table.
const privacyDir = join(__dirname, '..', 'app', 'components', 'privacy')
const markerPattern = /<!-- legal-change: ([a-z0-9-]+) -->/g

const files = [
  ...readdirSync(privacyDir)
    .filter((name) => name.endsWith('.vue'))
    .map((name) => join(privacyDir, name)),
  ...readdirSync(join(privacyDir, 'sites'))
    .filter((name) => name.endsWith('.vue'))
    .map((name) => join(privacyDir, 'sites', name)),
]

// A component holds the German text under v-if="locale === 'de-DE'" and the English one under v-else.
function parts(text: string): { de: string; en: string } {
  const template = text.slice(text.indexOf('<template>'))
  const split = template.search(/<div v-else\b/)
  expect(split, 'a v-else block for English').toBeGreaterThan(0)
  expect(template.slice(0, split)).toContain(`v-if="locale === 'de-DE'"`)
  return { de: template.slice(0, split), en: template.slice(split) }
}

const textFiles = files.filter((file) => readFileSync(file, 'utf8').includes(`locale === 'de-DE'`))

const ids = (text: string): string[] => [...text.matchAll(markerPattern)].map((match) => match[1] as string)

describe('legal-change markers', () => {
  it('holds the text in the components that have a German and an English part', () => {
    const plain = files.filter((file) => !readFileSync(file, 'utf8').includes(`locale === 'de-DE'`))
    // PrivacySites only lists the sections of the other sites. It holds no text of its own.
    expect(plain.map((file) => file.slice(privacyDir.length + 1))).toEqual(['PrivacySites.vue'])
    expect(ids(readFileSync(plain[0] as string, 'utf8'))).toEqual([])
  })

  it.each(textFiles.map((file) => [file.slice(privacyDir.length + 1), file] as const))(
    '%s has the same markers in German and in English',
    (_name, file) => {
      const { de, en } = parts(readFileSync(file, 'utf8'))
      expect(ids(en).sort()).toEqual(ids(de).sort())
    },
  )

  it('has at least the markers of the plan', () => {
    const all = new Set(files.flatMap((file) => ids(readFileSync(file, 'utf8'))))
    for (const id of [
      'covers-other-sites',
      'server-logs-retention',
      'umami-removed',
      'contact-form-removed',
      'cv-page',
    ]) {
      expect(all.has(id), id).toBe(true)
    }
  })

  it('marks the changed burnlink texts in German and in English', () => {
    const { de, en } = parts(readFileSync(join(privacyDir, 'sites', 'burnlink.vue'), 'utf8'))
    for (const id of [
      'cookie-language',
      'color-mode',
      'storage-legal-basis',
      'storage-rest',
      'request-database',
      'request-deletion',
      'request-sender',
      'request-server',
      'reply-server',
      'request-lifetime',
      'storage-purpose',
    ]) {
      expect(ids(de), id).toContain(`burnlink-${id}`)
      expect(ids(en), id).toContain(`burnlink-${id}`)
    }
  })

  it('has a marker for each other site, with the id of the site', () => {
    for (const site of privacySites) {
      const text = readFileSync(join(privacyDir, 'sites', `${site.id}.vue`), 'utf8')
      expect(ids(text), site.id).toContain(`site-${site.id}`)
    }
  })

  it('has no marker with an empty or malformed id', () => {
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      const all = text.match(/legal-change:/g)?.length ?? 0
      // The comment at the top of each file names the word once in prose, so only comments count.
      const comments = text.match(/<!-- legal-change:/g)?.length ?? 0
      expect(comments).toBe(ids(text).length)
      expect(all).toBeGreaterThanOrEqual(comments)
    }
  })
})

describe('privacySites', () => {
  it('has a file for every site and no file without a site', () => {
    const names = readdirSync(join(privacyDir, 'sites'))
      .filter((name) => name.endsWith('.vue'))
      .map((name) => name.replace(/\.vue$/, ''))
      .sort()
    expect(names).toEqual(privacySites.map((site) => site.id).sort())
  })

  it('keeps the order of the page, with unique ids', () => {
    expect(privacySites.map((site) => site.id)).toEqual([
      'ostendorf-dev',
      'ostendorf-tech',
      'me-ostendorf-link',
      'burnlink',
      'qarr',
      'wishlist',
    ])
    expect(new Set(privacySites.map((site) => site.id)).size).toBe(privacySites.length)
  })
})

describe('the legal changes of the imprint', () => {
  const source = readFileSync(join(__dirname, '..', 'shared', 'operator-text.ts'), 'utf8')

  it('names every id once, for the owner to confirm', () => {
    const listed = [...source.matchAll(/\/\/\s+legal-change: ([a-z0-9-]+)/g)].map((match) => match[1])
    expect(listed).toEqual([
      'imprint-operator-values',
      'imprint-content-responsible',
      'imprint-phone-plain',
      'imprint-no-fallback',
    ])
  })

  it('has the German and the English words for the changed lines', () => {
    for (const words of [
      "phone: 'Telefon:'",
      "phone: 'Phone:'",
      "responsibleName: 'Inhaltlich verantwortlich:'",
      "responsibleName: 'Content responsible:'",
    ]) {
      expect(source).toContain(words)
    }
  })
})
