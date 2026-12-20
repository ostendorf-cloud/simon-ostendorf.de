// SPDX-License-Identifier: LicenseRef-Proprietary

// The operator of the site: the person the imprint names and the controller the privacy policy names.
// The repository holds none of it. The deployment sets the variables operator_* of the manifest
// (build/site/static-server.yaml), and the file server writes them into the pages when it starts.
//
// A text variable is written into the page as a placeholder that looks like an address. An element
// with a data-ss-any attribute that holds the placeholder of an empty variable is removed with its
// content, so an optional line disappears. The blocks below are built as HTML text, because the
// pages are hydrated in the browser and a removed line would not match what the browser expects. The
// component LegalOperator writes them with innerHTML, which hydration does not compare.

export const requiredFields = ['name', 'street', 'postal_code', 'city', 'email'] as const
export const optionalFields = [
  'country',
  'phone',
  'representative',
  'register',
  'vat_id',
  'content_responsible',
  'data_protection',
] as const
export type OperatorField = (typeof requiredFields)[number] | (typeof optionalFields)[number]
type OptionalField = (typeof optionalFields)[number]

// The placeholder of each variable, as the file server defines it (see its documentation,
// "Placeholders"). Each one is written out as a whole string on purpose: the file server looks for
// the whole marker in the files of the build, and a marker that the bundler builds from parts
// (a template with the field name in it) is not found and not replaced.
const placeholders: Record<OperatorField, string> = {
  name: 'https://__ss_operator_name__.invalid',
  street: 'https://__ss_operator_street__.invalid',
  postal_code: 'https://__ss_operator_postal_code__.invalid',
  city: 'https://__ss_operator_city__.invalid',
  email: 'https://__ss_operator_email__.invalid',
  country: 'https://__ss_operator_country__.invalid',
  phone: 'https://__ss_operator_phone__.invalid',
  representative: 'https://__ss_operator_representative__.invalid',
  register: 'https://__ss_operator_register__.invalid',
  vat_id: 'https://__ss_operator_vat_id__.invalid',
  content_responsible: 'https://__ss_operator_content_responsible__.invalid',
  data_protection: 'https://__ss_operator_data_protection__.invalid',
}

/** The placeholder of a variable. At run time the file server has written its value in, or an empty string. */
export const placeholder = (field: OperatorField): string => placeholders[field]

export type Language = 'de-DE' | 'en-US'
export type Kind = 'imprint' | 'controller'

/**
 * The text of the operator block is built from the values of the variables. In the prerendered HTML
 * the values are placeholders, and the file server removes an element with data-ss-any when its value
 * is empty. In the browser the file server has written "" into the script for an empty value, and the
 * browser builds the block itself (language menu, link to the other language), so an element of an
 * empty optional value is left out here. `lookup` is a parameter so a test can give empty values.
 */
export type Lookup = (field: OperatorField) => string

// The legal changes of the imprint against the old text are listed below with their ids.
// legal-change ids of the imprint and the controller block (the owner confirms each one):
//   legal-change: imprint-operator-values       the values come from the deployment, not from the repository
//   legal-change: imprint-content-responsible   "Inhaltlich verantwortlich" is an optional line next to the operator address
//   legal-change: imprint-phone-plain           the phone number is plain text, without a tel: link
//   legal-change: imprint-no-fallback           the paragraph for a missing operator is gone: the server does not start without one
const words = {
  'de-DE': {
    representative: 'Vertreten durch:',
    contact: 'Kontakt',
    phone: 'Telefon:',
    email: 'E-Mail:',
    register: 'Registereintrag',
    vat: 'Umsatzsteuer-ID',
    vatText: 'Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz:',
    responsible: 'Redaktionell verantwortlich nach § 18 Abs. 2 MStV',
    responsibleName: 'Inhaltlich verantwortlich:',
    dataProtection: 'Kontakt für Datenschutzfragen:',
  },
  'en-US': {
    representative: 'Represented by:',
    contact: 'Contact',
    phone: 'Phone:',
    email: 'Email:',
    register: 'Register entry',
    vat: 'VAT ID',
    vatText: 'VAT identification number per Section 27a of the German VAT Act:',
    responsible: 'Editorially responsible under Section 18(2) of the German Interstate Media Treaty (MStV)',
    responsibleName: 'Content responsible:',
    dataProtection: 'Data protection contact:',
  },
} as const

/** The HTML of the operator block of a page, in one language. */
export function operatorHtml(kind: Kind, language: Language, lookup: Lookup = placeholder): string {
  const w = words[language]
  const v = lookup
  // An element that stays while its variable is set. An empty value leaves it out.
  const optional = (field: OptionalField, inner: string, tag = 'span', classes = ''): string =>
    v(field) === ''
      ? ''
      : `<${tag}${classes ? ` class="${classes}"` : ''} data-ss-any="${placeholder(field)}">${inner}</${tag}>`
  const country = (): string => optional('country', `, ${v('country')}`)
  // The old German imprint and controller text have no country, the English ones have.
  const address = (withCountry: boolean): string =>
    `${v('name')}<br>${v('street')}<br>${v('postal_code')} ${v('city')}${withCountry ? country() : ''}`
  const mail = `<a class="text-primary hover:underline" href="mailto:${v('email')}">${v('email')}</a>`
  const withCountry = language === 'en-US'
  const phoneLine = optional('phone', `${w.phone} ${v('phone')}<br>`)
  const contact = `<p>${phoneLine}${w.email} ${mail}</p>`
  if (kind === 'controller') {
    return [
      `<p>${address(withCountry)}</p>`,
      contact,
      optional('data_protection', `${w.dataProtection} ${v('data_protection')}`, 'p'),
    ]
      .filter(Boolean)
      .join('\n')
  }
  const heading = (text: string) => `<h2 class="text-xl font-semibold">${text}</h2>`
  const box = 'flex flex-col gap-3'
  return [
    `<section class="${box}"><p>${address(withCountry)}</p>${optional('representative', `${w.representative} ${v('representative')}`, 'p')}</section>`,
    `<section class="${box}">${heading(w.contact)}${contact}</section>`,
    optional('register', `${heading(w.register)}<p>${v('register')}</p>`, 'section', box),
    optional('vat_id', `${heading(w.vat)}<p>${w.vatText} ${v('vat_id')}</p>`, 'section', box),
    `<section class="${box}">${heading(w.responsible)}<p>${address(withCountry)}</p>${optional('content_responsible', `${w.responsibleName} ${v('content_responsible')}`, 'p')}</section>`,
  ]
    .filter(Boolean)
    .join('\n')
}
