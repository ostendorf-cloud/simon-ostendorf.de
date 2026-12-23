// SPDX-License-Identifier: LicenseRef-Proprietary

// Content, all rights reserved. See NOTICE.

// The legal changes of the imprint against the old text are listed below with their ids.
// legal-change ids of the imprint and the controller block (the owner confirms each one):
//   legal-change: imprint-operator-values       the values come from the deployment, not from the repository
//   legal-change: imprint-content-responsible   "Inhaltlich verantwortlich" is an optional line next to the operator address
//   legal-change: imprint-phone-plain           the phone number is plain text, without a tel: link
//   legal-change: imprint-no-fallback           the paragraph for a missing operator is gone: the server does not start without one
export const operatorWords = {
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
