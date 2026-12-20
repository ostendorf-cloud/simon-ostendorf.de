<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
import { placeholder } from '../../shared/operator'

// The home page: who this is, and the two ways on. Plain links to the sibling sites: nothing is
// requested from them until a visitor follows one.
const { t } = useI18n()
usePageHead('', { title: 'home.meta.title', description: 'home.meta.description' })

// The address of the operator: a placeholder that the file server fills when the container starts.
const contactEmail = placeholder('email')

const ways = [
  { key: 'dev', href: 'https://ostendorf.dev' },
  { key: 'tech', href: 'https://ostendorf.tech' },
] as const
</script>

<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-16 sm:px-6">
    <div class="flex flex-col gap-4">
      <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('home.heading') }}</h1>
      <p class="max-w-prose text-lg text-muted-foreground">{{ t('home.lead') }}</p>
    </div>
    <ul class="grid gap-6 sm:grid-cols-2" data-testid="ways">
      <li v-for="way in ways" :key="way.key">
        <UiCard class="h-full">
          <UiCardHeader>
            <h2 data-slot="card-title" class="leading-none font-semibold">
              {{ t(`home.ways.${way.key}.title`) }}
            </h2>
            <UiCardDescription>{{ t(`home.ways.${way.key}.text`) }}</UiCardDescription>
          </UiCardHeader>
          <UiCardFooter>
            <UiButton as-child variant="outline">
              <a :href="way.href" rel="noopener">{{ t(`home.ways.${way.key}.link`) }}</a>
            </UiButton>
          </UiCardFooter>
        </UiCard>
      </li>
    </ul>
    <p>
      <a :href="`mailto:${contactEmail}`" class="text-primary hover:underline" data-testid="contact">{{
        t('home.contact')
      }}</a>
    </p>
  </div>
</template>
