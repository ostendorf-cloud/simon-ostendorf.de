import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, type App, type Plugin } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { createAppI18n, installI18n, type Locale } from '../i18n'
import { jsonResponse } from '../lib/cv.fixture'
import ContactView from './ContactView.vue'

/** plugins installs the app's i18n and govue's language layer the way main.ts
 *  does, collected into the list Testing Library takes. */
function plugins(locale: Locale): Plugin[] {
  const list: Plugin[] = []
  const fake = {
    use(plugin: Plugin) {
      list.push(plugin)
      return fake
    },
  }
  installI18n(fake as unknown as App, createAppI18n(locale))
  return list
}

interface Call {
  url: URL
  init: RequestInit
}

/** The site's API as the browser sees it: a challenge route and a contact route.
 *  Every request is recorded, whatever its address. */
function stubApi(contact: () => Response) {
  const calls: Call[] = []
  const now = Math.floor(Date.now() / 1000)
  const challenge = {
    algorithm: 'SHA-256',
    challenge: 'a'.repeat(64),
    maxnumber: 1000,
    salt: `${'ab'.repeat(12)}?expires=${now + 300}&issued=${now}&`,
    signature: 'b'.repeat(64),
  }
  const fake = vi.fn<typeof fetch>((input, init) => {
    const text = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const url = new URL(text, window.location.origin)
    calls.push({ url, init: init ?? {} })
    if (url.pathname === '/api/v1/contact/challenge') {
      return Promise.resolve(jsonResponse(challenge))
    }
    if (url.pathname === '/api/v1/contact') {
      return Promise.resolve(contact())
    }
    return Promise.resolve(jsonResponse({ error: { code: 'not_found', message: 'no' } }, 404))
  })
  vi.stubGlobal('fetch', fake)
  return calls
}

/** FakeWorker answers every search at once. jsdom has no Worker, and the
 *  search itself is govue's. The test only needs to see where it is loaded from. */
class FakeWorker {
  static created: { url: URL; options: WorkerOptions | undefined }[] = []
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: (() => void) | null = null
  onmessageerror: (() => void) | null = null

  constructor(url: URL, options?: WorkerOptions) {
    FakeWorker.created.push({ url, options })
  }

  postMessage() {
    queueMicrotask(() => this.onmessage?.({ data: { number: 42 } } as MessageEvent))
  }

  terminate() {}
}

