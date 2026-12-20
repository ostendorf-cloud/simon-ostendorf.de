<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="server-logs" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Server-Log-Dateien</h2>
      <!-- legal-change: server-logs-app -->
      <p>
        Bei jedem Aufruf dieser Website schreibt unser Webserver automatisch eine Protokollzeile, das
        Zugriffsprotokoll der Anwendung. Darin festgehalten werden:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>Zeitpunkt der Anfrage</li>
        <li>eine zufällige, von unserem Server vergebene Anfrage-Kennung</li>
        <li>Anfragemethode (z. B. GET)</li>
        <li>der angefragte Pfad ohne Parameter</li>
        <li>HTTP-Statuscode und übertragene Datenmenge</li>
        <li>Bearbeitungsdauer der Anfrage</li>
      </ul>
      <p>
        Nicht erfasst werden im Zugriffsprotokoll der Anwendung Ihre IP-Adresse, der Browsertyp Ihres Geräts
        (User-Agent) und eine etwaige Referrer-URL.
      </p>
      <p>
        Zusätzlich erhebt und speichert der vorgeschaltete Ingress (der Reverse-Proxy, über den Ihre Anfrage
        zu unserem Webserver gelangt) automatisch Informationen in einem eigenen Zugriffsprotokoll, die Ihr
        Browser an uns übermittelt. Dies sind:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>IP-Adresse</li>
        <li>Datum und Uhrzeit der Serveranfrage</li>
        <li>
          Anfragezeile (aufgerufene Seite bzw. Datei mit etwaigen Parametern, Anfragemethode und
          Protokollversion)
        </li>
        <li>HTTP-Statuscode und übertragene Datenmenge</li>
        <li>Browsertyp und Browserversion sowie verwendetes Betriebssystem (User-Agent)</li>
        <li>Referrer URL, sofern Ihr Browser sie übermittelt</li>
      </ul>
      <p>Eine Zusammenführung dieser Daten mit anderen Datenquellen wird nicht vorgenommen.</p>
      <p>
        Die Erfassung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Der Websitebetreiber
        hat ein berechtigtes Interesse an der technisch fehlerfreien Darstellung, der Sicherheit und der
        Optimierung seiner Website sowie an der Abwehr von Missbrauch – hierzu müssen die Server-Log-Files
        erfasst werden. Wir verarbeiten die Log-Daten, um den Betrieb der Website sicherzustellen, Fehler zu
        analysieren und Missbrauch abzuwehren. Dieses Interesse haben wir gegen Ihre Rechte und Interessen
        abgewogen; die Daten werden auf das dafür Erforderliche beschränkt.
      </p>
      <!-- legal-change: server-logs-retention -->
      Beide Log-Dateien, das Zugriffsprotokoll der Anwendung und das des Ingress, werden nur für einen
      begrenzten Zeitraum aufbewahrt und spätestens nach 30 Tagen automatisch gelöscht. Die einzige Ausnahme
      von diesen 30 Tagen: Log-Dateien, deren weitere Aufbewahrung zu Beweiszwecken erforderlich ist, sind bis
      zur endgültigen Klärung des jeweiligen Vorfalls von der Löschung ausgenommen.
      <!-- legal-change: umami-removed -->
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="server-logs" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Server log files</h2>
      <!-- legal-change: server-logs-app -->
      <p>
        With every visit to this website, our web server automatically writes a log line, the access log of
        the application. It records:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>time of the request</li>
        <li>a random request ID assigned by our server</li>
        <li>request method (for example GET)</li>
        <li>the requested path without parameters</li>
        <li>HTTP status code and amount of data transferred</li>
        <li>processing time of the request</li>
      </ul>
      <p>
        The access log of the application does not record your IP address, the browser type of your device
        (user agent) or any referrer URL.
      </p>
      <p>
        In addition, the upstream ingress (the reverse proxy through which your request reaches our web
        server) automatically collects and stores information in an access log of its own, which your browser
        transmits to us. This is:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>IP address</li>
        <li>date and time of the server request</li>
        <li>
          request line (page or file accessed, with any parameters, request method and protocol version)
        </li>
        <li>HTTP status code and amount of data transferred</li>
        <li>browser type and version and operating system used (user agent)</li>
        <li>referrer URL, if your browser transmits it</li>
      </ul>
      <p>This data is not merged with other data sources.</p>
      <p>
        This data is collected on the basis of Art. 6(1)(f) GDPR. The website operator has a legitimate
        interest in the technically error-free presentation, the security and the optimization of the website
        and in the prevention of abuse; the server log files must be collected for this purpose. We process
        the log data to ensure the operation of the website, to analyze errors and to prevent abuse. We have
        weighed this interest against your rights and interests; the data is limited to what is necessary for
        this.
      </p>
      <!-- legal-change: server-logs-retention -->
      Both log files, the access log of the application and that of the ingress, are kept only for a limited
      period and are deleted automatically after 30 days at the latest. The only exception to these 30 days:
      log files whose further retention is necessary as evidence are excluded from deletion until the
      respective incident has been finally resolved.
      <!-- legal-change: umami-removed -->
    </section>
  </div>
</template>
