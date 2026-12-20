<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The privacy policy of this site and of the other sites of the owner. One component for each
// section, in app/components/privacy. The sections of the other sites are listed in shared/sites.ts.
const { t } = useI18n()
usePageHead('/privacy', { title: 'privacy.meta.title', description: 'privacy.meta.description' })
</script>

<template>
  <LegalPage :title="t('privacy.title')">
    <PrivacyOverview />
    <PrivacyHosting />
    <PrivacyController />
    <PrivacyRights />
    <PrivacyTls />
    <PrivacyCookies />
    <PrivacyLocalStorage />
    <PrivacyServerLogs />
    <PrivacyContact />
    <PrivacyOtherSites />
    <PrivacySites />
  </LegalPage>
</template>
