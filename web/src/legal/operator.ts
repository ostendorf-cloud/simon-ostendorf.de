import { inject, type InjectionKey } from 'vue'

/** The operator of the site, the person the imprint names and the controller
 *  the privacy page names. The repository holds none of it. The deployment
 *  sets the OPERATOR_ variables and the frontend binary validates them. It
 *  reaches the pages two ways:
 *
 *  - The prerender writes the tokens of govue's `operator.Fill` into the text
 *    of the imprint and the privacy page, and the binary fills them at start.
 *    A visitor without JavaScript reads the operator in the served HTML.
 *  - The binary writes the operator into the content of one meta tag in every
 *    page, as escaped JSON. The browser renders the same text from it. This
 *    file is the reader for that tag.
 *
 *  The shape is the JSON of govue's Go `operator.Operator`. The five required
 *  fields are always set. An optional field the deployment left empty is
 *  absent, and the text leaves its line out. */
export interface Operator {
  name: string
  street: string
  postalCode: string
  city: string
  email: string
  country?: string
  phone?: string
  representative?: string
  register?: string
  vatId?: string
  contentResponsible?: string
  dataProtection?: string
}

/** OPERATOR_META is the name of the meta tag that carries the operator. */
export const OPERATOR_META = 'operator'

/** OPERATOR_PLACEHOLDER is what the prerender writes into the tag. The Go
 *  frontend replaces it at start, in cmd/frontend/site.go, which holds the same
 *  token. A page that still carries it was never served by that binary, for
 *  example one opened from the Vite dev server, and names no operator. */
export const OPERATOR_PLACEHOLDER = '__SIMON_OSTENDORF_OPERATOR__'

const REQUIRED = ['name', 'street', 'postalCode', 'city', 'email'] as const
const OPTIONAL = [
  'country',
  'phone',
  'representative',
  'register',
  'vatId',
  'contentResponsible',
  'dataProtection',
] as const

/** parseOperator reads the content of the meta tag. It returns null for a
 *  missing tag, the placeholder, text that is not JSON and an object without
 *  every required field, so a page never shows a half filled address. */
export function parseOperator(raw: string | null | undefined): Operator | null {
  if (!raw || raw === OPERATOR_PLACEHOLDER) {
    return null
  }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null) {
    return null
  }
  const record = data as Record<string, unknown>
  const operator: Partial<Operator> = {}
  for (const key of REQUIRED) {
    const value = record[key]
    if (typeof value !== 'string' || value === '') {
      return null
    }
    operator[key] = value
  }
  for (const key of OPTIONAL) {
    const value = record[key]
    if (typeof value === 'string' && value !== '') {
      operator[key] = value
    }
  }
  return operator as Operator
}

/** readOperator reads the operator out of the document's meta tag. It finds
 *  none where there is no document, as in the prerender. */
export function readOperator(
  doc: Document | undefined = typeof document === 'undefined' ? undefined : document,
): Operator | null {
  const tag = doc?.querySelector(`meta[name="${OPERATOR_META}"]`)
  return parseOperator(tag?.getAttribute('content'))
}

/** OPERATOR_TOKENS is what the prerender provides to the app it renders, as
 *  `true`. A page rendered with it names the operator through the tokens of
 *  `operator.Fill`, which the Go frontend replaces at start. The browser never
 *  provides it. */
export const OPERATOR_TOKENS: InjectionKey<boolean> = Symbol('operator-tokens')

const TOKEN_PREFIX = '__GOVUE_OPERATOR_'

/** upperSnake turns a JSON name such as vatId into VAT_ID, as `Fill` names it. */
function upperSnake(name: string): string {
  return name.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()
}

/** fieldToken is the token `Fill` replaces with the value of a field. */
export function fieldToken(field: keyof Operator): string {
  return `${TOKEN_PREFIX}${upperSnake(field)}__`
}

/** lineTokens are the two tokens `Fill` removes around an optional line, with
 *  the text between them, when the value is empty. */
export function lineTokens(field: OptionalField): { begin: string; end: string } {
  const key = upperSnake(field)
  return { begin: `${TOKEN_PREFIX}BEGIN_${key}__`, end: `${TOKEN_PREFIX}END_${key}__` }
}

/** OptionalField is a field of the operator the deployment may leave out. */
export type OptionalField = (typeof OPTIONAL)[number]

const TOKEN_OPERATOR = Object.fromEntries(
  [...REQUIRED, ...OPTIONAL].map((field) => [field, fieldToken(field)]),
) as unknown as Operator

/** useOperator is the operator of the page, or null for a page that has none.
 *
 *  In the prerender it is the operator with every field set to its token. In
 *  the browser it is read from the meta tag in the setup of the component, so
 *  the first render names the same text `Fill` wrote into the served page and
 *  hydrates without a mismatch. A page the Go frontend never served, such as
 *  one from the Vite dev server, has no tag and gets null. */
export function useOperator(): Operator | null {
  return inject(OPERATOR_TOKENS, false) ? TOKEN_OPERATOR : readOperator()
}

/** telHref is the tel: link of a phone number as the deployment wrote it,
 *  with the spaces and punctuation of its formatting dropped. */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

/** What the site keeps on the visitor's device. The privacy page names it and
 *  a test pins that no cookie appears. The key is govue's `useTheme` default. */
export const STORAGE = {
  themeKey: 'govue-theme',
} as const
