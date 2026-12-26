<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { operatorPlaceholders } from '#ui/operator'

const { t, locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
usePageHead('/imprint', { title: 'imprint.meta.title', description: 'imprint.meta.description' })
</script>

<template>
  <CustomLegalPage
    class="legal-text"
    :title="t('imprint.title')"
    :locale="locale"
    :operator="operatorPlaceholders"
    :missing-label="t('legal.missing')"
    :german-to="switchLocalePath('de-DE')"
  >
    <CustomLegalOperator kind="imprint" :locale="locale" :operator="operatorPlaceholders" />
  </CustomLegalPage>
</template>
