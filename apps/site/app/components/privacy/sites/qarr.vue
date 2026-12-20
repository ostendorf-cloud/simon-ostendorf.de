<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="site-qarr" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">qarr</h2>
      <!-- legal-change: site-qarr -->
      <p>Dieser Abschnitt gilt für die Website qarr. Er ergänzt die allgemeinen Abschnitte oben.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Eingaben im QR-Code-Generator</h3>
        <p>
          Der Inhalt eines QR-Codes wird in Ihrem Browser berechnet und gezeichnet. Er wird nicht an den
          Server gesendet. Die Seite fragt dafür keinen Server an.
        </p>
        <p>
          Die Seite fragt ihren eigenen Server nur nach der Liste der Logos, die er anbietet, und nach einem
          Logo, das Sie aus dieser Liste wählen. Diese Anfragen enthalten weder Ihren Text noch Ihre Farben
          oder ein Logo von Ihnen. Ein Logo von Ihrem Gerät wird nie gesendet. Der Server liest die
          angebotenen Logos aus einem Ordner oder aus einem S3-kompatiblen Speicher, den der Betreiber
          einrichtet. Dorthin gelangt nur der Dateiname eines Logos aus der Liste, keine Angabe von Ihnen. Die
          Anfragen an unseren Server erscheinen wie jeder Seitenaufruf in den Log-Dateien (siehe
          „Server-Log-Dateien“).
        </p>
        <p>
          Die Adresse der Seite trägt Text, Farben und Form des Codes in dem Teil nach dem #. Ein Browser
          sendet diesen Teil nie an einen Server. Er bleibt in Ihrem Browser, auch im Verlauf. Die Adresse ist
          nur so privat wie der Ort, an den Sie sie einfügen. Ein Logo, das Sie hinzufügen, bleibt in diesem
          Browser und steht nie in der Adresse.
        </p>
        <p>
          Das gilt auch für die geführten Formulare für WLAN, Kontakt, Termin, Telefonnummer und
          SEPA-Überweisung. Was Sie dort eingeben, etwa ein WLAN-Passwort oder eine IBAN, wird im Browser zu
          dem Text des Codes zusammengesetzt. Es wird nicht an den Server gesendet. Die Angaben sind Teil der
          Adresse, im Klartext nach dem #. Eine kopierte Adresse und der Verlauf des Browsers enthalten sie
          daher. Wer die Adresse hat, kann sie lesen.
        </p>
        <p>
          Auch die Erzeugung vieler Codes aus einer CSV-Datei läuft in Ihrem Browser. Die Datei wird dort
          gelesen, nicht an den Server gesendet und nirgends gespeichert. Das Ergebnis, ein Archiv mit
          PNG-Dateien oder ein PDF-Bogen, schreibt die Seite als Datei auf Ihr Gerät. Diese Datei liegt dann
          in Ihrer Verantwortung.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Lokaler Speicher (Sprache und Vorlagen)</h3>
        <p>
          Wenn Sie mit der Sprachauswahl die Sprache wechseln, speichert Ihr Browser den Sprachcode (de oder
          en) im lokalen Speicher (localStorage) auf Ihrem Gerät, unter dem Schlüssel govue-language. Diese
          Seiten lesen den Wert nicht aus. Die Sprache ergibt sich aus der Adresse. Der Sprachcode wird nicht
          an den Server gesendet. Sie können ihn in den Einstellungen Ihres Browsers löschen.
        </p>
        <p>
          Wenn Sie eine Vorlage speichern, legt die Seite im lokalen Speicher Ihres Browsers unter den
          Schlüsseln qarr.templates und qarr.template-logo.* den Namen, die Farben, die Form und ein Logo der
          Vorlage ab. Ein Logo wird dabei als Bilddaten gespeichert, höchstens 256 mal 256 Pixel groß.
          Vorlagen werden nie an den Server gesendet und verlassen den Browser nicht. Sie löschen eine Vorlage
          mit der Schaltfläche Löschen in der Seite, alle Vorlagen mit dem Löschen der Website-Daten in den
          Einstellungen Ihres Browsers. Die Schaltfläche Vorlagen exportieren schreibt eine Datei auf Ihr
          Gerät. Diese Datei enthält die Vorlagen, auch die Logos. Sie liegt dann in Ihrer Verantwortung.
        </p>
        <p>
          Darüber hinaus speichern wir keine weiteren Informationen in Ihrem Endgerät und setzen kein
          Device-Fingerprinting im Browser ein.
        </p>
      </div>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="site-qarr" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">qarr</h2>
      <!-- legal-change: site-qarr -->
      <p>This section applies to the website qarr. It adds to the general sections above.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Entries in the QR code generator</h3>
        <p>
          The content of a QR code is computed and drawn in your browser. It is not sent to the server. The
          page makes no request to a server for it.
        </p>
        <p>
          The page asks its own server only for the list of logos it offers and for a logo you pick from that
          list. Those requests carry neither your text nor your colors nor a logo of yours. A logo from your
          device is never sent. The server reads the logos it offers from a folder or from an S3 compatible
          store that the operator sets up. Only the file name of a logo from the list reaches it, nothing
          about you. The requests to our server appear like any page view in the log files (see "Server log
          files").
        </p>
        <p>
          The address of the page carries the text, colors and shape of the code in the part after the #. A
          browser never sends that part to a server. It stays in your browser, including its history. The
          address is only as private as wherever you paste it. A logo you add stays in this browser and never
          appears in the address.
        </p>
        <p>
          This also holds for the guided forms for WiFi, contact, appointment, telephone number and SEPA
          transfer. What you enter there, such as a WiFi password or an IBAN, is put together into the text of
          the code in your browser. It is not sent to the server. The entries are part of the address, in
          plain text after the #. A copied address and the browser history therefore keep them. Anyone who has
          the address can read them.
        </p>
        <p>
          Making many codes from a CSV file also runs in your browser. The file is read there, not sent to the
          server and not stored anywhere. The result, an archive of PNG files or a PDF sheet, is written by
          the page as a file to your device. That file is then in your hands.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Local storage (language and templates)</h3>
        <p>
          If you change the language with the language switch, your browser stores the language code (de or
          en) in its local storage (localStorage) on your device, under the key govue-language. These pages do
          not read the value. The language comes from the address. The language code is not sent to the
          server. You can delete it in your browser settings.
        </p>
        <p>
          If you save a template, the page stores its name, colors, shape and logo in your browser's local
          storage under the keys qarr.templates and qarr.template-logo.*. A logo is stored as image data, at
          most 256 by 256 pixels. Templates are never sent to the server and do not leave your browser. You
          delete one template with the Delete button on the page, and all of them by clearing the site data in
          your browser settings. The Export templates button writes a file to your device. That file contains
          the templates, including the logos. It is then in your hands.
        </p>
        <p>
          Beyond this, we do not store any further information on your device and do not use device
          fingerprinting in the browser.
        </p>
      </div>
    </section>
  </div>
</template>
