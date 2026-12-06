import {
  createTextVNode,
  defineComponent,
  inject,
  type PropType,
  type SlotsType,
  type VNode,
} from 'vue'

import {
  fieldToken,
  lineTokens,
  OPERATOR_TOKENS,
  type Operator,
  type OptionalField,
} from './operator'

/** OperatorLine is one optional line of the operator: a part of the page that
 *  exists only when the deployment set the field.
 *
 *  In the prerender it writes the slot between the begin and the end token of
 *  `operator.Fill`, which the Go frontend removes with the whole line when the
 *  value is empty and keeps without the tokens when it is set. In the browser
 *  it renders the slot when the field is set. Both give the same markup, so
 *  the page hydrates over the filled text. The slot gets the value, which is
 *  the field's token in the prerender.
 *
 *  A render function, not a template: the tokens must touch the line on both
 *  sides, and a formatter would put whitespace between them in a template. */
export default defineComponent({
  name: 'OperatorLine',
  props: {
    field: { type: String as PropType<OptionalField>, required: true },
    operator: { type: Object as PropType<Operator>, required: true },
  },
  slots: Object as SlotsType<{ default: (props: { value: string }) => VNode[] }>,
  setup(props, { slots }) {
    const tokens = inject(OPERATOR_TOKENS, false)
    return () => {
      if (tokens) {
        const { begin, end } = lineTokens(props.field)
        return [
          createTextVNode(begin),
          ...(slots.default?.({ value: fieldToken(props.field) }) ?? []),
          createTextVNode(end),
        ]
      }
      const value = props.operator[props.field]
      return value ? (slots.default?.({ value }) ?? []) : []
    }
  },
})
