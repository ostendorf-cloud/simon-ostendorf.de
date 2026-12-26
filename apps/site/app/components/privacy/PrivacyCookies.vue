<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="cookies" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Cookies</h2>
      <!-- legal-change: cookies-language -->
      <p>
        Diese Website setzt keine Cookies. Wir zeigen deshalb kein Cookie-Banner an. Auch die Sprache wird
        nicht in einem Cookie gespeichert: Sie ergibt sich aus der Adresse der Seite.
        <!-- legal-change: cookies-cv -->
        Nur wenn Sie die Startadresse oder die Adressen des Lebenslaufs, des Impressums und der
        Datenschutzerklärung ohne Sprachangabe aufrufen (/cv, /imprint und /privacy), liest ein Skript in
        Ihrem Browser Ihre gespeicherte Sprachwahl (siehe „Lokaler Speicher“) und die Spracheinstellung Ihres
        Browsers, um Sie in die passende Sprache zu leiten. Das Ergebnis wird weder an unseren Server gesendet
        noch gespeichert.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="cookies" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Cookies</h2>
      <!-- legal-change: cookies-language -->
      <p>
        This website sets no cookies. We therefore show no cookie banner. The language is not stored in a
        cookie either: it follows from the address of the page.
        <!-- legal-change: cookies-cv -->
        Only if you open the home address or the addresses of the CV, the imprint and the privacy policy
        without a language (/cv, /imprint and /privacy), a script in your browser reads your stored language
        choice (see "Local storage") and the language setting of your browser to send you to the matching
        language. The result is neither sent to our server nor stored.
      </p>
    </section>
  </div>
</template>
