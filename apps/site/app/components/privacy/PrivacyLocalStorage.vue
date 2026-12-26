<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="local-storage" class="flex flex-col gap-3">
      <!-- legal-change: local-storage-heading -->
      <h2 class="text-xl font-semibold">
        Lokaler Speicher (Farbdarstellung und Sprache) und Sitzungsspeicher
      </h2>
      <!-- legal-change: local-storage-color-scheme -->
      <p>
        Wenn Sie über den Schalter in der Kopfzeile die helle oder die dunkle Farbdarstellung wählen,
        speichert Ihr Browser diese Wahl im lokalen Speicher (localStorage) auf Ihrem Gerät, unter dem
        Schlüssel „ui-color-mode“. Wenn Sie danach „System“ wählen, löscht Ihr Browser diesen Eintrag.
        <!-- legal-change: local-storage -->
        Wenn Sie über den Schalter in der Kopfzeile die Sprache wählen, speichert Ihr Browser diese Wahl unter
        dem Schlüssel „simon-ostendorf-locale“. Beim nächsten Besuch liest Ihr Browser die Wahl dort wieder
        aus. Die Wahl wird nicht an unseren Server gesendet. Sie können sie in den Einstellungen Ihres
        Browsers löschen.
      </p>
      <!-- legal-change: local-storage-session -->
      <p>
        Außerdem speichert Ihr Browser technische Angaben im Sitzungsspeicher (sessionStorage) auf Ihrem
        Gerät. Unter dem Schlüssel „vue-router:scroll“ stehen die Adressen der Seiten dieser Website, die Sie
        in diesem Tab verlassen haben, und die Stelle, bis zu der Sie dort gescrollt hatten. Wenn Sie
        zurückgehen, zeigt Ihr Browser wieder diese Stelle. Der Eintrag wird schon beim ersten Aufruf
        angelegt, dann noch ohne Inhalt. Wenn beim Klick auf einen Link ein Skript der Seite nicht geladen
        werden kann oder inzwischen eine neue Version der Website erschienen ist, lädt die Website die Seite
        neu. Dabei speichert Ihr Browser unter dem Schlüssel „nuxt:reload“ die Adresse der Zielseite und einen
        Ablaufzeitpunkt, damit die Seite nicht mehrfach hintereinander neu lädt, und unter dem Schlüssel
        „nuxt:reload:state“ die aktuelle Sprache und Farbdarstellung. Die Angaben im Sitzungsspeicher werden
        nicht an unseren Server gesendet. Sie gelten nur für den Tab, und Ihr Browser löscht sie, wenn Sie den
        Tab schließen.
      </p>
      <!-- legal-change: local-storage -->
      <p>
        Darüber hinaus speichern wir keine weiteren Informationen in Ihrem Endgerät, greifen nicht auf dort
        gespeicherte Informationen zu und setzen auch kein Device-Fingerprinting im Browser ein.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="local-storage" class="flex flex-col gap-3">
      <!-- legal-change: local-storage-heading -->
      <h2 class="text-xl font-semibold">Local storage (color scheme and language) and session storage</h2>
      <!-- legal-change: local-storage-color-scheme -->
      <p>
        If you choose the light or the dark color scheme with the switch in the header, your browser stores
        this choice in its local storage (localStorage) on your device, under the key "ui-color-mode". If you
        then choose "System", your browser deletes this entry.
        <!-- legal-change: local-storage -->
        If you choose the language with the switch in the header, your browser stores this choice under the
        key "simon-ostendorf-locale". On your next visit your browser reads the choice from there. The choice
        is not sent to our server. You can delete it in the settings of your browser.
      </p>
      <!-- legal-change: local-storage-session -->
      <p>
        Your browser also stores technical data in its session storage (sessionStorage) on your device. The
        key "vue-router:scroll" holds the addresses of the pages of this website that you left in this tab,
        and the position you had scrolled to there. When you go back, your browser shows that position again.
        The entry is created on the first visit, still without content. If a script of the page cannot be
        loaded when you click a link, or a new version of the website has been released in the meantime, the
        website reloads the page. Your browser then stores the address of the target page and an expiry time
        under the key "nuxt:reload", so that the page does not reload several times in a row, and the current
        language and color scheme under the key "nuxt:reload:state". The data in the session storage is not
        sent to our server. It applies only to the tab, and your browser deletes it when you close the tab.
      </p>
      <!-- legal-change: local-storage -->
      <p>
        Beyond this, we store no further information on your device, do not access information stored there
        and use no device fingerprinting in the browser.
      </p>
    </section>
  </div>
</template>
