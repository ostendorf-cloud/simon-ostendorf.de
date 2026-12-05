import { render } from '@testing-library/vue'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { clearOperatorMeta, OPERATOR_FIXTURE, setOperatorMeta } from './operator.fixture'
import {
  OPERATOR_PLACEHOLDER,
  parseOperator,
  readOperator,
  telHref,
  useOperator,
  type Operator,
} from './operator'

afterEach(clearOperatorMeta)

const REQUIRED_ONLY: Operator = {
  name: OPERATOR_FIXTURE.name,
  street: OPERATOR_FIXTURE.street,
  postalCode: OPERATOR_FIXTURE.postalCode,
  city: OPERATOR_FIXTURE.city,
  email: OPERATOR_FIXTURE.email,
}

describe('parseOperator', () => {
  it('reads every field of the JSON the Go frontend writes', () => {
    expect(parseOperator(JSON.stringify(OPERATOR_FIXTURE))).toEqual(OPERATOR_FIXTURE)
  })

  it('leaves out an optional field the deployment did not set', () => {
    expect(parseOperator(JSON.stringify(REQUIRED_ONLY))).toEqual(REQUIRED_ONLY)
  })

  it('drops an empty optional field', () => {
    const parsed = parseOperator(JSON.stringify({ ...REQUIRED_ONLY, phone: '' }))
    expect(parsed).toEqual(REQUIRED_ONLY)
    expect(parsed).not.toHaveProperty('phone')
  })

  it.each([
    ['nothing', undefined],
    ['null', null],
    ['an empty string', ''],
    ['the placeholder of a page the Go frontend never served', OPERATOR_PLACEHOLDER],
    ['text that is not JSON', 'not json'],
    ['JSON that is not an object', '"text"'],
    ['the JSON null', 'null'],
  ])('reads %s as no operator', (_name, raw) => {
    expect(parseOperator(raw)).toBeNull()
  })

  it.each(['name', 'street', 'postalCode', 'city', 'email'] as const)(
    'reads an operator without %s as no operator',
    (field) => {
      const partial: Partial<Operator> = { ...REQUIRED_ONLY }
      delete partial[field]
      expect(parseOperator(JSON.stringify(partial))).toBeNull()
    },
  )

  it('reads an operator with an empty required field as no operator', () => {
    expect(parseOperator(JSON.stringify({ ...REQUIRED_ONLY, city: '' }))).toBeNull()
  })

  it('reads an operator with a required field of the wrong type as no operator', () => {
    expect(parseOperator(JSON.stringify({ ...REQUIRED_ONLY, city: 7 }))).toBeNull()
  })
})

describe('readOperator', () => {
  it('reads the meta tag of the document', () => {
    setOperatorMeta(OPERATOR_FIXTURE)
    expect(readOperator()).toEqual(OPERATOR_FIXTURE)
  })

  it('reads a name with a quote, an ampersand and markup as the text it is', () => {
    // The browser unescapes the attribute, so the reader sees the JSON itself.
    const name = 'Example "Operator" & <b>Co</b>'
    setOperatorMeta({ ...REQUIRED_ONLY, name })
    expect(readOperator()?.name).toBe(name)
  })

  it('finds no operator without the tag', () => {
    expect(readOperator()).toBeNull()
  })

  it('finds no operator in the placeholder', () => {
    setOperatorMeta(OPERATOR_PLACEHOLDER)
    expect(readOperator()).toBeNull()
  })
})

describe('useOperator', () => {
  const Probe = defineComponent({
    setup() {
      const operator = useOperator()
      return () => h('p', { 'data-testid': 'probe' }, operator.value?.name ?? 'none')
    },
  })

  it('is empty in the first render and holds the operator after the mount', async () => {
    setOperatorMeta(OPERATOR_FIXTURE)
    const { container } = render(Probe)
    // The first render is what hydration compares to the prerendered page.
    expect(container.textContent).toBe('none')
    await nextTick()
    expect(container.textContent).toBe(OPERATOR_FIXTURE.name)
  })

  it('stays empty without the tag', async () => {
    const { container } = render(Probe)
    await nextTick()
    expect(container.textContent).toBe('none')
  })
})

describe('telHref', () => {
  it('drops the spaces and punctuation of the formatting', () => {
    expect(telHref('+12 345 6789012')).toBe('tel:+123456789012')
    expect(telHref('+12 (3) 45-6789')).toBe('tel:+123456789')
  })
})
