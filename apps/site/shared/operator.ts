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
] as const
export type OperatorField = (typeof requiredFields)[number] | (typeof optionalFields)[number]

/** The placeholder of a variable, as the file server defines it (see its documentation, "Placeholders"). */
export const placeholder = (field: OperatorField): string => `https://__ss_operator_${field}__.invalid`

const v = placeholder
// An element that stays while its variable is set.
const optional = (field: OptionalField, inner: string, tag = 'span'): string =>
  `<${tag} data-ss-any="${v(field)}">${inner}</${tag}>`
type OptionalField = (typeof optionalFields)[number]

export type Language = 'de-DE' | 'en-US'
export type Kind = 'imprint' | 'controller'

const address = (country: boolean): string =>
  `${v('name')}<br>${v('street')}<br>${v('postal_code')} ${v('city')}${country ? optional('country', `, ${v('country')}`) : ''}`

// The imprint changed against the old text in these places. Each change has an id that the owner
// confirms, and the id stands in the German and the English text of the line (see CONTRIBUTING.md):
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
  },
} as const

const mail = (): string =>
  `<a class="text-primary hover:underline" href="mailto:${v('email')}">${v('email')}</a>`

/** The HTML of the operator block of a page, in one language. */
export function operatorHtml(kind: Kind, language: Language): string {
  const w = words[language]
  const country = language === 'en-US'
  const phoneLine = optional('phone', `${w.phone} ${v('phone')}<br>`)
  const contact = `<p>${phoneLine}${w.email} ${mail()}</p>`
  if (kind === 'controller') {
    return [`<p>${address(true)}</p>`, contact].join('\n')
  }
  const heading = (text: string) => `<h2 class="text-xl font-semibold">${text}</h2>`
  return [
    `<section class="flex flex-col gap-3"><p>${address(country)}</p>${optional('representative', `${w.representative} ${v('representative')}`, 'p')}</section>`,
    `<section class="flex flex-col gap-3">${heading(w.contact)}${contact}</section>`,
    optional('register', `${heading(w.register)}<p>${v('register')}</p>`, 'section').replace(
      '<section ',
      '<section class="flex flex-col gap-3" ',
    ),
    optional('vat_id', `${heading(w.vat)}<p>${w.vatText} ${v('vat_id')}</p>`, 'section').replace(
      '<section ',
      '<section class="flex flex-col gap-3" ',
    ),
    `<section class="flex flex-col gap-3">${heading(w.responsible)}<p>${address(country)}</p>${optional('content_responsible', `${w.responsibleName} ${v('content_responsible')}`, 'p')}</section>`,
  ].join('\n')
}
