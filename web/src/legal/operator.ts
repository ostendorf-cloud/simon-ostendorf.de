import { onMounted, ref, type Ref } from 'vue'

/** The operator of the site, the person the imprint names and the controller
 *  the privacy page names. The repository holds none of it. The deployment
 *  sets the OPERATOR_ variables, the frontend binary validates them and writes
 *  them into the content of one meta tag in every page it serves, as escaped
 *  JSON. This is the page's reader for that tag.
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

/** readOperator reads the operator out of the document's meta tag. */
export function readOperator(doc: Document = document): Operator | null {
  const tag = doc.querySelector(`meta[name="${OPERATOR_META}"]`)
  return parseOperator(tag?.getAttribute('content'))
}

/** useOperator is the operator of the page, null until the component is
 *  mounted. The prerendered page carries the placeholder and no facts, so the
 *  browser reads the tag after the hydration, never during it: a first render
 *  that differed from the server's would be a hydration mismatch. */
export function useOperator(): Ref<Operator | null> {
  const operator = ref<Operator | null>(null)
  onMounted(() => {
    operator.value = readOperator()
  })
  return operator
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
