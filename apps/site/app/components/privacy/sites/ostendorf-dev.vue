<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="site-ostendorf-dev" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">ostendorf.dev</h2>
      <!-- legal-change: site-ostendorf-dev -->
      <p>Dieser Abschnitt gilt für die Website ostendorf.dev. Er ergänzt die allgemeinen Abschnitte oben.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Inhalte zu Projekten, Fähigkeiten und Zertifikaten</h3>
        <p>
          Die Inhalte zu Projekten, Fähigkeiten, Werkzeugen und Zertifikaten kann der Server dieser Website
          bei Bedarf von einem eigenen Dienst abrufen, von Server zu Server. Das geschieht nur, wenn wir einen
          solchen Dienst eingerichtet haben. Ist keiner eingerichtet, findet kein Abruf statt, und die Website
          zeigt diese Inhalte nicht.
        </p>
        <p>
          Der Abruf enthält keine Daten über Sie, also weder Ihre IP-Adresse noch Ihren User-Agent, die
          verweisende Adresse oder ein Cookie. Außer den technisch üblichen Bestandteilen einer HTTP-Anfrage
          enthält er nur die gewünschte Sprache und, sobald eine Kopie vorliegt, deren Versionskennung (ETag).
          Nichts davon stammt von Ihnen. Der Dienst sieht die Adresse des Servers dieser Website.
        </p>
        <p>
          Ein Besuch kann einen Abruf auslösen, aber nur, wenn noch keine Kopie vorliegt oder die Kopie
          abgelaufen ist. Eine Kopie bedient alle Besucher. Der Dienst erfährt so, wann eine Anfrage einging,
          nicht, wer sie gestellt hat. Der Server hält die abgerufenen Inhalte im Arbeitsspeicher und
          speichert sie nicht auf einem Datenträger. Antwortet der Dienst nicht, meldet er einen Fehler oder
          sendet er ein unbrauchbares Dokument, zeigt die Website weiter die zuletzt abgerufene Kopie, solange
          eine vorliegt. Ein Neustart verwirft die Kopie. Ihr Browser nimmt dazu keinen Kontakt zu einem
          anderen Server auf: Er lädt die Inhalte von unserer eigenen Domain.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links zu anderen Anbietern</h3>
        <p>
          Auf der Startseite verlinken wir auf unsere Profile bei GitHub und LinkedIn sowie auf die Website
          von Stackmeister. Die Seiten zu einzelnen Projekten können Links zu deren Quellcode-Repositorys und
          Veröffentlichungen enthalten. Die Anschriften dieser Anbieter finden Sie in den jeweiligen
          Datenschutzhinweisen.
        </p>
        <p>
          Es handelt sich um einfache Links. Plugins, „Like“-Buttons oder andere Elemente dieser Dienste sind
          auf unserer Website nicht eingebunden, sodass beim Besuch unserer Website keine Daten an diese
          Anbieter übermittelt werden. Erst wenn Sie einen Link anklicken, werden Sie auf die Seite des
          jeweiligen Anbieters weitergeleitet; ab dann gelten dessen Datenschutzbestimmungen.
        </p>
        <p>
          Der Link zur E-Mail-Adresse und der Link zur Telefonnummer öffnen die Mail- bzw. Telefonanwendung
          Ihres Geräts. Dabei werden von dieser Website keine Daten übermittelt.
        </p>
      </div>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="site-ostendorf-dev" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">ostendorf.dev</h2>
      <!-- legal-change: site-ostendorf-dev -->
      <p>This section applies to the website ostendorf.dev. It adds to the general sections above.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Content on projects, skills and certificates</h3>
        <p>
          The server of this site can load the content on projects, skills, tools and certificates from a
          service of our own when needed, from server to server. This happens only if we have set up such a
          service. If none is set up, no call is made and the site does not show this content.
        </p>
        <p>
          The call carries no data about you, so neither your IP address nor your user agent, the referring
          address or a cookie. Besides the technically usual parts of an HTTP request, it carries only the
          requested language and, once a copy exists, the version tag (ETag) of that copy. None of it comes
          from you. The service sees the address of this site's server.
        </p>
        <p>
          A visit can trigger a call, but only when no copy exists yet or the copy has expired. One copy
          serves every visitor. The service learns when a request came in, not who made it. The server keeps
          the loaded content in memory and does not write it to a storage device. If the service does not
          answer, reports an error or sends an unusable document, the site keeps showing the last copy it
          loaded, as long as one exists. A restart discards the copy. Your browser contacts no other server
          for it: it loads the content from our own domain.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links to other providers</h3>
        <p>
          On the start page, we link to our profiles on GitHub and LinkedIn and to the website of
          Stackmeister. The pages on individual projects may contain links to their source code repositories
          and releases. You can find the addresses of these providers in their respective privacy notices.
        </p>
        <p>
          These are simple links. Plugins, "like" buttons or other elements of these services are not embedded
          on our website, so no data is transmitted to these providers when you visit our website. Only once
          you click on a link are you forwarded to the respective provider's page; from that point, that
          provider's privacy policy applies.
        </p>
        <p>
          The link to the email address and the link to the phone number open the mail or phone application of
          your device. This website transmits no data in the process.
        </p>
      </div>
    </section>
  </div>
</template>
