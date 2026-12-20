<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script lang="ts">
import { defineComponent, h } from 'vue'

// Writes a fixed HTML text into a container. Vue does not compare the children of such an element
// while it hydrates a prerendered page. The operator block needs that: the file server removes the
// lines of empty optional values from the HTML, and the browser must keep the page as it got it.
// The text is built in code from constants (shared/operator.ts). It never holds input of a visitor.
export default defineComponent({
  name: 'RawHtml',
  props: { html: { type: String, required: true } },
  setup(props) {
    return () => h('div', { class: 'flex flex-col gap-3', innerHTML: props.html })
  },
})
</script>
