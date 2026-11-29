import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  cvDocument,
  emptyDocument,
  jsonResponse,
  notConfiguredResponse,
  requestedUrl,
  stubFetch,
  stubNetworkFailure,
  unavailableResponse,
} from './cv.fixture'
import {
  fetchCv,
  formatMonth,
  groupSkills,
  hasContent,
  isCvDocument,
  isExpired,
  knownLevel,
  pdfUrl,
  projectLanguages,
  projectName,
  repositoryUrl,
  type CvDocument,
} from './cv'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchCv', () => {
  it('asks the same origin API for the document of the language, and nothing else', async () => {
    const fake = stubFetch(() => jsonResponse(cvDocument('de')))

    const doc = await fetchCv('de')

    expect(doc?.language).toBe('de')
    expect(fake).toHaveBeenCalledTimes(1)
    const url = requestedUrl(fake)
    expect(url.origin).toBe(window.location.origin)
    expect(url.pathname).toBe('/api/cv')
    expect([...url.searchParams.entries()]).toEqual([['lang', 'de']])
    expect(fake.mock.calls[0][1]?.credentials).toBe('same-origin')
  })

  it('answers null for a 503 unavailable', async () => {
    stubFetch(unavailableResponse)
    expect(await fetchCv('en')).toBeNull()
  })

  it('answers null for a 503 not_configured', async () => {
    stubFetch(notConfiguredResponse)
    expect(await fetchCv('en')).toBeNull()
  })

  it('answers null for a network failure', async () => {
    stubNetworkFailure()
    expect(await fetchCv('en')).toBeNull()
  })

  it('answers null for a body that is no JSON', async () => {
    stubFetch(() => new Response('<html>gateway</html>', { status: 200 }))
    expect(await fetchCv('en')).toBeNull()
  })

  it('answers null for a document of an unknown schema version', async () => {
    stubFetch(() => jsonResponse({ ...cvDocument(), schema_version: 2 }))
    expect(await fetchCv('en')).toBeNull()

    stubFetch(() => jsonResponse({ ...cvDocument(), schema_version: undefined }))
    expect(await fetchCv('en')).toBeNull()
  })

  it('answers null for a document that lacks a section or carries null for one', async () => {
    for (const section of [
      'experience',
      'education',
      'certificates',
      'skills',
      'skill_categories',
      'projects',
      'languages',
    ] as const) {
      const missing: Partial<CvDocument> = cvDocument()
      delete missing[section]
      stubFetch(() => jsonResponse(missing))
      expect(await fetchCv('en'), `${section} missing`).toBeNull()

      stubFetch(() => jsonResponse({ ...cvDocument(), [section]: null }))
      expect(await fetchCv('en'), `${section} null`).toBeNull()
    }
  })

  it('accepts a valid document with no entry in any section', async () => {
    stubFetch(() => jsonResponse(emptyDocument()))
    expect(await fetchCv('en')).toEqual(emptyDocument())
  })
})

describe('isCvDocument', () => {
  it('refuses what is no object', () => {
    expect(isCvDocument(null)).toBe(false)
    expect(isCvDocument('cv')).toBe(false)
    expect(isCvDocument([])).toBe(false)
  })
})

describe('isExpired', () => {
  const now = new Date('2026-11-29T09:00:00Z')

  it('expires a certificate the month after valid_until, not in the month itself', () => {
    expect(isExpired('2026-10', now)).toBe(true)
    expect(isExpired('2026-11', now)).toBe(false)
    expect(isExpired('2026-12', now)).toBe(false)
    expect(isExpired('2025-12', now)).toBe(true)
    expect(isExpired('2027-01', now)).toBe(false)
  })

  it('counts the month in UTC, like the PDF', () => {
    expect(isExpired('2026-11', new Date('2026-12-01T00:00:00Z'))).toBe(true)
    expect(isExpired('2026-11', new Date('2026-11-30T23:59:59Z'))).toBe(false)
  })

  it('does not expire a certificate with no valid_until or one that is no month', () => {
    expect(isExpired(null, now)).toBe(false)
    expect(isExpired('', now)).toBe(false)
    expect(isExpired('soon', now)).toBe(false)
    expect(isExpired('2020-13', now)).toBe(false)
    expect(isExpired('2020-3', now)).toBe(false)
  })
})

describe('formatMonth', () => {
  it('writes a month in the language of the page', () => {
    expect(formatMonth('2026-03', 'en')).toBe('Mar 2026')
    expect(formatMonth('2026-03', 'de')).toBe('März 2026')
    expect(formatMonth('2026-12', 'en')).toBe('Dec 2026')
  })

  it('returns a value that is no month as it is', () => {
    expect(formatMonth('2026', 'en')).toBe('2026')
    expect(formatMonth('soon', 'en')).toBe('soon')
    expect(formatMonth('', 'en')).toBe('')
  })
})

describe('hasContent', () => {
  it('is false for a document with no entry and true for any one section', () => {
    expect(hasContent(emptyDocument())).toBe(false)
    expect(hasContent(cvDocument())).toBe(true)
    const onlyLanguages = { ...emptyDocument(), languages: cvDocument().languages }
    expect(hasContent(onlyLanguages)).toBe(true)
  })
})

describe('skills', () => {
  const document = cvDocument()

  it('knows the four levels and nothing else', () => {
    expect(knownLevel('familiar')).toBe('familiar')
    expect(knownLevel('expert')).toBe('expert')
    expect(knownLevel('wizard')).toBeUndefined()
    expect(knownLevel('')).toBeUndefined()
  })

  it('groups by category in display order, highest level first, and drops an empty category', () => {
    expect(groupSkills(document).map((g) => [g.id, g.name, g.skills.map((s) => s.id)])).toEqual([
      ['programming', 'Programming', ['go', 'bash', 'rust']],
      ['platforms', 'Platforms', ['k8s', 'odd']],
      ['', undefined, ['lost']],
    ])
  })

  it('has no group for a document with no skill', () => {
    expect(groupSkills({ ...document, skills: [] })).toEqual([])
  })
})

describe('projects', () => {
  const [full, bare] = cvDocument().projects

  it('names a project by its repository, or by its id without one', () => {
    expect(projectName(full)).toBe('cv')
    expect(projectName(bare)).toBe('bare')
  })

  it('links only a plain owner/name repository on GitHub', () => {
    expect(repositoryUrl(full)).toBe('https://github.com/ostendorf-cloud/cv')
    expect(repositoryUrl(bare)).toBeUndefined()
    expect(repositoryUrl({ ...full, github_repo: 'javascript:alert(1)' })).toBeUndefined()
    expect(repositoryUrl({ ...full, github_repo: 'a/b/../../c' })).toBeUndefined()
  })

  it('lists the languages in the order of the document and drops one with no bytes', () => {
    expect(projectLanguages(full)).toEqual(['Go', 'Shell'])
    expect(projectLanguages(bare)).toEqual([])
  })
})

describe('pdfUrl', () => {
  it('points at the API with the language', () => {
    expect(pdfUrl('de')).toBe('/api/cv.pdf?lang=de')
    expect(pdfUrl('en')).toBe('/api/cv.pdf?lang=en')
  })
})
