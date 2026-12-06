<script setup lang="ts">
import { telHref, useOperator } from './operator'

const operator = useOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">Rechtlich verbindlich ist die deutsche Fassung.</p>

    <!-- The operator comes from the deployment and is read after the mount. The
         prerendered page, and a page the Go frontend never served, carries this
         line and names nobody. -->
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
        <p v-if="operator.representative">Vertreten durch: {{ operator.representative }}</p>
      </section>

      <section class="flex flex-col gap-3">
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

      <section v-if="operator.register" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Registereintrag</h2>
        <p>{{ operator.register }}</p>
      </section>

      <section v-if="operator.vatId" class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold text-text">Umsatzsteuer-ID</h2>
        <p>
          Umsatzsteuer-Identifikationsnummer gemäß §27a Umsatzsteuergesetz: {{ operator.vatId }}
        </p>
      </section>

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
