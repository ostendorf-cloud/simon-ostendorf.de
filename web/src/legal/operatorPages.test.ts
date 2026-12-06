import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { createAppI18n, installI18n, type Locale } from '../i18n'
import ImprintView from '../views/ImprintView.vue'
import PrivacyView from '../views/PrivacyView.vue'
import { clearOperatorMeta, OPERATOR_FIXTURE, setOperatorMeta } from './operator.fixture'
import { OPERATOR_TOKENS, type Operator } from './operator'

// The chain of the operator in the served page:
//
//   1. The prerender renders the page with the tokens of govue's operator.Fill.
//   2. The Go frontend fills them at start. The Go test in cmd/frontend runs
//      that step on the real prerendered files.
//   3. The browser hydrates over the filled page, rendering the same text from
//      the meta tag.
//
// This file pins steps 1 and 3, with fill() below standing in for step 2.

const locales: Locale[] = ['de', 'en']
const pages: Array<[string, Component]> = [
  ['imprint', ImprintView],
  ['privacy', PrivacyView],
]

const TOKEN = '__GOVUE_OPERATOR_'

function createApp(page: Component, locale: Locale, tokens: boolean) {
  const app = createSSRApp(page)
  installI18n(app, createAppI18n(locale))
  if (tokens) {
    app.provide(OPERATOR_TOKENS, true)
  }
  return app
}

/** prerender is the page as web/scripts/prerender.ts writes it. */
function prerender(page: Component, locale: Locale): Promise<string> {
  return renderToString(createApp(page, locale, true))
}

const KEYS: Record<keyof Operator, string> = {
  name: 'NAME',
  street: 'STREET',
  postalCode: 'POSTAL_CODE',
  city: 'CITY',
  email: 'EMAIL',
  country: 'COUNTRY',
  phone: 'PHONE',
  representative: 'REPRESENTATIVE',
  register: 'REGISTER',
  vatId: 'VAT_ID',
  contentResponsible: 'CONTENT_RESPONSIBLE',
  dataProtection: 'DATA_PROTECTION',
}

/** fill is the effect of operator.Fill on a page, for a test: a line between
 *  its begin and end token is dropped when its value is empty, and loses the
 *  two tokens when it is set, and a field token becomes the escaped value. The
 *  Go side is the authority, this keeps the two halves in step. */
function fill(page: string, given: Operator): string {
  // cmd/frontend/site.go fills the content responsible with the name when the
  // deployment sets none, as the editorial block of the imprint reads it.
  const operator = { ...given, contentResponsible: given.contentResponsible ?? given.name }
  const value = (key: string): string => {
    const field = (Object.keys(KEYS) as Array<keyof Operator>).find((f) => KEYS[f] === key)
    return (field && operator[field]) ?? ''
  }
  const escape = (text: string): string =>
    text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&#34;')
      .replaceAll("'", '&#39;')
  const lines = page.replace(
    new RegExp(`${TOKEN}BEGIN_([A-Z_]+)__([\\s\\S]*?)${TOKEN}END_\\1__`, 'g'),
    (_all, key: string, inner: string) => (value(key) === '' ? '' : inner),
  )
  return lines.replace(new RegExp(`${TOKEN}([A-Z_]+)__`, 'g'), (_all, key: string) =>
    escape(value(key)),
  )
}

const REQUIRED_ONLY: Operator = {
  name: OPERATOR_FIXTURE.name,
  street: OPERATOR_FIXTURE.street,
  postalCode: OPERATOR_FIXTURE.postalCode,
  city: OPERATOR_FIXTURE.city,
  email: OPERATOR_FIXTURE.email,
}

afterEach(clearOperatorMeta)

describe.each(pages)('the prerendered %s page', (_name, page) => {
  it.each(locales)('carries tokens and no operator fact in %s', async (locale) => {
    const html = await prerender(page, locale)
    expect(html).toContain(`${TOKEN}NAME__`)
    expect(html).toContain(`${TOKEN}STREET__`)
    expect(html).toContain(`${TOKEN}POSTAL_CODE__ ${TOKEN}CITY__`)
    expect(html).toContain(`${TOKEN}EMAIL__`)
    for (const fact of Object.values(OPERATOR_FIXTURE)) {
      expect(html).not.toContain(fact)
    }
  })

  it.each(locales)('shows the fallback line with no token, never both, in %s', async (locale) => {
    expect(await prerender(page, locale)).not.toContain('role="status"')

    // Without the tokens and without a tag, the page names nobody and says so.
    const bare = await renderToString(createApp(page, locale, false))
    expect(bare).toContain('role="status"')
    expect(bare).not.toContain(TOKEN)
  })

  it.each(locales)('holds no link, a token cannot sit in an href, in %s', async (locale) => {
    const html = await prerender(page, locale)
    expect(html).not.toContain('mailto:')
    expect(html).not.toContain('tel:')
  })

  it.each(locales)('names the operator in the filled text in %s', async (locale) => {
    const text = fill(await prerender(page, locale), OPERATOR_FIXTURE)
    expect(text).not.toContain(TOKEN)
    for (const fact of [
      OPERATOR_FIXTURE.name,
      OPERATOR_FIXTURE.street,
      `${OPERATOR_FIXTURE.postalCode} ${OPERATOR_FIXTURE.city}`,
      OPERATOR_FIXTURE.email,
      OPERATOR_FIXTURE.phone,
    ]) {
      expect(text).toContain(fact)
    }
  })

  it.each(locales)('leaves out the lines of an unset field in %s', async (locale) => {
    const text = fill(await prerender(page, locale), REQUIRED_ONLY)
    expect(text).not.toContain(TOKEN)
    expect(text).toContain(OPERATOR_FIXTURE.email)
    expect(text).not.toContain(OPERATOR_FIXTURE.phone)
  })

  describe('hydration', () => {
    let warn: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    })
    afterEach(() => {
      warn.mockRestore()
    })

    const operators: Array<[string, Operator]> = [
      ['every field', OPERATOR_FIXTURE],
      ['the required fields only', REQUIRED_ONLY],
    ]

    it.each(operators.flatMap(([name, op]) => locales.map((l) => [name, op, l] as const)))(
      'finds no mismatch with %s set, in %s',
      async (_name, operator, locale) => {
        const served = fill(await prerender(page, locale), operator)

        setOperatorMeta(operator)
        const container = document.createElement('div')
        container.innerHTML = served
        document.body.append(container)
        const app = createApp(page, locale, false)
        app.mount(container)

        const mismatches = warn.mock.calls.filter((call: unknown[]) =>
          String(call[0]).includes('Hydration'),
        )
        expect(mismatches).toEqual([])

        // The text is the filled text, and the links come after the mount.
        expect(container.querySelector('[role="status"]')).toBeNull()
        expect(container.textContent).toContain(operator.name)
        await nextTick()
        expect(container.querySelector(`a[href="mailto:${operator.email}"]`)).not.toBeNull()

        app.unmount()
        container.remove()
      },
    )
  })
})
