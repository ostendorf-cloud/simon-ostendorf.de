<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="tls" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">SSL- bzw. TLS-Verschlüsselung</h2>
      <p>
        Diese Seite nutzt aus Sicherheitsgründen und zum Schutz der Übertragung, etwa der Anfragen Ihres
        Browsers an uns, eine SSL- bzw. TLS-Verschlüsselung. Eine verschlüsselte Verbindung erkennen Sie
        daran, dass die Adresszeile des Browsers von „http://“ auf „https://“ wechselt und an dem
        Schloss-Symbol in Ihrer Browserzeile.
      </p>
      <p>
        Wenn die SSL- bzw. TLS-Verschlüsselung aktiviert ist, können die Daten, die Sie an uns übermitteln,
        nicht von Dritten mitgelesen werden.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="tls" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">SSL or TLS encryption</h2>
      <p>
        For security reasons and to protect the transmission, such as the requests your browser sends to us,
        this site uses SSL or TLS encryption. You can recognize an encrypted connection by the fact that the
        browser's address bar changes from "http://" to "https://" and by the lock symbol in your browser bar.
      </p>
      <p>
        When SSL or TLS encryption is activated, the data you transmit to us cannot be read by third parties.
      </p>
    </section>
  </div>
</template>
