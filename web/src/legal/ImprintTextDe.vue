<script setup lang="ts">
import { useOperator } from './operator'
import OperatorLine from './OperatorLine'
import OperatorLink from './OperatorLink'

const operator = useOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">Rechtlich verbindlich ist die deutsche Fassung.</p>

    <!-- The operator comes from the deployment. The prerendered page carries the
         tokens the Go frontend fills at start, and the browser reads the meta
         tag. This line is for a page that has neither, such as one from the Vite
         dev server, and names nobody. -->
    <p v-if="!operator" role="status">
      Die Angaben zum Betreiber dieser Website werden beim Laden der Seite eingefügt und sind gerade
      nicht verfügbar. Bitte laden Sie die Seite mit aktiviertem JavaScript neu.
    </p>

    <template v-else>
      <section class="flex flex-col gap-3">
        <p>
          {{ operator.name }}<br />
          {{ operator.street }}<br />
          {{ operator.postalCode }} {{ operator.city }}
        </p>
        <OperatorLine v-slot="{ value }" field="representative" :operator="operator">
          <p>Vertreten durch: {{ value }}</p>
        </OperatorLine>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Kontakt</h2>
        <p>
          <OperatorLine v-slot="{ value }" field="phone" :operator="operator">
            Telefon: <OperatorLink kind="tel" :value="value" /><br />
          </OperatorLine>
          E-Mail: <OperatorLink kind="mail" :value="operator.email" />
        </p>
      </section>

      <OperatorLine v-slot="{ value }" field="register" :operator="operator">
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">Registereintrag</h2>
          <p>{{ value }}</p>
        </section>
      </OperatorLine>

      <OperatorLine v-slot="{ value }" field="vatId" :operator="operator">
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold text-text">Umsatzsteuer-ID</h2>
          <p>Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz: {{ value }}</p>
        </section>
      </OperatorLine>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">
          Redaktionell verantwortlich nach § 18 Abs. 2 MStV
        </h2>
        <p>
          {{ operator.contentResponsible ?? operator.name }}<br />
          {{ operator.street }}<br />
          {{ operator.postalCode }} {{ operator.city }}
        </p>
      </section>
    </template>
  </div>
</template>
