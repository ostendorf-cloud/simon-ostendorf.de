// Content, all rights reserved. See NOTICE.

export type RootTarget = '' | 'cv' | 'imprint' | 'privacy'

export const siteName = 'Simon Ostendorf'

// The titles of the pages at the stable addresses.
export const rootTitles: Record<RootTarget, string> = {
  '': 'Simon Ostendorf',
  cv: 'Lebenslauf / Curriculum vitae',
  imprint: 'Impressum / Imprint',
  privacy: 'Datenschutzerklärung / Privacy policy',
}
