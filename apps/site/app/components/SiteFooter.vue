<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
const { t } = useI18n()
const settings = useSiteSettings()
const localePath = useLocalePath()
const year = new Date().getFullYear()
</script>

<template>
  <CustomSiteFooter
    :copyright="t('footer.copyright', { year })"
    :links="[{ to: localePath('/cv'), label: t('footer.cv') }]"
    :repository-url="settings.repositoryUrl"
    :imprint-url="settings.imprintUrl"
    :privacy-url="settings.privacyUrl"
    :repository-label="t('footer.repository')"
    :docs-label="t('footer.docs')"
    :imprint-label="t('footer.imprint')"
    :privacy-label="t('footer.privacy')"
    :links-label="t('footer.linksLabel')"
    :legal-label="t('footer.legalLabel')"
  />
</template>
