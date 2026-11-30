/** The operator of simon-ostendorf.de, the facts the imprint and the privacy
 *  page both name. One place, so the two pages cannot disagree. */
export const OPERATOR = {
  name: 'Simon Ostendorf',
  street: 'Frankenstr. 8',
  postalCode: '52070',
  city: 'Aachen',
  country: 'Germany',
  phone: '+49 1573 0971784',
  phoneHref: 'tel:+4915730971784',
  email: 'simon@simon-ostendorf.de',
  vatId: 'DE362164357',
} as const

/** What the site keeps on the visitor's device. The privacy page names it and
 *  a test pins that no cookie appears. The key is govue's `useTheme` default. */
export const STORAGE = {
  themeKey: 'govue-theme',
} as const
