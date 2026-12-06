import { createTextVNode, defineComponent, h, onMounted, ref, type PropType } from 'vue'

import { telHref } from './operator'

/** OperatorLink shows an email address or a phone number of the operator.
 *
 *  It renders the plain value first and the link after the mount. The value
 *  is the text `operator.Fill` writes into the served page, and a token
 *  cannot sit in an href, so the prerendered page holds no link and the first
 *  render of the browser must not either. A visitor without JavaScript reads
 *  the address as text.
 *
 *  The root is always a fragment, so the text keeps its own node in the
 *  served page and hydration finds it where it expects it. */
export default defineComponent({
  name: 'OperatorLink',
  props: {
    kind: { type: String as PropType<'mail' | 'tel'>, required: true },
    value: { type: String, required: true },
  },
  setup(props) {
    const linked = ref(false)
    onMounted(() => {
      linked.value = true
    })
    return () => [
      linked.value
        ? h(
            'a',
            {
              class: 'text-accent-text hover:underline',
              href: props.kind === 'mail' ? `mailto:${props.value}` : telHref(props.value),
            },
            props.value,
          )
        : createTextVNode(props.value),
    ]
  },
})
