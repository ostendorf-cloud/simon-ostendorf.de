// SPDX-License-Identifier: LicenseRef-Proprietary

import { describe, expect, it } from 'vitest'
import {
  operatorHtml,
  optionalFields,
  placeholder,
  requiredFields,
  type Kind,
  type Language,
} from '../shared/operator'

const kinds: Kind[] = ['imprint', 'controller']
const languages: Language[] = ['de-DE', 'en-US']
const cases = kinds.flatMap((kind) => languages.map((language) => [kind, language] as const))

describe('placeholder', () => {
  it('is an address the file server recognizes, for the variable operator_<field>', () => {
    expect(placeholder('postal_code')).toBe('https://__ss_operator_postal_code__.invalid')
  })
})

describe('operatorHtml', () => {
  it.each(cases)('holds every required value in the %s block in %s', (kind, language) => {
    const html = operatorHtml(kind, language)
    for (const field of requiredFields) {
      expect(html).toContain(placeholder(field))
    }
  })

  it.each(cases)('marks every optional value of the %s block in %s for removal', (kind, language) => {
    const html = operatorHtml(kind, language)
    // An element with data-ss-any="<placeholder>" goes when the variable is empty. A value that
    // is set outside such an element would leave its label behind.
    for (const field of optionalFields) {
      if (kind === 'controller' && !['country', 'phone'].includes(field)) continue
      // The German imprint names no country: the old text had none.
      if (kind === 'imprint' && language === 'de-DE' && field === 'country') continue
      const value = placeholder(field)
      expect(html, `${field} has an element that can be removed`).toContain(`data-ss-any="${value}"`)
    }
  })

  it.each(cases)('has no value of the operator in the text itself (%s, %s)', (kind, language) => {
    const html = operatorHtml(kind, language)
    expect(html).not.toMatch(/Mustermann|@example/)
  })

  it('removes the label together with the value: a label never stands outside a removable element', () => {
    const html = operatorHtml('imprint', 'de-DE')
    const label = html.indexOf('Telefon:')
    const open = html.lastIndexOf('<span data-ss-any="', label)
    expect(open).toBeGreaterThan(-1)
    expect(html.slice(open, label)).toContain(placeholder('phone'))
    expect(html.slice(label, html.indexOf('</span>', label))).toContain(placeholder('phone'))
  })

  it('writes the German labels in the German block and the English ones in the English block', () => {
    expect(operatorHtml('imprint', 'de-DE')).toContain('Umsatzsteuer-ID')
    expect(operatorHtml('imprint', 'en-US')).toContain('VAT ID')
    expect(operatorHtml('imprint', 'en-US')).not.toContain('Umsatzsteuer')
  })

  it('links the email address with mailto', () => {
    expect(operatorHtml('controller', 'en-US')).toContain(`href="mailto:${placeholder('email')}"`)
  })
})
