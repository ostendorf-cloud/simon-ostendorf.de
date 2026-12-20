// SPDX-License-Identifier: LicenseRef-Proprietary

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  operatorHtml,
  optionalFields,
  type OperatorField,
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
      if (kind === 'controller' && !['country', 'phone', 'data_protection'].includes(field)) continue
      // The German controller block has no country, as in the old text.
      if (kind === 'controller' && language === 'de-DE' && field === 'country') continue
      // The data protection contact is a line of the controller block only.
      if (kind === 'imprint' && field === 'data_protection') continue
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

  it('writes every placeholder as a whole string in the source, so the bundler keeps the whole marker', () => {
    const source = readFileSync(join(__dirname, '..', 'shared', 'operator.ts'), 'utf8')
    for (const field of [...requiredFields, ...optionalFields]) {
      expect(source).toContain(`'https://__ss_operator_${field}__.invalid'`)
    }
    // A template that builds the marker from a field name is not found by the file server.
    expect(source).not.toMatch(/__ss_operator_\$\{/)
  })

  describe('with empty values, as the file server writes them into the script', () => {
    const empty = (...fields: OperatorField[]): ((field: OperatorField) => string) => {
      return (field) => (fields.includes(field) ? '' : placeholder(field))
    }
    const all = [...optionalFields] as OperatorField[]

    it.each(cases)('leaves out every optional element of the %s block in %s', (kind, language) => {
      const html = operatorHtml(kind, language, empty(...all))
      expect(html).not.toContain('data-ss-any')
      for (const words of [
        'Telefon:',
        'Phone:',
        'Vertreten durch',
        'Represented by',
        'Registereintrag',
        'Register entry',
        'VAT ID',
        'Umsatzsteuer-ID',
        'Inhaltlich',
        'Content responsible',
        'Datenschutzfragen',
        'Data protection',
      ]) {
        expect(html).not.toContain(words)
      }
      expect(html).toContain(placeholder('name'))
    })

    it('leaves out only the element of the emptied value', () => {
      const html = operatorHtml('imprint', 'en-US', empty('phone'))
      expect(html).not.toContain('Phone:')
      expect(html).toContain('Represented by:')
      expect(html).toContain('VAT ID')
    })
  })

  it('has the data protection contact in the controller block, in both languages, and not in the imprint', () => {
    expect(operatorHtml('controller', 'de-DE')).toContain('Kontakt für Datenschutzfragen:')
    expect(operatorHtml('controller', 'en-US')).toContain('Data protection contact:')
    expect(operatorHtml('imprint', 'de-DE')).not.toContain('Datenschutzfragen')
  })

  it('shows the country in the English controller block and not in the German one, as the old text did', () => {
    expect(operatorHtml('controller', 'en-US')).toContain(placeholder('country'))
    expect(operatorHtml('controller', 'de-DE')).not.toContain(placeholder('country'))
  })
})
