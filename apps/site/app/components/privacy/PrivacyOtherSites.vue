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
      <!-- legal-change: cv-page -->
      <p>
        Der Lebenslauf auf dieser Website ist Teil der Seiten, die wir beim Erstellen der Website schreiben.
        <!-- legal-change: cv-api-host -->
        Beim Aufruf kann Ihr Browser zusätzlich den aktuellen Stand des Lebenslaufs von unserem Server laden
        und prüfen, ob er als PDF bereitsteht. Das PDF selbst lädt er erst, wenn Sie es herunterladen. Diese
        Anfragen gehen nur an unseren Server, unter der Adresse dieser Website oder unter einer eigenen
        Adresse für diese Daten; es gelten die Angaben zu den Server-Log-Dateien. Unser Server holt die Daten
        des Lebenslaufs unabhängig von Ihrem Besuch bei einem eigenen Dienst ab und übermittelt dabei keine
        Daten über Sie. Die Links zu Projekten im Lebenslauf, etwa zu GitHub, sind einfache Links wie oben
        beschrieben.
      </p>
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
      <!-- legal-change: cv-page -->
      <p>
        The CV on this website is part of the pages we write when the website is built.
        <!-- legal-change: cv-api-host -->
        When you open it, your browser may also load the current version of the CV from our server and check
        whether it is available as a PDF. It loads the PDF itself only when you download it. These requests go
        only to our server, at the address of this website or at a separate address for this data; the
        information on server log files applies. Our server fetches the data of the CV from a service of our
        own, independently of your visit, and transmits no data about you in the process. The links to
        projects in the CV, for example to GitHub, are simple links as described above.
      </p>
    </section>
  </div>
</template>
