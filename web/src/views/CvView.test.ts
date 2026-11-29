import { render, screen, within } from '@testing-library/vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, type App, type Plugin } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { createAppI18n, installI18n, type Locale } from '../i18n'
import {
  cvDocument,
  emptyDocument,
  jsonResponse,
  notConfiguredResponse,
  requestedUrl,
  stubFetch,
  stubNetworkFailure,
  unavailableResponse,
} from '../lib/cv.fixture'
import CvView from './CvView.vue'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** plugins installs the app's i18n and govue's language layer the way main.ts
 *  does, collected into the list Testing Library takes. */
function pluginsFor(i18n: ReturnType<typeof createAppI18n>): Plugin[] {
  const list: Plugin[] = []
  const fake = {
    use(plugin: Plugin) {
      list.push(plugin)
      return fake
    },
  }
  installI18n(fake as unknown as App, i18n)
  return list
}

function plugins(locale: Locale): Plugin[] {
  return pluginsFor(createAppI18n(locale))
}

function renderCv(locale: Locale = 'en') {
  return render(CvView, { global: { plugins: plugins(locale) } })
}

/** sectionOf is the section headed name, once it is rendered. */
async function sectionOf(name: string): Promise<HTMLElement> {
  const section = (await screen.findByRole('heading', { level: 2, name })).closest('section')
  if (!section) {
    throw new Error(`no section for ${name}`)
  }
  return section
}

/** text is the text of an element the way a reader sees it: the text nodes in
 *  order, one space between them, white space collapsed. */
function text(element: Element | null): string {
  if (!element) {
    return ''
  }
  const parts: string[] = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    parts.push(node.textContent ?? '')
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** sectionHeadings are the h2 headings on the page, in order. */
function sectionHeadings(): string[] {
  return screen.queryAllByRole('heading', { level: 2 }).map((h) => text(h))
}

describe('CvView with a document', () => {
  it('renders the six sections in order, as far as the document has them', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    await screen.findByRole('heading', { level: 2, name: 'Experience' })
    expect(screen.getByRole('heading', { level: 1, name: 'CV' })).toBeVisible()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => text(h))
    expect(headings).toEqual([
      'Experience',
      'Education',
      'Certificates',
      'Skills',
      'Projects',
      'Languages',
    ])
  })

  it('asks the API once, for the active language, and nothing else', async () => {
    const fake = stubFetch(() => jsonResponse(cvDocument('de')))
    const { container } = renderCv('de')

    await screen.findByRole('heading', { level: 2, name: 'Berufserfahrung' })
    expect(fake).toHaveBeenCalledTimes(1)
    const url = requestedUrl(fake)
    expect(url.origin).toBe(window.location.origin)
    expect(url.pathname).toBe('/api/cv')
    expect([...url.searchParams.entries()]).toEqual([['lang', 'de']])
    expect(container.querySelector('img, iframe, script, source, [src], [srcset]')).toBeNull()
  })

  it('shows a position with its period, an open end as present', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Experience')
    const now = within(section).getByRole('heading', { name: 'Platform Engineer' }).closest('li')
    expect(text(now)).toContain('Example Corp · Remote · Full-time')
    expect(text(now)).toContain('Mar 2026 to present')
    expect(text(now)).toContain('Builds platforms.')
    const before = within(section).getByRole('heading', { name: 'Working Student' }).closest('li')
    expect(text(before)).toContain('Jul 2023 to Feb 2026')
  })

  it('shows the education with its grade', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Education')
    expect(text(section)).toContain('Example University · Grade: 1.7')
    expect(text(section)).toContain('Oct 2020 to Mar 2024')
  })

  it('marks an expired certificate and no other', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Certificates')
    const entry = (name: string) => within(section).getByText(name).closest('li')
    expect(text(entry('CKA'))).toBe('CKA CNCF · issued Mar 2019 · valid until Mar 2020 (expired)')
    expect(text(entry('Terraform Associate'))).toBe(
      'Terraform Associate HashiCorp · issued May 2024 · valid until Dec 2999',
    )
    expect(text(entry('Solutions Architect'))).toBe('Solutions Architect AWS · issued Jan 2021')
    expect(within(section).getAllByText('(expired)', { exact: false })).toHaveLength(1)
  })

  it('marks an expired certificate in German', async () => {
    stubFetch(() => jsonResponse(cvDocument('de')))
    renderCv('de')

    const section = await sectionOf('Zertifikate')
    expect(text(within(section).getByText('CKA').closest('li'))).toBe(
      'CKA CNCF · ausgestellt März 2019 · gültig bis März 2020 (abgelaufen)',
    )
  })

  it('groups the skills by category with the level in words and no bar', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Skills')
    const groups = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((h) => text(h))
    // "Unused" has no skill and shows no heading. "Lost" names a category the
    // document does not list and comes last.
    expect(groups).toEqual(['Programming', 'Platforms', 'Other'])

    const programming = within(section)
      .getByRole('heading', { name: 'Programming' })
      .closest('section')
    expect(
      within(programming as HTMLElement)
        .getAllByRole('listitem')
        .map((li) => text(li)),
    ).toEqual(['Go · Proficient', 'Bash · Working knowledge', 'Rust · Familiar'])
    // A level this site does not know shows no level.
    expect(text(within(section).getByText('Odd level').closest('li'))).toBe('Odd level')
    expect(section.querySelector('progress, meter, [role="progressbar"]')).toBeNull()
  })

  it('links a project to its repository on GitHub and lists its languages', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Projects')
    const link = within(section).getByRole('link', { name: 'cv' })
    expect(link).toHaveAttribute('href', 'https://github.com/ostendorf-cloud/cv')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
    expect(text(link.closest('li'))).toContain('The cv service.')
    expect(text(link.closest('li'))).toContain('Languages: Go, Shell')
    // A project with no repository is named without a link.
    expect(within(section).getByText('bare')).toBeVisible()
    expect(within(section).getAllByRole('link')).toHaveLength(1)
  })

  it('shows the spoken languages with the level in words', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    const section = await sectionOf('Languages')
    expect(
      within(section)
        .getAllByRole('listitem')
        .map((li) => text(li)),
    ).toEqual(['German · Native', 'English · Fluent'])
  })

  it('answers in German under the German locale', async () => {
    stubFetch(() => jsonResponse(cvDocument('de')))
    renderCv('de')

    expect(screen.getByRole('heading', { level: 1, name: 'Lebenslauf' })).toBeVisible()
    const section = await sectionOf('Berufserfahrung')
    expect(text(section)).toContain('März 2026 bis heute')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => text(h))
    expect(headings).toEqual([
      'Berufserfahrung',
      'Ausbildung',
      'Zertifikate',
      'Kenntnisse',
      'Projekte',
      'Sprachen',
    ])
  })
})

