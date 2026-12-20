<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="hosting" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Hosting auf eigener Hardware</h2>
      <p>
        Wir hosten die Inhalte unserer Website selbst. Die Website wird auf eigener Hardware in Deutschland
        betrieben. Einen Hosting-Anbieter und einen Auftragsverarbeiter für das Hosting gibt es nicht; die
        beim Besuch der Website anfallenden Daten (siehe „Server-Log-Dateien“) werden auf dieser Hardware
        verarbeitet.
      </p>
      <p>
        Der Betrieb erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein berechtigtes Interesse
        an einer möglichst zuverlässigen und datensparsamen Darstellung unserer Website.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="hosting" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Hosting on our own hardware</h2>
      <p>
        We host the content of our website ourselves. The website is operated on our own hardware in Germany.
        There is no hosting provider and no processor for hosting; the data generated when the website is
        visited (see "Server log files") is processed on this hardware.
      </p>
      <p>
        This is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in presenting our
        website as reliably and economically, in terms of data, as possible.
      </p>
    </section>
  </div>
</template>
