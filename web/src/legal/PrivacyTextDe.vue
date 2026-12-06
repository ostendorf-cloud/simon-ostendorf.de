<script setup lang="ts">
import { STORAGE, useOperator } from './operator'
import OperatorLine from './OperatorLine'
import OperatorLink from './OperatorLink'

const operator = useOperator()
</script>

<template>
  <div class="flex flex-col gap-6 text-text">
    <p class="text-text-muted">Rechtlich verbindlich ist die deutsche Fassung.</p>

    <p class="text-text-muted">
      Kurz vorab: Diese Website setzt keine Cookies (siehe Abschnitt „Cookies“) und zeigt deshalb
      kein Cookie-Banner. Wenn Sie die Farbdarstellung umstellen, speichert Ihr Browser diese Wahl
      in seinem lokalen Speicher auf Ihrem Gerät. Ihr Browser lädt keine Dienste von Drittanbietern
      und alle Inhalte ausschließlich von unserem eigenen Server. Wir setzen keine Werbedienste ein.
      Seitenaufrufe zählt unser Server mit unserem eigenen Umami, das wir auf eigener Hardware in
      Deutschland betreiben, ohne Skript in Ihrem Browser (siehe „Besucherstatistik mit Umami“). Den
      Lebenslauf liest unser Server aus einem eigenen Dienst (siehe „Lebenslauf aus eigenem
      Dienst“). Wenn Sie das Kontaktformular nutzen, sendet unser Server Ihre Nachricht als E-Mail
      an uns (siehe „Kontaktformular“).
    </p>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">1. Datenschutz auf einen Blick</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Allgemeine Hinweise</h3>
        <p>
          Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren
          personenbezogenen Daten passiert, wenn Sie diese Website besuchen. Personenbezogene Daten
          sind alle Daten, mit denen Sie persönlich identifiziert werden können. Ausführliche
          Informationen zum Thema Datenschutz entnehmen Sie unserer unter diesem Text aufgeführten
          Datenschutzerklärung.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Datenerfassung auf dieser Website</h3>

        <h4 class="font-semibold text-text">
          Wer ist verantwortlich für die Datenerfassung auf dieser Website?
        </h4>
        <p>
          Die Datenverarbeitung auf dieser Website erfolgt durch den Websitebetreiber. Dessen
          Kontaktdaten können Sie dem Abschnitt „Hinweis zur verantwortlichen Stelle“ in dieser
          Datenschutzerklärung entnehmen.
        </p>

        <h4 class="font-semibold text-text">Wie erfassen wir Ihre Daten?</h4>
        <p>
          Ihre Daten werden zum einen dadurch erhoben, dass Sie uns diese mitteilen. Hierbei kann es
          sich z. B. um Daten handeln, die Sie uns per E-Mail senden oder in das Kontaktformular
          eingeben.
        </p>
        <p>
          Andere Daten werden automatisch beim Besuch der Website durch unsere IT-Systeme erfasst.
          Das sind vor allem technische Daten (z. B. Internetbrowser, Betriebssystem oder Uhrzeit
          des Seitenaufrufs). Die Erfassung dieser Daten erfolgt automatisch, sobald Sie diese
          Website betreten.
        </p>

        <h4 class="font-semibold text-text">Wofür nutzen wir Ihre Daten?</h4>
        <p>
          Ein Teil der Daten wird erhoben, um eine fehlerfreie Bereitstellung der Website zu
          gewährleisten. Aus den Seitenaufrufen erstellen wir außerdem eine pseudonyme
          Besucherstatistik (siehe „Besucherstatistik mit Umami“). Die Angaben im Kontaktformular
          verwenden wir, um Ihre Anfrage zu beantworten (siehe „Kontaktformular“).
        </p>

        <h4 class="font-semibold text-text">Welche Rechte haben Sie bezüglich Ihrer Daten?</h4>
        <p>
          Sie haben jederzeit das Recht, unentgeltlich Auskunft über Herkunft, Empfänger und Zweck
          Ihrer gespeicherten personenbezogenen Daten zu erhalten. Sie haben außerdem ein Recht, die
          Berichtigung oder Löschung dieser Daten zu verlangen. Wenn Sie eine Einwilligung zur
          Datenverarbeitung erteilt haben, können Sie diese Einwilligung jederzeit für die Zukunft
          widerrufen. Außerdem haben Sie das Recht, unter bestimmten Umständen die Einschränkung der
          Verarbeitung Ihrer personenbezogenen Daten zu verlangen. Des Weiteren steht Ihnen ein
          Beschwerderecht bei der zuständigen Aufsichtsbehörde zu.
        </p>
        <p>
          Hierzu sowie zu weiteren Fragen zum Thema Datenschutz können Sie sich jederzeit an uns
          wenden.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Analyse-Tools und Tools von Drittanbietern</h3>
        <p>
          Beim Besuch dieser Website werden die aufgerufenen Seiten statistisch ausgewertet. Das
          geschieht mit der Open-Source-Software Umami, die wir selbst auf eigener Hardware in
          Deutschland betreiben; es werden dafür keine Cookies gesetzt, kein Skript in Ihrem Browser
          ausgeführt und keine Daten an Dritte übermittelt. Werbedienste und Tools von
          Drittanbietern setzen wir nicht ein. Details finden Sie im Abschnitt „Besucherstatistik
          mit Umami“.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">2. Hosting</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Hosting auf eigener Hardware</h3>
        <p>
          Wir hosten die Inhalte unserer Website selbst. Die Website wird auf eigener Hardware in
          Deutschland betrieben. Einen Hosting-Anbieter und einen Auftragsverarbeiter für das
          Hosting gibt es nicht; die beim Besuch der Website anfallenden Daten (siehe
          „Server-Log-Dateien“) werden auf dieser Hardware verarbeitet.
        </p>
        <p>
          Der Betrieb erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
          berechtigtes Interesse an einer möglichst zuverlässigen und datensparsamen Darstellung
          unserer Website.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">
        3. Allgemeine Hinweise und Pflichtinformationen
      </h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Datenschutz</h3>
        <p>
          Die Betreiber dieser Seiten nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Wir
          behandeln Ihre personenbezogenen Daten vertraulich und entsprechend den gesetzlichen
          Datenschutzvorschriften sowie dieser Datenschutzerklärung.
        </p>
        <p>
          Wenn Sie diese Website benutzen, werden verschiedene personenbezogene Daten erhoben.
          Personenbezogene Daten sind Daten, mit denen Sie persönlich identifiziert werden können.
          Die vorliegende Datenschutzerklärung erläutert, welche Daten wir erheben und wofür wir sie
          nutzen. Sie erläutert auch, wie und zu welchem Zweck das geschieht.
        </p>
        <p>
          Wir weisen darauf hin, dass die Datenübertragung im Internet (z. B. bei der Kommunikation
          per E-Mail) Sicherheitslücken aufweisen kann. Ein lückenloser Schutz der Daten vor dem
          Zugriff durch Dritte ist nicht möglich.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 id="responsible" class="text-lg font-semibold text-text">
          Hinweis zur verantwortlichen Stelle
        </h3>
        <p>Die verantwortliche Stelle für die Datenverarbeitung auf dieser Website ist:</p>
        <!-- The operator comes from the deployment. The prerendered page carries
             the tokens the Go frontend fills at start, and the browser reads the
             meta tag. The status line is for a page that has neither, such as
             one from the Vite dev server, and names nobody. -->
        <p v-if="!operator" role="status">
          Die Angaben zum Betreiber dieser Website werden beim Laden der Seite eingefügt und sind
          gerade nicht verfügbar. Bitte laden Sie die Seite mit aktiviertem JavaScript neu.
        </p>
        <template v-else>
          <p>
            {{ operator.name }}<br />
            {{ operator.street }}<br />
            {{ operator.postalCode }} {{ operator.city }}
          </p>
          <p>
            <OperatorLine v-slot="{ value }" field="phone" :operator="operator">
              Telefon: <OperatorLink kind="tel" :value="value" /><br />
            </OperatorLine>
            E-Mail: <OperatorLink kind="mail" :value="operator.email" />
          </p>
          <OperatorLine v-slot="{ value }" field="dataProtection" :operator="operator">
            <p>Kontakt für Datenschutzfragen: {{ value }}</p>
          </OperatorLine>
        </template>
        <p>
          Verantwortliche Stelle ist die natürliche oder juristische Person, die allein oder
          gemeinsam mit anderen über die Zwecke und Mittel der Verarbeitung von personenbezogenen
          Daten (z. B. Namen, E-Mail-Adressen o. Ä.) entscheidet.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Speicherdauer</h3>
        <p>
          Soweit innerhalb dieser Datenschutzerklärung keine speziellere Speicherdauer genannt
          wurde, verbleiben Ihre personenbezogenen Daten bei uns, bis der Zweck für die
          Datenverarbeitung entfällt. Wenn Sie ein berechtigtes Löschersuchen geltend machen oder
          eine Einwilligung zur Datenverarbeitung widerrufen, werden Ihre Daten gelöscht, sofern wir
          keine anderen rechtlich zulässigen Gründe für die Speicherung Ihrer personenbezogenen
          Daten haben (z. B. steuer- oder handelsrechtliche Aufbewahrungsfristen); im letztgenannten
          Fall erfolgt die Löschung nach Fortfall dieser Gründe.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">
          Allgemeine Hinweise zu den Rechtsgrundlagen der Datenverarbeitung auf dieser Website
        </h3>
        <p>
          Sofern Sie in die Datenverarbeitung eingewilligt haben, verarbeiten wir Ihre
          personenbezogenen Daten auf Grundlage von Art. 6 Abs. 1 lit. a DSGVO bzw. Art. 9 Abs. 2
          lit. a DSGVO, sofern besondere Datenkategorien nach Art. 9 Abs. 1 DSGVO verarbeitet
          werden. Im Falle einer ausdrücklichen Einwilligung in die Übertragung personenbezogener
          Daten in Drittstaaten erfolgt die Datenverarbeitung außerdem auf Grundlage von Art. 49
          Abs. 1 lit. a DSGVO. Sofern Sie in die Speicherung von Cookies oder in den Zugriff auf
          Informationen in Ihr Endgerät (z. B. via Device-Fingerprinting) eingewilligt haben,
          erfolgt die Datenverarbeitung zusätzlich auf Grundlage von § 25 Abs. 1 TDDDG. Die
          Einwilligung ist jederzeit widerrufbar. Sind Ihre Daten zur Vertragserfüllung oder zur
          Durchführung vorvertraglicher Maßnahmen erforderlich, verarbeiten wir Ihre Daten auf
          Grundlage des Art. 6 Abs. 1 lit. b DSGVO. Des Weiteren verarbeiten wir Ihre Daten, sofern
          diese zur Erfüllung einer rechtlichen Verpflichtung erforderlich sind auf Grundlage von
          Art. 6 Abs. 1 lit. c DSGVO. Die Datenverarbeitung kann ferner auf Grundlage unseres
          berechtigten Interesses nach Art. 6 Abs. 1 lit. f DSGVO erfolgen. Über die jeweils im
          Einzelfall einschlägigen Rechtsgrundlagen wird in den folgenden Absätzen dieser
          Datenschutzerklärung informiert.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Empfänger von personenbezogenen Daten</h3>
        <p>
          Wir geben personenbezogene Daten nicht an Dritte weiter, es sei denn, wir sind gesetzlich
          dazu verpflichtet. Die Seitenaufrufe zählt unser Server mit unserem eigenen Umami (siehe
          „Besucherstatistik mit Umami“). Den Lebenslauf liest die API aus einem eigenen Dienst,
          ohne dass Daten über Sie weitergegeben werden (siehe „Lebenslauf aus eigenem Dienst“).
          Ihre Nachricht aus dem Kontaktformular sendet unser Server als E-Mail über einen
          Mailserver an unser Postfach (siehe „Kontaktformular“).
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">
          Widerruf Ihrer Einwilligung zur Datenverarbeitung
        </h3>
        <p>
          Viele Datenverarbeitungsvorgänge sind nur mit Ihrer ausdrücklichen Einwilligung möglich.
          Sie können eine bereits erteilte Einwilligung jederzeit widerrufen. Die Rechtmäßigkeit der
          bis zum Widerruf erfolgten Datenverarbeitung bleibt vom Widerruf unberührt.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">
          Widerspruchsrecht gegen die Datenerhebung in besonderen Fällen sowie gegen Direktwerbung
          (Art. 21 DSGVO)
        </h3>
        <p class="uppercase">
          Wenn die Datenverarbeitung auf Grundlage von Art. 6 Abs. 1 lit. e oder f DSGVO erfolgt,
          haben Sie jederzeit das Recht, aus Gründen, die sich aus Ihrer besonderen Situation
          ergeben, gegen die Verarbeitung Ihrer personenbezogenen Daten Widerspruch einzulegen; dies
          gilt auch für ein auf diese Bestimmungen gestütztes Profiling. Die jeweilige
          Rechtsgrundlage, auf denen eine Verarbeitung beruht, entnehmen Sie dieser
          Datenschutzerklärung. Wenn Sie Widerspruch einlegen, werden wir Ihre betroffenen
          personenbezogenen Daten nicht mehr verarbeiten, es sei denn, wir können zwingende
          schutzwürdige Gründe für die Verarbeitung nachweisen, die Ihre Interessen, Rechte und
          Freiheiten überwiegen oder die Verarbeitung dient der Geltendmachung, Ausübung oder
          Verteidigung von Rechtsansprüchen (Widerspruch nach Art. 21 Abs. 1 DSGVO).
        </p>
        <p class="uppercase">
          Werden Ihre personenbezogenen Daten verarbeitet, um Direktwerbung zu betreiben, so haben
          Sie das Recht, jederzeit Widerspruch gegen die Verarbeitung Sie betreffender
          personenbezogenen Daten zum Zwecke derartiger Werbung einzulegen; dies gilt auch für das
          Profiling, soweit es mit solcher Direktwerbung in Verbindung steht. Wenn Sie
          widersprechen, werden Ihre personenbezogenen Daten anschließend nicht mehr zum Zwecke der
          Direktwerbung verwendet (Widerspruch nach Art. 21 Abs. 2 DSGVO).
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">
          Beschwerderecht bei der zuständigen Aufsichtsbehörde
        </h3>
        <p>
          Im Falle von Verstößen gegen die DSGVO steht den Betroffenen ein Beschwerderecht bei einer
          Aufsichtsbehörde, insbesondere in dem Mitgliedstaat ihres gewöhnlichen Aufenthalts, ihres
          Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes zu. Das Beschwerderecht besteht
          unbeschadet anderweitiger verwaltungsrechtlicher oder gerichtlicher Rechtsbehelfe.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Recht auf Datenübertragbarkeit</h3>
        <p>
          Sie haben das Recht, Daten, die wir auf Grundlage Ihrer Einwilligung oder in Erfüllung
          eines Vertrags automatisiert verarbeiten, an sich oder an einen Dritten in einem gängigen,
          maschinenlesbaren Format aushändigen zu lassen. Sofern Sie die direkte Übertragung der
          Daten an einen anderen Verantwortlichen verlangen, erfolgt dies nur, soweit es technisch
          machbar ist.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Auskunft, Berichtigung und Löschung</h3>
        <p>
          Sie haben im Rahmen der geltenden gesetzlichen Bestimmungen jederzeit das Recht auf
          unentgeltliche Auskunft über Ihre gespeicherten personenbezogenen Daten, deren Herkunft
          und Empfänger und den Zweck der Datenverarbeitung und ggf. ein Recht auf Berichtigung oder
          Löschung dieser Daten. Hierzu sowie zu weiteren Fragen zum Thema personenbezogene Daten
          können Sie sich jederzeit an uns wenden.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Recht auf Einschränkung der Verarbeitung</h3>
        <p>
          Sie haben das Recht, die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
          verlangen. Hierzu können Sie sich jederzeit an uns wenden. Das Recht auf Einschränkung der
          Verarbeitung besteht in folgenden Fällen:
        </p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Wenn Sie die Richtigkeit Ihrer bei uns gespeicherten personenbezogenen Daten bestreiten,
            benötigen wir in der Regel Zeit, um dies zu überprüfen. Für die Dauer der Prüfung haben
            Sie das Recht, die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
            verlangen.
          </li>
          <li>
            Wenn die Verarbeitung Ihrer personenbezogenen Daten unrechtmäßig geschah/geschieht,
            können Sie statt der Löschung die Einschränkung der Datenverarbeitung verlangen.
          </li>
          <li>
            Wenn wir Ihre personenbezogenen Daten nicht mehr benötigen, Sie sie jedoch zur Ausübung,
            Verteidigung oder Geltendmachung von Rechtsansprüchen benötigen, haben Sie das Recht,
            statt der Löschung die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
            verlangen.
          </li>
          <li>
            Wenn Sie einen Widerspruch nach Art. 21 Abs. 1 DSGVO eingelegt haben, muss eine Abwägung
            zwischen Ihren und unseren Interessen vorgenommen werden. Solange noch nicht feststeht,
            wessen Interessen überwiegen, haben Sie das Recht, die Einschränkung der Verarbeitung
            Ihrer personenbezogenen Daten zu verlangen.
          </li>
        </ul>
        <p>
          Wenn Sie die Verarbeitung Ihrer personenbezogenen Daten eingeschränkt haben, dürfen diese
          Daten – von ihrer Speicherung abgesehen – nur mit Ihrer Einwilligung oder zur
          Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen oder zum Schutz der Rechte
          einer anderen natürlichen oder juristischen Person oder aus Gründen eines wichtigen
          öffentlichen Interesses der Europäischen Union oder eines Mitgliedstaats verarbeitet
          werden.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">SSL- bzw. TLS-Verschlüsselung</h3>
        <p>
          Diese Seite nutzt aus Sicherheitsgründen und zum Schutz der Übertragung, etwa der Anfragen
          Ihres Browsers an uns, eine SSL- bzw. TLS-Verschlüsselung. Eine verschlüsselte Verbindung
          erkennen Sie daran, dass die Adresszeile des Browsers von „http://“ auf „https://“
          wechselt und an dem Schloss-Symbol in Ihrer Browserzeile.
        </p>
        <p>
          Wenn die SSL- bzw. TLS-Verschlüsselung aktiviert ist, können die Daten, die Sie an uns
          übermitteln, nicht von Dritten mitgelesen werden.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Widerspruch gegen Werbe-E-Mails</h3>
        <p>
          Der Nutzung von im Rahmen der Impressumspflicht veröffentlichten Kontaktdaten zur
          Übersendung von nicht ausdrücklich angeforderter Werbung und Informationsmaterialien wird
          hiermit widersprochen. Die Betreiber der Seiten behalten sich ausdrücklich rechtliche
          Schritte im Falle der unverlangten Zusendung von Werbeinformationen, etwa durch
          Spam-E-Mails, vor.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">4. Datenerfassung auf dieser Website</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Cookies</h3>
        <p>
          Diese Website setzt keine Cookies. Wir zeigen deshalb kein Cookie-Banner an. Auch die
          Sprache wird nicht gespeichert: Sie ergibt sich aus der Adresse der Seite. Nur wenn Sie
          die Startadresse oder die Adressen des Impressums und der Datenschutzerklärung ohne
          Sprachangabe aufrufen (/imprint und /privacy), wertet unser Server die Spracheinstellung
          Ihres Browsers (den Header Accept-Language) aus, um Sie in die passende Sprache zu leiten.
          Das Ergebnis wird nicht gespeichert.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Lokaler Speicher (Farbdarstellung)</h3>
        <p>
          Wenn Sie über den Schalter in der Kopfzeile die Farbdarstellung wählen (hell, dunkel oder
          wie das System), speichert Ihr Browser diese Wahl im lokalen Speicher (localStorage) auf
          Ihrem Gerät, unter dem Schlüssel „{{ STORAGE.themeKey }}“. Beim nächsten Besuch liest Ihr
          Browser die Wahl dort wieder aus. Die Wahl wird nicht an unseren Server gesendet. Sie
          können sie in den Einstellungen Ihres Browsers löschen. Darüber hinaus speichern wir keine
          weiteren Informationen in Ihrem Endgerät, greifen nicht auf dort gespeicherte
          Informationen zu und setzen auch kein Device-Fingerprinting im Browser ein.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Server-Log-Dateien</h3>
        <p>
          Bei jedem Aufruf dieser Website schreibt unsere Anwendung (unser Webserver, die
          Auslieferung der Seiten ebenso wie die API für den Lebenslauf und das Kontaktformular)
          automatisch eine Protokollzeile, das Zugriffsprotokoll der Anwendung. Darin festgehalten
          werden:
        </p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>Zeitpunkt der Anfrage</li>
          <li>
            IP-Adresse in voller Länge. Hinter dem vorgeschalteten Ingress ist das die Adresse, die
            dieser als Ihre meldet.
          </li>
          <li>
            eine zufällige, von unserem Server vergebene Anfrage-Kennung, mit der sich
            zusammengehörige Protokollzeilen einer einzelnen Anfrage zuordnen lassen
          </li>
          <li>Anfragemethode (z. B. GET)</li>
          <li>
            was angefragt wurde, als internes Muster: bei einem Seitenaufruf, welche Seite in
            welcher Sprache (z. B. „das Impressum auf Deutsch“), bei allen übrigen Anfragen die
            jeweilige Art der Anfrage (z. B. eine Design- oder Bilddatei, die Sitemap, der Abruf des
            Lebenslaufs, das Absenden des Kontaktformulars). In keinem Fall die vollständige
            aufgerufene Adresse mit allen enthaltenen Parametern
          </li>
          <li>HTTP-Statuscode und übertragene Datenmenge</li>
          <li>Bearbeitungsdauer der Anfrage</li>
        </ul>
        <p>
          Nicht erfasst werden im Zugriffsprotokoll der Anwendung der Browsertyp Ihres Geräts
          (User-Agent) und eine etwaige Referrer-URL. Bei einem Fehler schreibt die Anwendung
          zusätzlich eine Zeile, die je nach Fall Folgendes enthält: bei einem fehlgeschlagenen
          Abruf den Fehlercode, den HTTP-Status, die technische Fehlermeldung und die
          Anfrage-Kennung; bei einem Lebenslauf, der aus der Kopie im Arbeitsspeicher statt frisch
          von cvd ausgeliefert wird, die Sprache, die technische Fehlermeldung, das Alter der Kopie
          und die Anfrage-Kennung; bei einer Nachricht aus dem Kontaktformular, die der Mailserver
          nicht annimmt, den Fehlercode, den HTTP-Status und die technische Fehlermeldung des
          Mailversands; bei einem abgefangenen Absturz der Anwendung die Anfragemethode, die
          Anfrage-Kennung und die technische Fehlermeldung. Keine dieser Zeilen enthält Ihre
          IP-Adresse, die aufgerufene Adresse oder eine Angabe aus dem Kontaktformular.
        </p>
        <p>
          Zusätzlich erhebt und speichert der vorgeschaltete Ingress (der Reverse-Proxy, über den
          Ihre Anfrage zu unserer Anwendung gelangt) automatisch Informationen in einem eigenen
          Zugriffsprotokoll, die Ihr Browser an uns übermittelt. Dies sind:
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
          Die Erfassung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Der
          Websitebetreiber hat ein berechtigtes Interesse an der technisch fehlerfreien Darstellung,
          der Sicherheit und der Optimierung seiner Website sowie an der Abwehr von Missbrauch –
          hierzu müssen die Server-Log-Files erfasst werden. Wir verarbeiten die Log-Daten, um den
          Betrieb der Website sicherzustellen, Fehler zu analysieren und Missbrauch abzuwehren.
          Dieses Interesse haben wir gegen Ihre Rechte und Interessen abgewogen; die Daten werden
          auf das dafür Erforderliche beschränkt.
        </p>
        <p>
          Beide Log-Dateien, das Zugriffsprotokoll der Anwendung und das des Ingress, werden nur für
          einen begrenzten Zeitraum aufbewahrt und spätestens nach 30 Tagen automatisch gelöscht.
          Die einzige Ausnahme von diesen 30 Tagen: Log-Dateien, deren weitere Aufbewahrung zu
          Beweiszwecken erforderlich ist, sind bis zur endgültigen Klärung des jeweiligen Vorfalls
          von der Löschung ausgenommen.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 id="umami" class="text-lg font-semibold text-text">Besucherstatistik mit Umami</h3>
        <p>
          Um zu verstehen, welche Inhalte unserer Website gelesen werden und wie Besucher zu uns
          finden, erstellen wir eine Besucherstatistik mit der Open-Source-Software Umami. Umami
          betreiben wir selbst auf eigener Hardware in Deutschland (siehe „Hosting auf eigener
          Hardware“). Unsere Website zählt Seitenaufrufe auf dem Server mit Umami; die Daten werden
          nicht an Dritte übermittelt.
        </p>
        <p>
          Umami läuft nicht in Ihrem Browser: Es wird kein Skript geladen, kein Cookie gesetzt und
          nichts auf Ihrem Endgerät gespeichert oder ausgelesen. Stattdessen meldet unser Webserver
          Aufrufe einer Seite an Umami, mit den Angaben, die Ihr Browser beim Aufruf ohnehin an uns
          übermittelt:
        </p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            aufgerufene Seite als Routenmuster der Website, nicht als angefragter Pfad und ohne
            angehängte Parameter (ohne Seitentitel)
          </li>
          <li>
            Herkunft der Referrer URL (Protokoll, Domain und gegebenenfalls Port, ohne Pfad und
            Parameter), sofern Sie von einer anderen Website kommen und Ihr Browser sie übermittelt
          </li>
          <li>bevorzugte Sprache Ihres Browsers</li>
          <li>Browsertyp und Browserversion sowie verwendetes Betriebssystem (User-Agent)</li>
          <li>
            IP-Adresse, gekürzt auf das Netz /24 (IPv4) bzw. /48 (IPv6); die vollständige IP-Adresse
            erhält Umami nicht
          </li>
          <li>der Hostname dieser Website und die Kennung der Website bei Umami</li>
        </ul>
        <p>
          Aus der gekürzten IP-Adresse ermittelt Umami Land, Region und Stadt. Aus gekürzter
          IP-Adresse, User-Agent, einem geheimen Schlüssel und dem laufenden Monat bildet Umami eine
          pseudonyme Kennung, um die Seitenaufrufe eines Besuchs zusammenzufassen; die Kennung
          wechselt jeden Monat. Die IP-Adresse und den vollständigen User-Agent speichert Umami
          nicht, sondern nur die daraus abgeleiteten Angaben (Land, Region, Stadt, Browser,
          Betriebssystem) zusammen mit der pseudonymen Kennung. Eine Zusammenführung mit anderen
          Daten oder eine Identifizierung einzelner Besucher findet nicht statt.
        </p>
        <p>
          Gezählt wird, nachdem eine HTML-Seite erfolgreich ausgeliefert wurde, auch wenn Ihr
          Browser eine zwischengespeicherte Seite nur neu prüfen lässt und unser Server mit „nicht
          geändert“ antwortet. Weiterleitungen, Fehlerseiten, Dateien wie Skripte und Bilder, die
          Dateien für Suchmaschinen (robots.txt und sitemap.xml) und die Abrufe des Lebenslaufs bei
          der API werden nicht gezählt. Nicht erfasst werden außerdem Aufrufe, bei denen Ihr Browser
          das Signal „Do Not Track“ (DNT) oder „Global Privacy Control“ (GPC) sendet, Aufrufe, die
          Ihr Browser nur vorab lädt, Aufrufe, die Ihr Browser als etwas anderes als einen
          Seitenaufruf kennzeichnet (zum Beispiel Abrufe durch ein Skript oder in einem
          eingebetteten Rahmen), Aufrufe durch Bots und Anfragen aus privaten Adressbereichen.
        </p>
        <p>
          Die Statistikdaten werden nach 14 Monaten automatisch gelöscht. In den Sicherungskopien
          der Datenbank bleiben sie danach noch bis zu 15 Tage erhalten.
        </p>
        <p>
          Die Verarbeitung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
          berechtigtes Interesse daran, die Nutzung unserer Website statistisch auszuwerten, um
          unser Angebot zu verbessern, ohne dabei Daten unserer Besucher an Dritte weiterzugeben.
          Wir zählen, um zu verstehen, wie die Website genutzt wird. Dieses Interesse haben wir
          gegen Ihre Rechte und Interessen abgewogen; die Daten werden auf das dafür Erforderliche
          beschränkt. Sie können der Verarbeitung jederzeit widersprechen, indem Sie in Ihrem
          Browser „Do Not Track“ oder „Global Privacy Control“ aktivieren, oder indem Sie uns
          kontaktieren.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 id="cv" class="text-lg font-semibold text-text">Lebenslauf aus eigenem Dienst</h3>
        <p>
          Der Lebenslauf gehört nicht zur Website selbst. Wenn Sie die Seite mit dem Lebenslauf
          öffnen, ruft Ihr Browser den Lebenslauf nach dem Laden der Seite bei dieser Website ab,
          mit der Angabe der Sprache (<code>de</code> oder <code>en</code>). Die API dieser Website
          liest ihn von einem eigenen Dienst, den wir selbst betreiben (cvd). Den Dienst ruft der
          Server der Website auf, nicht Ihr Browser: Ihr Browser spricht nur mit dieser Website. Die
          Anfrage an cvd enthält neben technischen Kopfzeilen des Servers, die nicht von Ihrer
          Anfrage stammen, nur die Sprache (<code>de</code> oder <code>en</code>), die Angabe, ob
          das Dokument oder die PDF-Datei gelesen wird, und beim Dokument gegebenenfalls die
          Versionskennung (ETag) der zuletzt gelesenen Kopie. Von Ihnen wird nichts weitergegeben,
          weder Ihre IP-Adresse noch Ihr User-Agent noch eine andere Angabe Ihrer Anfrage. cvd sieht
          nur die Adresse des Servers der Website. Die Website ruft cvd nur auf, wenn wir einen
          solchen Dienst für sie konfiguriert haben.
        </p>
        <p>
          Der Server ruft cvd auf, wenn der Lebenslauf abgerufen wird und die Kopie älter als eine
          Minute ist, und wenn die PDF-Datei abgerufen wird. cvd erfährt dadurch den Zeitpunkt eines
          Abrufs, aber nicht, wer ihn ausgelöst hat. Die API hält das zuletzt gelesene Dokument im
          Arbeitsspeicher der Anwendung vor, je Sprache eine Kopie. Sie behandelt die Kopie eine
          Minute lang als aktuell und liefert sie weiter aus, solange cvd nicht oder nicht
          verwertbar antwortet. Die Kopie enthält keine Daten über Sie. Beim Neustart der Anwendung
          geht sie verloren. Die API speichert die PDF-Datei nicht zwischen. Ihr Browser oder ein
          gemeinsam genutzter Zwischenspeicher darf sie bis zu 60 Sekunden behalten.
        </p>
        <p>
          Die Abrufe des Lebenslaufs bei der API erscheinen im Zugriffsprotokoll der Anwendung
          (siehe „Server-Log-Dateien“) und im Zugriffsprotokoll des Ingress.
        </p>
      </div>

      <!-- Draft: the owner reviews this section before it goes live. -->
      <div class="flex flex-col gap-3">
        <h3 id="contact-form" class="text-lg font-semibold text-text">Kontaktformular</h3>
        <p>
          Wenn Sie uns über das Kontaktformular auf der Seite „Kontakt“ schreiben, verarbeiten wir
          die Angaben, die Sie eingeben: Ihren Namen, Ihre E-Mail-Adresse und Ihre Nachricht.
          Außerdem prüft unser Server, ob Sie das Häkchen für Ihre Einwilligung gesetzt haben, und
          übernimmt die Sprache der Seite für die Beschriftung der E-Mail. Unser Server schreibt aus
          Ihren Angaben eine E-Mail und sendet sie an unser Postfach. Ihre IP-Adresse und Ihr
          User-Agent stehen nicht in der E-Mail. Unser Server speichert Ihre Nachricht nicht, er
          sendet sie nur weiter.
        </p>
        <p>
          Wir verwenden diese Angaben nur, um Ihre Anfrage zu beantworten. Rechtsgrundlage ist Ihre
          Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO, die Sie mit dem Häkchen im Formular erteilen
          und jederzeit für die Zukunft widerrufen können. Soweit Ihre Anfrage mit einem Vertrag
          oder mit vorvertraglichen Maßnahmen zusammenhängt, ist es Art. 6 Abs. 1 lit. b DSGVO. Wie
          lange die E-Mail bei uns bleibt, steht im Abschnitt „Anfrage per E-Mail oder Telefon“.
        </p>
        <p>
          Empfänger ist nur der Websitebetreiber. Die E-Mail gelangt über den Mailserver
          mail.ostendorf.cloud in unser Postfach, die Verbindung dorthin ist verschlüsselt
          (STARTTLS). Weitere Empfänger gibt es nicht.
        </p>
        <p>
          Zum Schutz vor Spam löst Ihr Browser eine kleine Rechenaufgabe (Proof of Work). Sobald Sie
          ein Feld des Formulars anklicken, fragt Ihr Browser bei unserem Server eine Aufgabe an und
          löst sie in einem Hintergrundprozess (Web Worker) auf Ihrem Gerät. Den Programmcode dafür
          lädt Ihr Browser von unserer eigenen Domain. Das Ergebnis geht mit Ihrer Nachricht an
          unseren Server. Es kommt kein Captcha-Dienst und kein Dienst eines Dritten zum Einsatz.
          Unser Server signiert die Aufgabe mit einem geheimen Schlüssel und legt sie nicht für Sie
          ab. Im Arbeitsspeicher der Anwendung merkt er sich nur eine Kennung jeder gelösten
          Aufgabe, damit keine Lösung zweimal gilt. Diese Kennung hat keinen Bezug zu Ihnen.
        </p>
        <p>
          Zum Schutz vor Missbrauch begrenzt unser Server, wie oft Aufgaben angefordert und
          Nachrichten gesendet werden. Dafür zählt er die Aufrufe je IP-Adresse, bei IPv6-Adressen
          je Netz /64. Diese Zähler liegen nur im Arbeitsspeicher der Anwendung. Sie werden nicht
          auf einen Datenträger und nicht in eine Protokolldatei geschrieben und sind nach einem
          Neustart der Anwendung weg. Außerdem gilt eine Höchstzahl an Nachrichten für die ganze
          Website je Stunde. Diese Zahl hat keinen Bezug zu einer Person. Die Rechtsgrundlage für
          den Spamschutz und die Begrenzung ist Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
          berechtigtes Interesse, die Website und unser Postfach vor Missbrauch zu schützen.
        </p>
        <p>Das Formular setzt kein Cookie und speichert nichts in Ihrem Browser.</p>
      </div>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Anfrage per E-Mail oder Telefon</h3>
        <p>
          Wenn Sie uns per E-Mail oder Telefon kontaktieren, wird Ihre Anfrage inklusive aller
          daraus hervorgehenden personenbezogenen Daten (Name, Telefonnummer, Anfrage) zum Zwecke
          der Bearbeitung Ihres Anliegens bei uns gespeichert und verarbeitet. Diese Daten geben wir
          nicht ohne Ihre Einwilligung weiter.
        </p>
        <p>
          Die Verarbeitung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO, sofern
          Ihre Anfrage mit der Erfüllung eines Vertrags zusammenhängt oder zur Durchführung
          vorvertraglicher Maßnahmen erforderlich ist. In allen übrigen Fällen beruht die
          Verarbeitung auf unserem berechtigten Interesse an der effektiven Bearbeitung der an uns
          gerichteten Anfragen (Art. 6 Abs. 1 lit. f DSGVO) oder auf Ihrer Einwilligung (Art. 6 Abs.
          1 lit. a DSGVO) sofern diese abgefragt wurde; die Einwilligung ist jederzeit widerrufbar.
        </p>
        <p>
          Die von Ihnen an uns per Kontaktanfragen übersandten Daten verbleiben bei uns, bis Sie uns
          zur Löschung auffordern, Ihre Einwilligung zur Speicherung widerrufen oder der Zweck für
          die Datenspeicherung entfällt (z. B. nach abgeschlossener Bearbeitung Ihres Anliegens).
          Zwingende gesetzliche Bestimmungen – insbesondere gesetzliche Aufbewahrungsfristen –
          bleiben unberührt.
        </p>
      </div>
    </section>

    <section class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold text-text">5. Links zu anderen Websites</h2>

      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold text-text">Links zu anderen Anbietern</h3>
        <p>
          Auf dieser Website verlinken wir auf unsere eigenen Websites ostendorf.dev und
          ostendorf.tech sowie im Lebenslauf auf die Repositories einzelner Projekte bei GitHub.
        </p>
        <p>
          Es handelt sich um einfache Links. Plugins, „Like“-Buttons oder andere Elemente dieser
          Dienste sind auf unserer Website nicht eingebunden, sodass beim Besuch unserer Website
          keine Daten an diese Anbieter übermittelt werden. Erst wenn Sie einen Link anklicken,
          werden Sie auf die Seite des jeweiligen Anbieters weitergeleitet; ab dann gelten dessen
          Datenschutzbestimmungen.
        </p>
        <p>
          Die Links zur Telefonnummer und zur E-Mail-Adresse öffnen die Telefon- bzw. Mailanwendung
          Ihres Geräts. Dabei werden von dieser Website keine Daten übermittelt.
        </p>
      </div>
    </section>
  </div>
</template>
