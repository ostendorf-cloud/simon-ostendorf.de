<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <!-- legal-change: overview-intro -->
    <p class="text-muted-foreground">
      Kurz vorab: Diese Website setzt keine Cookies (siehe Abschnitt „Cookies“) und zeigt deshalb kein
      Cookie-Banner. Wenn Sie die Farbdarstellung oder die Sprache umstellen, speichert Ihr Browser diese Wahl
      in seinem lokalen Speicher auf Ihrem Gerät.
      <!-- legal-change: overview-own-address -->
      Ihr Browser lädt keine Dienste von Drittanbietern.
      <!-- legal-change: overview-cv-api-host -->
      Ihr Browser lädt die Inhalte über die Adresse dieser Website. Anfragen zum Lebenslauf können auch an
      eine eigene Adresse unseres Servers gehen. Wir setzen keine Werbedienste ein.
      <!-- legal-change: covers-other-sites -->
      Diese Datenschutzerklärung gilt auch für unsere weiteren Websites und Dienste. Ihre Besonderheiten
      stehen im Abschnitt „Weitere Websites und Dienste“.
    </p>

    <section id="overview-general" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Allgemeine Hinweise</h2>
      <p>
        Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren personenbezogenen Daten
        passiert, wenn Sie diese Website besuchen. Personenbezogene Daten sind alle Daten, mit denen Sie
        persönlich identifiziert werden können. Ausführliche Informationen zum Thema Datenschutz entnehmen Sie
        unserer unter diesem Text aufgeführten Datenschutzerklärung.
      </p>
    </section>

    <section id="overview-collection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Datenerfassung auf dieser Website</h2>

      <h3 class="text-lg font-semibold">Wer ist verantwortlich für die Datenerfassung auf dieser Website?</h3>
      <p>
        Die Datenverarbeitung auf dieser Website erfolgt durch den Websitebetreiber. Dessen Kontaktdaten
        können Sie dem Abschnitt „Hinweis zur verantwortlichen Stelle“ in dieser Datenschutzerklärung
        entnehmen.
      </p>

      <h3 class="text-lg font-semibold">Wie erfassen wir Ihre Daten?</h3>
      <p>
        Ihre Daten werden zum einen dadurch erhoben, dass Sie uns diese mitteilen.
        <!-- legal-change: overview-collection -->
        Hierbei kann es sich z. B. um Daten handeln, die Sie uns per E-Mail senden.
      </p>
      <p>
        Andere Daten werden automatisch beim Besuch der Website durch unsere IT-Systeme erfasst. Das sind vor
        allem technische Daten (z. B. Internetbrowser, Betriebssystem oder Uhrzeit des Seitenaufrufs). Die
        Erfassung dieser Daten erfolgt automatisch, sobald Sie diese Website betreten.
      </p>

      <h3 class="text-lg font-semibold">Wofür nutzen wir Ihre Daten?</h3>
      <p>
        Ein Teil der Daten wird erhoben, um eine fehlerfreie Bereitstellung der Website zu gewährleisten.
        <!-- legal-change: overview-purpose -->
        Ihre E-Mail verwenden wir, um Ihre Anfrage zu beantworten (siehe „Anfrage per E-Mail oder Telefon“).
      </p>

      <h3 class="text-lg font-semibold">Welche Rechte haben Sie bezüglich Ihrer Daten?</h3>
      <p>
        Sie haben jederzeit das Recht, unentgeltlich Auskunft über Herkunft, Empfänger und Zweck Ihrer
        gespeicherten personenbezogenen Daten zu erhalten. Sie haben außerdem ein Recht, die Berichtigung oder
        Löschung dieser Daten zu verlangen. Wenn Sie eine Einwilligung zur Datenverarbeitung erteilt haben,
        können Sie diese Einwilligung jederzeit für die Zukunft widerrufen. Außerdem haben Sie das Recht,
        unter bestimmten Umständen die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
        verlangen. Des Weiteren steht Ihnen ein Beschwerderecht bei der zuständigen Aufsichtsbehörde zu.
      </p>
      <p>Hierzu sowie zu weiteren Fragen zum Thema Datenschutz können Sie sich jederzeit an uns wenden.</p>
    </section>

    <section id="overview-third-parties" class="flex flex-col gap-3">
      <!-- prettier-ignore -->
      <h2 class="text-xl font-semibold">Analyse-Tools und Tools von Drittanbietern<!-- spelling-ok: German word --></h2>
      <!-- legal-change: overview-analytics -->
      <p>
        Beim Besuch dieser Website werden die aufgerufenen Seiten nicht statistisch ausgewertet.
        <!-- legal-change: overview-recipients -->
        Es werden keine Cookies gesetzt, kein Skript von Dritten ausgeführt und Daten nur dann an Dritte
        übermittelt, wenn diese Datenschutzerklärung den Empfänger nennt oder wir gesetzlich dazu verpflichtet
        sind. Werbedienste und Analyse-Tools<!-- spelling-ok: German word -->
        von Drittanbietern setzen wir nicht ein.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <!-- legal-change: overview-intro -->
    <p class="text-muted-foreground">
      A brief summary up front: this website sets no cookies (see the "Cookies" section), and therefore shows
      no cookie banner. If you change the color scheme or the language, your browser stores that choice in its
      local storage on your device.
      <!-- legal-change: overview-own-address -->
      Your browser loads no third-party services.
      <!-- legal-change: overview-cv-api-host -->
      Your browser loads content from the address of this website. Requests for the CV may also go to a
      separate address on our server. We use no advertising services.
      <!-- legal-change: covers-other-sites -->
      This privacy policy also covers our other websites and services. Their specifics are in the section
      "Other websites and services".
    </p>

    <section id="overview-general" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">General notes</h2>
      <p>
        The following notes give a simple overview of what happens to your personal data when you visit this
        website. Personal data is any data that can be used to identify you personally. For detailed
        information on data protection, please see our privacy policy set out below this text.
      </p>
    </section>

    <section id="overview-collection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Data collection on this website</h2>

      <h3 class="text-lg font-semibold">Who is responsible for data collection on this website?</h3>
      <p>
        Data processing on this website is carried out by the website operator. You can find the operator's
        contact details in the section "Information about the controller" in this privacy policy.
      </p>

      <h3 class="text-lg font-semibold">How do we collect your data?</h3>
      <p>
        Your data is collected, firstly, through information you provide to us.
        <!-- legal-change: overview-collection -->
        This may, for example, be data you send us by email.
      </p>
      <p>
        Other data is collected automatically by our IT systems when you visit the website. This is mainly
        technical data (for example, your internet browser, operating system or the time of the page request).
        This data is collected automatically as soon as you access this website.
      </p>

      <h3 class="text-lg font-semibold">What do we use your data for?</h3>
      <p>
        Part of the data is collected to ensure the website is provided without errors.
        <!-- legal-change: overview-purpose -->
        We use your email to answer your inquiry (see "Inquiry by email or phone").
      </p>

      <h3 class="text-lg font-semibold">What rights do you have regarding your data?</h3>
      <p>
        You have the right at any time to obtain information, free of charge, about the origin, recipients and
        purpose of your stored personal data. You also have the right to demand that this data be corrected or
        deleted. If you have given consent to data processing, you can withdraw that consent at any time for
        the future. You also have the right, under certain circumstances, to demand that the processing of
        your personal data be restricted. Furthermore, you have the right to lodge a complaint with the
        competent supervisory authority.
      </p>
      <p>
        You are welcome to contact us at any time regarding this and any further questions about data
        protection.
      </p>
    </section>

    <section id="overview-third-parties" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Analytics tools and third-party tools</h2>
      <!-- legal-change: overview-analytics -->
      <p>
        When you visit this website, the pages accessed are not evaluated statistically.
        <!-- legal-change: overview-recipients -->
        No cookies are set, no script of a third party runs and data is passed on to third parties only if
        this privacy policy names the recipient or we are legally obliged to do so. We do not use advertising
        services or analytics tools from third-party providers.
      </p>
    </section>
  </div>
</template>
