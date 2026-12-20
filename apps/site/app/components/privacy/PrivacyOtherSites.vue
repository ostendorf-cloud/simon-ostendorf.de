<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="other-links" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Links zu anderen Anbietern</h2>
      <!-- legal-change: other-links -->
      <p>Auf dieser Website verlinken wir auf unsere eigenen Websites ostendorf.dev und ostendorf.tech.</p>
      <p>
        Es handelt sich um einfache Links. Plugins, „Like“-Buttons oder andere Elemente dieser Dienste sind
        auf unserer Website nicht eingebunden, sodass beim Besuch unserer Website keine Daten an diese
        Anbieter übermittelt werden. Erst wenn Sie einen Link anklicken, werden Sie auf die Seite des
        jeweiligen Anbieters weitergeleitet; ab dann gelten dessen Datenschutzbestimmungen.
      </p>
      <p>
        Der Link zur E-Mail-Adresse öffnet die Mailanwendung Ihres Geräts. Dabei werden von dieser Website
        keine Daten übermittelt.
      </p>
      <!-- legal-change: cv-removed -->
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="other-links" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Links to other providers</h2>
      <!-- legal-change: other-links -->
      <p>On this website, we link to our own websites ostendorf.dev and ostendorf.tech.</p>
      <p>
        These are simple links. Plugins, "like" buttons or other elements of these services are not embedded
        on our website, so no data is transmitted to these providers when you visit our website. Only once you
        click on a link are you forwarded to the respective provider's page; from that point, that provider's
        privacy policy applies.
      </p>
      <p>
        The link to the email address opens the mail application of your device. This website transmits no
        data in the process.
      </p>
      <!-- legal-change: cv-removed -->
    </section>
  </div>
</template>
