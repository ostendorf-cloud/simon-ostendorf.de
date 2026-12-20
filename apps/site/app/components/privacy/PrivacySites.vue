<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
import type { Component } from 'vue'
import { privacySites } from '../../../shared/sites'

// One section for each other site of the owner, in the order of shared/sites.ts. The component of a
// site is the file sites/<id>.vue. The files are found at build time, so Nuxt cannot miss one.
const { t } = useI18n()
const files = import.meta.glob<{ default: Component }>('./sites/*.vue', { eager: true })
const sections = privacySites.map((site) => {
  const view = files[`./sites/${site.id}.vue`]?.default
  if (!view)
    throw new Error(`The section of ${site.id} has no file: app/components/privacy/sites/${site.id}.vue`)
  return { ...site, view }
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <section id="other-sites" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">{{ t('privacy.sites.title') }}</h2>
      <p>{{ t('privacy.sites.intro') }}</p>
      <ul class="flex list-disc flex-col gap-1 pl-6">
        <li v-for="site in sections" :key="site.id">
          <a :href="`#site-${site.id}`" class="text-primary hover:underline">{{ site.name }}</a>
        </li>
      </ul>
    </section>
    <component :is="site.view" v-for="site in sections" :key="site.id" />
  </div>
</template>