beforeEach(() => {
  FakeWorker.created = []
  vi.stubGlobal('Worker', FakeWorker)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderContact(locale: Locale = 'en') {
  return render(ContactView, { global: { plugins: plugins(locale) } })
}

/** fillAndSend completes the form and presses the send button. The first focus
 *  starts the proof of work, so this also covers the wait for its minimum age. */
async function fillAndSend(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Name/), 'Erika Mustermann')
  await user.type(screen.getByLabelText(/^Email address/), 'erika@example.org')
  await user.type(screen.getByLabelText(/^Message/), 'Hello, I would like to book a PA system.')
  await user.click(screen.getByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Send message' }))
}

describe('ContactView', () => {
  it('renders the form with the consent box unticked and the privacy link', () => {
    stubApi(() => jsonResponse({}))
    renderContact('en')

    expect(screen.getByRole('heading', { level: 1, name: 'Contact' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Send a message' })).toBeVisible()
    expect(screen.getByLabelText(/^Name/)).toBeVisible()
    expect(screen.getByLabelText(/^Email address/)).toBeVisible()
    expect(screen.getByLabelText(/^Message/)).toBeVisible()
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(
      screen.getByText(/I agree that my details are processed under the privacy policy/),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute(
      'href',
      '/en/privacy',
    )
  })

  it('speaks German with the formal address and links the German privacy page', () => {
    stubApi(() => jsonResponse({}))
    renderContact('de')

    expect(screen.getByRole('heading', { level: 1, name: 'Kontakt' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Nachricht senden' })).toBeVisible()
    expect(screen.getByText('So gehen wir mit Ihren Angaben um:')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Datenschutzerklärung' })).toHaveAttribute(
      'href',
      '/de/privacy',
    )
  })

  it('makes no request before the visitor focuses the form', () => {
    const calls = stubApi(() => jsonResponse({}))
    renderContact()

    expect(calls).toEqual([])
    expect(FakeWorker.created).toEqual([])
  })

  it('refuses to send without the consent', async () => {
    const calls = stubApi(() => jsonResponse({}))
    const user = userEvent.setup()
    renderContact()

    await user.type(screen.getByLabelText(/^Name/), 'Erika Mustermann')
    await user.type(screen.getByLabelText(/^Email address/), 'erika@example.org')
    await user.type(screen.getByLabelText(/^Message/), 'Hello')
    await user.click(screen.getByRole('button', { name: 'Send message' }))

    expect(await screen.findByText('Please agree before sending.')).toBeVisible()
    expect(calls.filter((call) => call.url.pathname === '/api/v1/contact')).toEqual([])
  })

  it('sends the message with a proof of work and talks to its own origin only', async () => {
    const calls = stubApi(() => jsonResponse({}))
    const user = userEvent.setup()
    const { container } = renderContact()

    await fillAndSend(user)

    const thanks = await screen.findByText(
      'Thank you. Your message was sent.',
      {},
      { timeout: 10_000 },
    )
    expect(thanks).toBeVisible()
    expect(calls.map((call) => call.url.pathname)).toEqual([
      '/api/v1/contact/challenge',
      '/api/v1/contact',
    ])
    // No third party: every request goes to the page's own origin, carries no
    // cookie (credentials omit) and no CSRF header.
    for (const call of calls) {
      expect(call.url.origin).toBe(window.location.origin)
      expect(call.init.credentials).toBe('omit')
      expect(new Headers(call.init.headers).has('X-CSRF-Token')).toBe(false)
    }
    // The page loads nothing from elsewhere either.
    const external = [...container.querySelectorAll('[src], [href]')].filter((element) => {
      const target = element.getAttribute('src') ?? element.getAttribute('href') ?? ''
      return (
        /^(https?:)?\/\//.test(target) &&
        new URL(target, window.location.origin).origin !== window.location.origin
      )
    })
    expect(external).toEqual([])

    // The search runs in a module worker built from govue's own file.
    expect(FakeWorker.created).toHaveLength(1)
    expect(FakeWorker.created[0].url.pathname.endsWith('pow.worker.ts')).toBe(true)
    expect(FakeWorker.created[0].options).toEqual({ type: 'module' })

    const body = JSON.parse(calls[1].init.body as string) as Record<string, unknown>
    expect(body).toMatchObject({
      name: 'Erika Mustermann',
      email: 'erika@example.org',
      consent: true,
      language: 'en',
      website: '',
      pow: { number: 42 },
    })
  }, 20_000)

  it('shows the failed delivery message when the server could not send the mail', async () => {
    stubApi(() =>
      jsonResponse(
        { error: { code: 'send_failed', message: 'The message could not be delivered.' } },
        502,
      ),
    )
    const user = userEvent.setup()
    renderContact()

    await fillAndSend(user)

    const alert = await screen.findByRole('alert', {}, { timeout: 10_000 })
    expect(alert).toHaveTextContent('Sending failed.')
    expect(alert).toHaveTextContent('Your message may not have been sent.')
    expect(screen.queryByText('Thank you. Your message was sent.')).toBeNull()
  }, 20_000)

  it('shows that the form is not set up when the API has no mail settings', async () => {
    stubApi(() =>
      jsonResponse({ error: { code: 'not_configured', message: 'not configured' } }, 503),
    )
    const user = userEvent.setup()
    renderContact()

    await fillAndSend(user)

    const alert = await screen.findByRole('alert', {}, { timeout: 10_000 })
    expect(alert).toHaveTextContent('The contact form is not set up yet.')
  }, 20_000)

  describe('on the server', () => {
    async function prerender(locale: Locale): Promise<{ html: string; fetched: number }> {
      const calls = stubApi(() => jsonResponse({}))
      const app = createSSRApp(ContactView)
      for (const plugin of plugins(locale)) {
        app.use(plugin)
      }
      const html = await renderToString(app)
      return { html, fetched: calls.length }
    }

    it('renders the form and the note for a visitor without JavaScript, in English', async () => {
      const { html, fetched } = await prerender('en')

      expect(fetched).toBe(0)
      expect(FakeWorker.created).toEqual([])
      expect(html).toContain('>Contact</h1>')
      expect(html).toContain('name="message"')
      expect(html).toMatch(
        /<noscript><p[^>]*>The spam protection of this form needs JavaScript\. Without JavaScript you can reach us by email at simon@simon-ostendorf\.de\./,
      )
    })

    it('renders the German note with the formal address', async () => {
      const { html } = await prerender('de')

      expect(html).toContain('>Kontakt</h1>')
      expect(html).toMatch(
        /<noscript><p[^>]*>Der Spamschutz dieses Formulars braucht JavaScript\. Ohne JavaScript erreichen Sie uns per E-Mail an simon@simon-ostendorf\.de\./,
      )
    })
  })
})
