<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The imprint. The text is German and English. The German text is the binding one.
const { t } = useI18n()
usePageHead('/imprint', { title: 'imprint.meta.title', description: 'imprint.meta.description' })
</script>

<template>
  <LegalPage :title="t('imprint.title')">
    <LegalOperator kind="imprint" />
  </LegalPage>
</template>