describe('CvView sections', () => {
  it('leaves out a section with no entry, heading included', async () => {
    stubFetch(() =>
      jsonResponse({ ...cvDocument(), education: [], projects: [], languages: [], skills: [] }),
    )
    renderCv()

    await screen.findByRole('heading', { level: 2, name: 'Experience' })
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => text(h))
    expect(headings).toEqual(['Experience', 'Certificates'])
  })

  it('shows the placeholder for a valid document with no entry at all', async () => {
    stubFetch(() => jsonResponse(emptyDocument()))
    renderCv()

    expect(await screen.findByText('Not available right now')).toBeVisible()
    expect(screen.queryByRole('heading', { level: 2, name: 'Experience' })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('the PDF link', () => {
  it('points at the API PDF of the active language and names that language', async () => {
    stubFetch(() => jsonResponse(cvDocument()))
    renderCv('en')

    const link = await screen.findByRole('link', { name: 'Download the PDF (English)' })
    expect(link).toHaveAttribute('href', '/api/cv.pdf?lang=en')
  })

  it('follows the German locale', async () => {
    stubFetch(() => jsonResponse(cvDocument('de')))
    renderCv('de')

    const link = await screen.findByRole('link', { name: 'Als PDF herunterladen (Deutsch)' })
    expect(link).toHaveAttribute('href', '/api/cv.pdf?lang=de')
  })

  it('makes no request of its own: the link is only offered', async () => {
    const fake = stubFetch(() => jsonResponse(cvDocument()))
    renderCv()

    await screen.findByRole('link', { name: /PDF/ })
    expect(fake).toHaveBeenCalledTimes(1)
  })
})

describe('the neutral placeholder', () => {
  it('shows for a 503 unavailable, with no PDF link and no alert', async () => {
    stubFetch(unavailableResponse)
    renderCv()

    expect(await screen.findByText('Not available right now')).toBeVisible()
    expect(
      screen.getByText('The CV cannot be shown at the moment. Please try again later.'),
    ).toBeVisible()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('shows the same for a 503 not_configured', async () => {
    stubFetch(notConfiguredResponse)
    renderCv()

    expect(await screen.findByText('Not available right now')).toBeVisible()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows the same for a network failure, in German too', async () => {
    stubNetworkFailure()
    renderCv('de')

    expect(await screen.findByText('Gerade nicht verfügbar')).toBeVisible()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows for a document of an unknown schema version, not half a page', async () => {
    stubFetch(() => jsonResponse({ ...cvDocument(), schema_version: 2 }))
    renderCv()

    expect(await screen.findByText('Not available right now')).toBeVisible()
    expect(sectionHeadings()).toEqual(['Not available right now'])
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows for a document with a missing section', async () => {
    const withoutSkills: Record<string, unknown> = { ...cvDocument() }
    delete withoutSkills.skills
    stubFetch(() => jsonResponse(withoutSkills))
    renderCv()

    expect(await screen.findByText('Not available right now')).toBeVisible()
    expect(sectionHeadings()).toEqual(['Not available right now'])
  })
})

describe('the loading state', () => {
  it('shows while the request runs', async () => {
    let answer: (response: Response) => void = () => {}
    stubFetch(() => new Promise<Response>((resolve) => (answer = resolve)))
    renderCv()

    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(within(status).getByText('Loading the CV.')).toBeInTheDocument()
    expect(screen.queryByText('Not available right now')).toBeNull()

    answer(jsonResponse(cvDocument()))
    expect(await screen.findByRole('heading', { level: 2, name: 'Experience' })).toBeVisible()
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('a switch of the language', () => {
  /** documentTitled is a document whose one position carries title. */
  function documentTitled(language: string, title: string) {
    const document = cvDocument(language)
    return { ...document, experience: [{ ...document.experience[0], title }] }
  }

  /** deferredFetch stubs fetch so that every call stays open until the test
   *  answers it, by the index of the call. */
  function deferredFetch() {
    const answers: ((response: Response) => void)[] = []
    const fake = stubFetch(() => new Promise<Response>((resolve) => answers.push(resolve)))
    return { fake, answers }
  }

  it('reads the document of the new language', async () => {
    const { fake, answers } = deferredFetch()
    const i18n = createAppI18n('en')
    render(CvView, { global: { plugins: pluginsFor(i18n) } })
    await vi.waitFor(() => expect(fake).toHaveBeenCalledTimes(1))

    i18n.global.locale.value = 'de'
    await vi.waitFor(() => expect(fake).toHaveBeenCalledTimes(2))
    expect(requestedUrl(fake, 0).searchParams.get('lang')).toBe('en')
    expect(requestedUrl(fake, 1).searchParams.get('lang')).toBe('de')

    answers[1](jsonResponse(documentTitled('de', 'Plattform-Ingenieur')))
    expect(await screen.findByText('Plattform-Ingenieur')).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Berufserfahrung' })).toBeVisible()
  })

  it('drops the answer of the first request when it arrives after the second', async () => {
    const { fake, answers } = deferredFetch()
    const i18n = createAppI18n('en')
    render(CvView, { global: { plugins: pluginsFor(i18n) } })
    await vi.waitFor(() => expect(fake).toHaveBeenCalledTimes(1))
    i18n.global.locale.value = 'de'
    await vi.waitFor(() => expect(fake).toHaveBeenCalledTimes(2))

    answers[1](jsonResponse(documentTitled('de', 'Plattform-Ingenieur')))
    expect(await screen.findByText('Plattform-Ingenieur')).toBeVisible()

    answers[0](jsonResponse(documentTitled('en', 'Platform Engineer')))
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(screen.getByText('Plattform-Ingenieur')).toBeVisible()
    expect(screen.queryByText('Platform Engineer')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Berufserfahrung' })).toBeVisible()
  })
})

describe('the prerendered page', () => {
  async function prerender(locale: Locale): Promise<{ html: string; fetched: number }> {
    const fake = stubFetch(() => jsonResponse(cvDocument(locale)))
    const app = createSSRApp(CvView)
    for (const plugin of plugins(locale)) {
      app.use(plugin)
    }
    const html = await renderToString(app)
    return { html, fetched: fake.mock.calls.length }
  }

  it('carries the heading and the note for a visitor without JavaScript, in English', async () => {
    const { html, fetched } = await prerender('en')

    expect(fetched).toBe(0)
    expect(html).toContain('<h1')
    expect(html).toContain('>CV</h1>')
    expect(html).toMatch(/<noscript><p[^>]*>The CV loads in your browser and needs JavaScript\./)
    expect(html).toContain('aria-busy="true"')
    expect(html).not.toContain('<h2')
  })

  it('carries the same in German', async () => {
    const { html, fetched } = await prerender('de')

    expect(fetched).toBe(0)
    expect(html).toContain('>Lebenslauf</h1>')
    expect(html).toContain('Der Lebenslauf wird im Browser geladen und braucht dafür JavaScript.')
  })
})
