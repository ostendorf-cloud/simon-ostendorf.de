<script setup lang="ts">
import { telHref, useOperator } from './operator'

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

    <!-- The operator comes from the deployment and is read after the mount, so
         a visitor without JavaScript sees this note and no address. -->
    <noscript>
      <p class="text-text-muted">
        The details of the provider appear only with JavaScript. Please enable JavaScript.
      </p>
    </noscript>

    <section v-if="operator" class="flex flex-col gap-3">
      <p>
        {{ operator.name }}<br />
        {{ operator.street }}<br />
        {{ operator.postalCode }} {{ operator.city
        }}<template v-if="operator.country">, {{ operator.country }}</template>
      </p>
    </section>

    <section v-if="operator" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">Contact</h2>
      <p>
        <template v-if="operator.phone">
          Phone:
          <a class="text-accent-text hover:underline" :href="telHref(operator.phone)">{{
            operator.phone
          }}</a><br />
        </template>
        Email:
        <a class="text-accent-text hover:underline" :href="`mailto:${operator.email}`">{{
          operator.email
        }}</a>
      </p>
    </section>

    <section v-if="operator?.vatId" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">VAT ID</h2>
      <p>VAT identification number per Section 27a of the German VAT Act: {{ operator.vatId }}</p>
    </section>

    <section v-if="operator" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold text-text">
        Editorially responsible under Section 18(2) of the German Interstate Media Treaty (MStV)
      </h2>
      <p>
        {{ operator.name }}<br />
        {{ operator.street }}<br />
        {{ operator.postalCode }} {{ operator.city
        }}<template v-if="operator.country">, {{ operator.country }}</template>
      </p>
    </section>
  </div>
</template>
