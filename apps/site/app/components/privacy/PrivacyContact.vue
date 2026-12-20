<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="contact-by-email" class="flex flex-col gap-3">
      <!-- legal-change: contact-form-removed -->
      <h2 class="text-xl font-semibold">Anfrage per E-Mail oder Telefon</h2>
      <p>
        Wenn Sie uns per E-Mail oder Telefon kontaktieren, wird Ihre Anfrage inklusive aller daraus
        hervorgehenden personenbezogenen Daten (Name, Telefonnummer, Anfrage) zum Zwecke der Bearbeitung Ihres
        Anliegens bei uns gespeichert und verarbeitet. Diese Daten geben wir nicht ohne Ihre Einwilligung
        weiter.
      </p>
      <p>
        Die Verarbeitung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO, sofern Ihre
        Anfrage mit der Erfüllung eines Vertrags zusammenhängt oder zur Durchführung vorvertraglicher
        Maßnahmen erforderlich ist. In allen übrigen Fällen beruht die Verarbeitung auf unserem berechtigten
        Interesse an der effektiven Bearbeitung der an uns gerichteten Anfragen (Art. 6 Abs. 1 lit. f DSGVO)
        oder auf Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) sofern diese abgefragt wurde; die
        Einwilligung ist jederzeit widerrufbar.
      </p>
      <p>
        Die von Ihnen an uns per Kontaktanfragen übersandten Daten verbleiben bei uns, bis Sie uns zur
        Löschung auffordern, Ihre Einwilligung zur Speicherung widerrufen oder der Zweck für die
        Datenspeicherung entfällt (z. B. nach abgeschlossener Bearbeitung Ihres Anliegens). Zwingende
        gesetzliche Bestimmungen – insbesondere gesetzliche Aufbewahrungsfristen – bleiben unberührt.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="contact-by-email" class="flex flex-col gap-3">
      <!-- legal-change: contact-form-removed -->
      <h2 class="text-xl font-semibold">Inquiry by email or phone</h2>
      <p>
        If you contact us by email or phone, your inquiry, including all personal data arising from it (name,
        phone number, inquiry), is stored and processed by us for the purpose of handling your matter. We do
        not pass on this data without your consent.
      </p>
      <p>
        Processing of this data is carried out on the basis of Art. 6(1)(b) GDPR, where your inquiry relates
        to the performance of a contract or is necessary to carry out pre-contractual measures. In all other
        cases, processing is based on our legitimate interest in the effective handling of inquiries addressed
        to us (Art. 6(1)(f) GDPR), or on your consent (Art. 6(1)(a) GDPR) where this has been requested;
        consent can be withdrawn at any time.
      </p>
      <p>
        The data you send to us in inquiries remains with us until you ask us to delete it, withdraw your
        consent to its storage, or the purpose for storing the data no longer applies (for example, after your
        matter has been fully handled). Mandatory statutory provisions, in particular statutory retention
        periods, remain unaffected.
      </p>
    </section>
  </div>
</template>
