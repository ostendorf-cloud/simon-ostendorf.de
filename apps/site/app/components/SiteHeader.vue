<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
// The name on the left. On the right: the language control and the color mode control, two separate
// controls of the UI library. On a phone the right side wraps below the name, so nothing scrolls
// sideways.
const localeStorageKey = 'simon-ostendorf-locale'
const { t, locale, locales, setLocale } = useI18n()
const localePath = useLocalePath()

const languages = computed(() =>
  locales.value.map((item) => ({ code: item.code, name: item.name ?? item.code })),
)
const choice = computed({
  get: () => locale.value,
  set: (code: string) => {
    // The choice is kept in the local storage of the browser, so the root addresses lead to it.
    // public/choose-language.js reads the same key.
    try {
      window.localStorage.setItem(localeStorageKey, code)
    } catch {
      // Storage can be blocked. The path still carries the language.
    }
    void setLocale(code as typeof locale.value)
  },
})
</script>

<template>
  <header class="sticky top-0 z-40 border-b bg-background">
    <div
      class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6"
    >
      <NuxtLink
        :to="localePath('/')"
        :aria-label="t('nav.home')"
        class="rounded-md font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {{ t('app.name') }}
      </NuxtLink>
      <nav :aria-label="t('nav.label')" class="ml-auto flex items-center gap-3">
        <CustomLanguageSwitch v-model="choice" :label="t('preferences.language')" :locales="languages" />
        <!-- The page is prerendered and the server does not know the stored choice. The switch renders in the
             browser only, with a placeholder of the same size, so the header does not shift. -->
        <ClientOnly>
          <CustomThemeSwitch
            :label="t('preferences.theme')"
            :light-label="t('theme.light')"
            :dark-label="t('theme.dark')"
            :system-label="t('theme.system')"
          />
          <template #fallback>
            <span class="inline-block h-8 w-[7.75rem]" aria-hidden="true" />
          </template>
        </ClientOnly>
      </nav>
    </div>
  </header>
</template>
