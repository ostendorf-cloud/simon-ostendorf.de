<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
import { operatorHtml, type Kind } from '../../shared/operator'

// The operator of the site, in the imprint and in the section of the controller. The file server
// fills it when the container starts.
const props = defineProps<{ kind: Kind }>()
const { locale } = useI18n()
const html = computed(() => operatorHtml(props.kind, locale.value === 'en-US' ? 'en-US' : 'de-DE'))
</script>

<template>
  <RawHtml :html="html" />
</template>
