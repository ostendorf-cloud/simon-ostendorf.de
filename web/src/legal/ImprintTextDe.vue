<script setup lang="ts">
import { telHref, useOperator } from './operator'

const operator = useOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">Rechtlich verbindlich ist die deutsche Fassung.</p>

    <!-- The operator comes from the deployment and is read after the mount, so
         a visitor without JavaScript sees this note and no address. -->
    <noscript>
      <p class="text-text-muted">
        Die Angaben zum Anbieter erscheinen nur mit JavaScript. Bitte aktivieren Sie JavaScript.
      </p>
    </noscript>

    <section v-if="operator" class="flex flex-col gap-3">
      <p>
        {{ operator.name }}<br />
        {{ operator.street }}<br />
        {{ operator.postalCode }} {{ operator.city }}
      </p>
    </section>

    <section v-if="operator" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">Kontakt</h2>
      <p>
        <template v-if="operator.phone">
          Telefon:
          <a class="text-accent-text hover:underline" :href="telHref(operator.phone)">{{
            operator.phone
          }}</a><br />
        </template>
        E-Mail:
        <a class="text-accent-text hover:underline" :href="`mailto:${operator.email}`">{{
          operator.email
        }}</a>
      </p>
    </section>

    <section v-if="operator?.vatId" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">Umsatzsteuer-ID</h2>
      <p>Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz: {{ operator.vatId }}</p>
    </section>

    <section v-if="operator" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">
        Redaktionell verantwortlich nach § 18 Abs. 2 MStV
      </h2>
      <p>
        {{ operator.name }}<br />
        {{ operator.street }}<br />
        {{ operator.postalCode }} {{ operator.city }}
      </p>
    </section>
  </div>
</template>
