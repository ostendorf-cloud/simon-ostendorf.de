<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The frame of a legal page: the heading, the note that the German text is binding and the text.
defineProps<{ title: string }>()
const { t, locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
</script>

<template>
  <div class="legal-text mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12 sm:px-6">
    <div class="flex flex-col gap-3">
      <p class="text-sm font-medium text-muted-foreground">{{ t('legal.eyebrow') }}</p>
      <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{{ title }}</h1>
      <p v-if="locale === 'de-DE'" class="text-muted-foreground">{{ t('legal.binding') }}</p>
      <p v-else class="text-muted-foreground">
        {{ t('legal.translation') }}
        <NuxtLink
          :to="switchLocalePath('de-DE')"
          class="text-primary hover:underline"
          lang="de-DE"
          hreflang="de-DE"
          >{{ t('legal.viewGerman') }}</NuxtLink
        >
      </p>
    </div>
    <div class="flex flex-col gap-8">
      <slot />
    </div>
  </div>
</template>
