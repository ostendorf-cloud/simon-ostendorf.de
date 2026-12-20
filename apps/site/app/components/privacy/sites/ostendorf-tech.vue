<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="site-ostendorf-tech" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">ostendorf.tech</h2>
      <!-- legal-change: site-ostendorf-tech -->
      <p>Dieser Abschnitt gilt für die Website ostendorf.tech. Er ergänzt die allgemeinen Abschnitte oben.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Anfrage per E-Mail, Telefon oder Telefax</h3>
        <p>
          Wenn Sie uns per E-Mail, Telefon oder Telefax kontaktieren, wird Ihre Anfrage inklusive aller daraus
          hervorgehenden personenbezogenen Daten (Name, Anfrage) zum Zwecke der Bearbeitung Ihres Anliegens
          bei uns gespeichert und verarbeitet. Diese Daten geben wir nicht ohne Ihre Einwilligung weiter.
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
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Instagram-Beiträge auf dieser Website</h3>
        <p>
          Im Abschnitt „Impressionen“ zeigen wir die neuesten Beiträge unseres Instagram-Kontos
          @simonostendorf.vtech. Instagram wird angeboten von der Meta Platforms Ireland Limited, Merrion
          Road, Dublin 4, D04 X2K5, Irland.
        </p>
        <p>
          Die Beiträge (Bilder, Bildbeschreibungen und Links) ruft unser Server regelmäßig über die
          Programmierschnittstelle (API) von Instagram ab. Die Bilder lädt er von den Servern von Meta (CDN)
          herunter. Er hält sie auf unserem Server vor und liefert sie von unserer eigenen Domain aus. Ihr
          Browser baut beim Betrachten der Seite keine Verbindung zu Servern von Instagram oder Meta auf, und
          es werden keine Daten über Ihren Besuch an Instagram oder Meta übermittelt. Bei diesem Abruf
          übermittelt unser Server lediglich seine eigene IP-Adresse und, an die API, unseren Zugangsschlüssel
          an Meta.
        </p>
        <p>
          Erst wenn Sie einen Link zu Instagram anklicken, öffnet sich Instagram in Ihrem Browser. Ab dann
          gilt die Datenschutzerklärung von Instagram:
          <a
            class="text-primary hover:underline"
            href="https://privacycenter.instagram.com/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >https://privacycenter.instagram.com/policy/</a
          >.
        </p>
        <p>
          Die Darstellung der Beiträge erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
          berechtigtes Interesse daran, unsere Arbeit anschaulich zu zeigen, ohne dabei Daten unserer Besucher
          an Dritte zu übermitteln.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links zu Instagram, Facebook und WhatsApp</h3>
        <p>
          Auf dieser Website verlinken wir auf unsere Profile bei Instagram und Facebook sowie auf WhatsApp.
          Anbieter von Instagram und Facebook ist die Meta Platforms Ireland Limited, Merrion Road, Dublin 4,
          D04 X2K5, Irland, Anbieter von WhatsApp ist die WhatsApp Ireland Limited, Merrion Road, Dublin 4,
          D04 X2K5, Irland.
        </p>
        <p>
          Es handelt sich um einfache Links. Plugins, „Like“-Buttons oder andere Elemente dieser Dienste sind
          auf unserer Website nicht eingebunden, sodass beim Besuch unserer Website keine Daten an diese
          Anbieter übermittelt werden. Erst wenn Sie einen Link anklicken, werden Sie auf die Seite des
          jeweiligen Anbieters weitergeleitet; ab dann gelten dessen Datenschutzbestimmungen:
          <a
            class="text-primary hover:underline"
            href="https://privacycenter.instagram.com/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >Instagram</a
          >,
          <a
            class="text-primary hover:underline"
            href="https://www.facebook.com/privacy/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >Facebook</a
          >
          und
          <a
            class="text-primary hover:underline"
            href="https://www.whatsapp.com/legal/privacy-policy-eea"
            target="_blank"
            rel="noopener noreferrer"
            >WhatsApp</a
          >.
        </p>
        <p>
          Unter der WhatsApp-Nummer auf dieser Website betreiben wir ein WhatsApp-Business-Konto. Wenn Sie uns
          über WhatsApp schreiben, verarbeiten wir Ihre Telefonnummer und Ihre Nachricht wie im Abschnitt
          „Anfrage per E-Mail, Telefon oder Telefax“ beschrieben. Die Nachricht wird dabei über die Server von
          WhatsApp übermittelt. Sobald Sie den Link anklicken, gelten die Datenschutzhinweise von WhatsApp.
          Alternativ können Sie uns auch per E-Mail oder Telefon kontaktieren.
        </p>
      </div>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="site-ostendorf-tech" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">ostendorf.tech</h2>
      <!-- legal-change: site-ostendorf-tech -->
      <p>This section applies to the website ostendorf.tech. It adds to the general sections above.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Inquiry by email, phone or fax</h3>
        <p>
          If you contact us by email, phone or fax, your inquiry, including all personal data arising from it
          (name, inquiry), is stored and processed by us for the purpose of handling your matter. We do not
          pass on this data without your consent.
        </p>
        <p>
          Processing of this data is carried out on the basis of Art. 6(1)(b) GDPR, where your inquiry relates
          to the performance of a contract or is necessary to carry out pre-contractual measures. In all other
          cases, processing is based on our legitimate interest in the effective handling of inquiries
          addressed to us (Art. 6(1)(f) GDPR), or on your consent (Art. 6(1)(a) GDPR) where this has been
          requested; consent can be withdrawn at any time.
        </p>
        <p>
          The data you send to us in inquiries remains with us until you ask us to delete it, withdraw your
          consent to its storage, or the purpose for storing the data no longer applies (for example, after
          your matter has been fully handled). Mandatory statutory provisions, in particular statutory
          retention periods, remain unaffected.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Instagram posts on this website</h3>
        <p>
          In the "Impressions" section, we display the latest posts from our Instagram account
          @simonostendorf.vtech. Instagram is provided by Meta Platforms Ireland Limited, Merrion Road, Dublin
          4, D04 X2K5, Ireland.
        </p>
        <p>
          Our server regularly retrieves the posts (images, image descriptions and links) via Instagram's
          application programming interface (API). It downloads the images from Meta's servers (CDN). It holds
          them on our server and delivers them from our own domain. Your browser does not establish any
          connection to Instagram's or Meta's servers when viewing the page, and no data about your visit is
          transmitted to Instagram or Meta. In making this retrieval, our server only transmits its own IP
          address and, to the API, our access key to Meta.
        </p>
        <p>
          Only once you click on a link to Instagram does Instagram open in your browser. From that point,
          Instagram's privacy policy applies:
          <a
            class="text-primary hover:underline"
            href="https://privacycenter.instagram.com/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >https://privacycenter.instagram.com/policy/</a
          >.
        </p>
        <p>
          The display of the posts is carried out on the basis of Art. 6(1)(f) GDPR. We have a legitimate
          interest in illustrating our work, without passing on our visitors' data to third parties in doing
          so.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links to Instagram, Facebook and WhatsApp</h3>
        <p>
          On this website, we link to our profiles on Instagram and Facebook, and to WhatsApp. The provider of
          Instagram and Facebook is Meta Platforms Ireland Limited, Merrion Road, Dublin 4, D04 X2K5, Ireland;
          the provider of WhatsApp is WhatsApp Ireland Limited, Merrion Road, Dublin 4, D04 X2K5, Ireland.
        </p>
        <p>
          These are simple links. Plugins, "like" buttons or other elements of these services are not embedded
          on our website, so no data is transmitted to these providers when you visit our website. Only once
          you click on a link are you forwarded to the respective provider's page; from that point, that
          provider's privacy policy applies:
          <a
            class="text-primary hover:underline"
            href="https://privacycenter.instagram.com/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >Instagram</a
          >,
          <a
            class="text-primary hover:underline"
            href="https://www.facebook.com/privacy/policy/"
            target="_blank"
            rel="noopener noreferrer"
            >Facebook</a
          >
          and
          <a
            class="text-primary hover:underline"
            href="https://www.whatsapp.com/legal/privacy-policy-eea"
            target="_blank"
            rel="noopener noreferrer"
            >WhatsApp</a
          >.
        </p>
        <p>
          We run a WhatsApp Business account under the WhatsApp number on this website. If you write to us via
          WhatsApp, we process your phone number and your message as described in the section "Inquiry by
          email, phone or fax". The message is transmitted via WhatsApp's servers. Once you click the link,
          WhatsApp's privacy information applies. Alternatively, you can also contact us by email or phone.
        </p>
      </div>
    </section>
  </div>
</template>
