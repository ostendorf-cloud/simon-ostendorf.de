<script setup lang="ts">
import { useOperator } from './operator'
import OperatorLine from './OperatorLine'
import OperatorLink from './OperatorLink'

const operator = useOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">
      This English text is a convenience translation. The German version is the legally binding one.
      <a class="text-accent-text hover:underline" href="/de/imprint" lang="de" hreflang="de"
        >View the German version</a
      >
    </p>

    <!-- The operator comes from the deployment. The prerendered page carries the
         tokens the Go frontend fills at start, and the browser reads the meta
         tag. This line is for a page that has neither, such as one from the Vite
         dev server, and names nobody. -->
    <p v-if="!operator" role="status">
      The details of the operator of this website are added when the page loads and are not
      available right now. Please reload the page with JavaScript enabled.
    </p>

    <template v-else>
      <section class="flex flex-col gap-3">
        <p>
          {{ operator.name }}<br />
          {{ operator.street }}<br />
          {{ operator.postalCode }} {{ operator.city
          }}<OperatorLine v-slot="{ value }" field="country" :operator="operator"
            >, {{ value }}</OperatorLine
          >
        </p>
        <OperatorLine v-slot="{ value }" field="representative" :operator="operator">
          <p>Represented by: {{ value }}</p>
        </OperatorLine>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Contact</h2>
        <p>
          <OperatorLine v-slot="{ value }" field="phone" :operator="operator">
            Phone: <OperatorLink kind="tel" :value="value" /><br />
          </OperatorLine>
          Email: <OperatorLink kind="mail" :value="operator.email" />
        </p>
      </section>

      <OperatorLine v-slot="{ value }" field="register" :operator="operator">
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">Register entry</h2>
          <p>{{ value }}</p>
        </section>
      </OperatorLine>

      <OperatorLine v-slot="{ value }" field="vatId" :operator="operator">
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">VAT ID</h2>
          <p>VAT identification number per Section 27a of the German VAT Act: {{ value }}</p>
        </section>
      </OperatorLine>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">
          Editorially responsible under Section 18(2) of the German Interstate Media Treaty (MStV)
        </h2>
        <p>
          {{ operator.contentResponsible ?? operator.name }}<br />
          {{ operator.street }}<br />
          {{ operator.postalCode }} {{ operator.city
          }}<OperatorLine v-slot="{ value }" field="country" :operator="operator"
            >, {{ value }}</OperatorLine
          >
        </p>
      </section>
    </template>
  </div>
</template>
