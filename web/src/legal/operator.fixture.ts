import { OPERATOR_META, type Operator } from './operator'

/** OPERATOR_FIXTURE is the operator of every test. It names nobody: the
 *  repository holds no real operator fact, and example.test is reserved for
 *  documentation. */
export const OPERATOR_FIXTURE: Required<Operator> = {
  name: 'Example Operator',
  street: 'Example Street 1',
  postalCode: '12345',
  city: 'Exampletown',
  email: 'operator@example.test',
  country: 'Exampleland',
  phone: '+00 000 0000000',
  vatId: 'XX000000000',
}

/** setOperatorMeta puts the meta tag the Go frontend writes into the document
 *  head, with content as given: the JSON of an operator, or any text a test
 *  wants the page to meet. */
export function setOperatorMeta(content: Operator | string): void {
  clearOperatorMeta()
  const tag = document.createElement('meta')
  tag.setAttribute('name', OPERATOR_META)
  tag.setAttribute('content', typeof content === 'string' ? content : JSON.stringify(content))
  document.head.append(tag)
}

/** clearOperatorMeta removes the tag, as in a page the Go frontend never
 *  served. */
export function clearOperatorMeta(): void {
  document.head.querySelectorAll(`meta[name="${OPERATOR_META}"]`).forEach((tag) => tag.remove())
}
