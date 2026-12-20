<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
const { t } = useI18n()
const links = useSiteLinks()
const localePath = useLocalePath()
const year = new Date().getFullYear()

const linkClass =
  'rounded-sm underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none'

// The imprint and the privacy policy are the pages of this site. The footer reads their addresses
// from the settings, like the footer of every other site of the owner. A link shows when the
// settings of the running image name it, and it is absent otherwise.
const legal = computed(() =>
  [
    { href: links.value.imprint, label: t('footer.imprint') },
    { href: links.value.privacy, label: t('footer.privacy') },
  ].filter((item): item is { href: string; label: string } => item.href !== null),
)
// The nav stays while one of its links is set. The file server reads this attribute.
const legalSettings = computed(() => legal.value.map((item) => item.href).join(' '))
</script>

<template>
  <footer class="border-t px-4 py-10 sm:px-6">
    <div class="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
      <p class="text-sm text-muted-foreground">{{ t('footer.copyright', { year }) }}</p>
      <div class="flex flex-col gap-3 sm:items-end">
        <ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <li>
            <NuxtLink :class="linkClass" :to="localePath('/cv')">{{ t('footer.cv') }}</NuxtLink>
          </li>
          <li v-if="links.repository" :data-ss-any="links.repository">
            <a :class="linkClass" :href="links.repository">{{ t('footer.repository') }}</a>
          </li>
        </ul>
        <nav v-if="legal.length > 0" :data-ss-any="legalSettings" :aria-label="t('footer.legalLabel')">
          <ul class="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li v-for="item in legal" :key="item.href" :data-ss-any="item.href">
              <a :class="linkClass" :href="item.href">{{ item.label }}</a>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  </footer>
</template>
