<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="local-storage" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Lokaler Speicher (Farbdarstellung und Sprache)</h2>
      <!-- legal-change: local-storage -->
      <p>
        Wenn Sie über den Schalter in der Kopfzeile die Farbdarstellung wählen (hell, dunkel oder wie das
        System), speichert Ihr Browser diese Wahl im lokalen Speicher (localStorage) auf Ihrem Gerät, unter
        dem Schlüssel „ui-color-mode“. Wenn Sie über den Schalter in der Kopfzeile die Sprache wählen,
        speichert Ihr Browser diese Wahl unter dem Schlüssel „simon-ostendorf-locale“. Beim nächsten Besuch
        liest Ihr Browser die Wahl dort wieder aus. Die Wahl wird nicht an unseren Server gesendet. Sie können
        sie in den Einstellungen Ihres Browsers löschen. Darüber hinaus speichern wir keine weiteren
        Informationen in Ihrem Endgerät, greifen nicht auf dort gespeicherte Informationen zu und setzen auch
        kein Device-Fingerprinting im Browser ein.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="local-storage" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Local storage (color scheme and language)</h2>
      <!-- legal-change: local-storage -->
      <p>
        If you choose the color scheme with the switch in the header (light, dark or like the system), your
        browser stores this choice in its local storage (localStorage) on your device, under the key
        "ui-color-mode". If you choose the language with the switch in the header, your browser stores this
        choice under the key "simon-ostendorf-locale". On your next visit your browser reads the choice from
        there. The choice is not sent to our server. You can delete it in the settings of your browser. Beyond
        this, we store no further information on your device, do not access information stored there and use
        no device fingerprinting in the browser.
      </p>
    </section>
  </div>
</template>
