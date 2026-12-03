<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { createClient, GovueContactForm, GovuePage, legalPath } from '@ostendorf-cloud/govue'

import { isLocale } from '../i18n'
import { OPERATOR } from '../legal/operator'

// The contact form is govue's. It asks the site's API for a proof of work
// challenge, solves it in a worker served from this origin and posts the
// message to /api/v1/contact. The site adds the consent text, the privacy
// link and the note for a visitor without JavaScript. The failure texts
// (a refused send, a mail the server could not deliver) are govue's.
//
// The form is stateless: the client sends no cookie (credentials omit) and no
// CSRF token, as GovueContactForm asks of its caller.
const { t, locale } = useI18n()
const client = createClient({ credentials: 'omit' })
const privacyHref = computed(() =>
  legalPath('privacy', isLocale(locale.value) ? locale.value : 'de'),
)
</script>

<template>
  <GovuePage :title="t('contact.heading')">
    <div class="flex flex-col gap-3">
      <GovueContactForm
        :client="client"
        :privacy-href="privacyHref"
        require-consent
        :consent-label="t('contact.consent')"
        :heading-level="2"
      >
        <template #title>{{ t('contact.formTitle') }}</template>
      </GovueContactForm>
      <!-- The prerendered page is the form without a solver. The proof of
           work starts on focus, so without JavaScript no message can go out,
           and the note says where to write instead. -->
      <noscript>
        <p class="text-sm text-text-muted">
          {{ t('contact.noscript', { email: OPERATOR.email }) }}
        </p>
      </noscript>
    </div>
  </GovuePage>
</template>
