<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="site-wishlist" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">wishlist</h2>
      <!-- legal-change: site-wishlist -->
      <p>Dieser Abschnitt gilt für die Website wishlist. Er ergänzt die allgemeinen Abschnitte oben.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Konto und Anmeldung</h3>
        <p>
          Wer Listen verwalten möchte, kann ein Konto als Besitzerin oder Besitzer anlegen, solange die
          Registrierung geöffnet ist. Sie kann geschlossen sein. Als Anmeldename fragt das Formular nach Ihrer
          E-Mail-Adresse. Der Server prüft das Format nicht. Das Konto ist durch ein Passwort und durch einen
          Code aus einer Authenticator-App (TOTP) gesichert. Ohne Konto ist keine Anmeldung möglich.
        </p>
        <p>
          Die Daten Ihres Kontos verarbeiten wir auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO, zur Erfüllung
          des Vertrags über das Konto, das Sie angefordert haben.
        </p>
        <p>
          Der Server speichert in der Datenbank: den Anmeldenamen so, wie Sie ihn eingeben, und ein zweites
          Mal in Kleinbuchstaben, damit eine Adresse nicht zwei Konten ergibt, das Passwort nur als
          Argon2id-Hash und nie im Klartext, das TOTP-Geheimnis, einen Zähler des zuletzt verwendeten Codes,
          der die erneute Verwendung eines Codes verhindert, und den Zeitpunkt der Anlage. Dazu kommen eine
          interne Nummer des Kontos, eine zufällige Kennung und eine Markierung, mit der ein Konto gesperrt
          werden kann. Die Markierung setzt derzeit nichts. Das TOTP-Geheimnis liegt in der Datenbank
          unverschlüsselt.
        </p>
        <p>
          Eine Registrierung gilt erst mit dem ersten gültigen Code als bestätigt. Bei der nächsten
          Registrierung löscht der Server automatisch Konten, die nie bestätigt wurden, älter als 24 Stunden
          sind und zu denen keine Liste gehört. Bis dahin kann ein solches Konto länger als 24 Stunden
          bestehen.
        </p>
        <p>
          Wenn Sie sich anmelden oder Ihre Registrierung bestätigen, setzt der Server das Cookie
          <code>__Host-session</code>. Es ist technisch notwendig, damit Sie angemeldet bleiben. Es enthält
          nur eine Kennung, ist für Skripte der Seite nicht lesbar (HttpOnly), wird nur über HTTPS gesendet
          (Secure), gilt nur für diese Domain und hat SameSite Lax. Es hat kein Ablaufdatum und Ihr Browser
          löscht es beim Schließen. Der Server beendet die Sitzung nach 2 Stunden ohne Nutzung, spätestens
          nach 12 Stunden. Die Sitzung mit der Kennung, der Kontonummer und dem Anmeldenamen liegt nur im
          Arbeitsspeicher des Servers. Beim Abmelden entfernt der Server sie und das Cookie. Ein Neustart des
          Servers beendet alle Sitzungen.
        </p>
        <p>
          Die Seite hält ein CSRF-Token, das der Server für Ihre Sitzung erzeugt, nur im Arbeitsspeicher. Es
          wird nicht im Browser gespeichert.
        </p>
        <p>
          Für die Routen zum Registrieren, Bestätigen und Anmelden begrenzt der Server die Versuche mehrfach:
          je Adresse (5 pro Minute), je Anmeldename und Adresse (10 in 15 Minuten) und je Anmeldename allein
          (100 pro Stunde). Er hält dafür die Adressen der Verbindungen und die Anmeldenamen, diese nur als
          SHA-256-Wert, bis zu 100000 Einträge je Zähler, nur im Arbeitsspeicher. Ein Eintrag wird spätestens
          bei einer der nächsten Anfragen entfernt, nachdem sein Zähler wieder voll aufgefüllt ist (nach etwa
          einer Minute, 15 Minuten oder einer Stunde, je nach Zähler), oder bei einem Neustart des Servers.
          Der Server räumt nicht von sich aus auf, sondern nur, wenn eine Anfrage eintrifft.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Anmeldung über einen Identitätsanbieter</h3>
        <p>
          Wenn der Betreiber einen externen Identitätsanbieter (OpenID Connect) eingerichtet hat, bietet die
          Anmeldeseite zusätzlich die Anmeldung über diesen Anbieter an. Dann leitet Ihr Browser Sie zur
          Anmeldung auf die Seite des Anbieters weiter. Dort geben Sie Ihre Daten beim Anbieter ein, nicht bei
          uns. Der Server ruft den Anbieter außerdem selbst ab, um die Anmeldung zu prüfen. Er fordert dabei
          die Angaben openid, profile und email an. Welche Daten der Anbieter verarbeitet, regelt dessen
          eigene Datenschutzerklärung.
        </p>
        <p>
          Für diese Anmeldung setzt der Server beim Start das Cookie
          <code>__Host-login</code>. Es ist technisch notwendig, enthält einen signierten Zustand der
          Anmeldung (Prüfwerte gegen Fälschung und Wiederholung), ist für Skripte der Seite nicht lesbar
          (HttpOnly), wird nur über HTTPS gesendet (Secure), gilt nur für diese Domain und hat SameSite Lax.
          Es hat kein Ablaufdatum, der Server akzeptiert es höchstens 10 Minuten und entfernt es, sobald der
          Anbieter Sie zurückleitet. Danach setzt der Server das Cookie <code>__Host-session</code> wie oben
          beschrieben.
        </p>
        <p>
          Meldet sich eine Identität erstmals an, legt der Server nur dann ein Konto für sie an, wenn die
          Registrierung geöffnet ist. Ist sie geschlossen, wird die Anmeldung abgelehnt und nichts
          gespeichert. Für ein solches Konto speichert der Server in der Datenbank den Aussteller (Issuer) des
          Anbieters, die Kennung Ihrer Identität beim Anbieter (Subject) und den Zeitpunkt der Verknüpfung,
          zusammen mit einer internen Kontonummer, einer zufälligen Kennung und einem Benutzernamen der Form
          owner-Nummer. Ihre E-Mail-Adresse und Ihren Namen vom Anbieter speichert der Server nicht in der
          Datenbank. Die Zuordnung erfolgt allein über Aussteller und Subject, nie über die E-Mail-Adresse.
          Die Daten verarbeiten wir auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO. Sie werden mit dem Konto
          gelöscht.
        </p>
        <p>
          Die Sitzung im Arbeitsspeicher des Servers enthält bei dieser Anmeldung zusätzlich den Benutzernamen
          oder, falls er fehlt, die E-Mail-Adresse, die der Anbieter übermittelt, und das ID-Token des
          Anbieters. Das ID-Token dient allein dazu, dem Anbieter beim Abmelden mitzuteilen, welche Anmeldung
          endet. Es gelangt nur beim Abmelden in Ihren Browser, und zwar als Teil der Abmelde-Adresse des
          Anbieters (Parameter id_token_hint). Ihr Browser sendet es an die Abmeldeseite des Anbieters, soweit
          dieser eine hat, und wir speichern es dort nicht. Beim Abmelden entfernt der Server die Sitzung. Die
          Abmeldung beim Anbieter selbst liegt in dessen Verantwortung.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Inhalte Ihres Kontos</h3>
        <p>
          Mit einem Konto können Sie Listen und Wünsche anlegen. Der Server speichert sie in der Datenbank,
          bis Sie sie löschen. Zu einer Liste gehören: Titel, Anlass, Datum des Ereignisses, Begrüßungstext,
          die Markierung, ob sie archiviert ist, sowie der Zeitpunkt der Anlage und der letzten Änderung. Zu
          einem Wunsch gehören: Titel, Beschreibung, Internetadresse, Adresse eines Bildes, Geschäft, Preis
          mit Währung, Priorität, Anzahl, die Reihenfolge in der Liste, die Markierung, ob er archiviert ist,
          sowie der Zeitpunkt der Anlage und der letzten Änderung. Diese Angaben tragen Sie selbst ein oder
          übernehmen sie aus dem Import eines Produktlinks, den Sie selbst auslösen (siehe unten).
        </p>
        <p>
          Die Zeile Ihres Kontos in der Datenbank enthält außerdem einen Benutzernamen der Form owner-Nummer,
          der ohne Ihre Anmeldedaten vergeben wird, und den Zeitpunkt der letzten Nutzung. Die Sitzung im
          Arbeitsspeicher enthält zusätzlich den Zeitpunkt ihrer Ausstellung, der letzten Nutzung und ihres
          Ablaufs.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Import eines Produktlinks</h3>
        <p>
          Wenn Sie im Wunschformular einen Produktlink importieren, ruft der Server diesen Link ab, und nur
          diesen. Leitet das Geschäft auf eine andere Adresse weiter, folgt der Server bis zu drei solcher
          Weiterleitungen. Bei dem Abruf sendet der Server weder Cookies noch Daten Ihres Kontos. Das Geschäft
          sieht die Adresse des Servers, nicht Ihre. Aus der abgerufenen Seite entnimmt der Server Titel,
          Beschreibung, Name des Geschäfts, Preis mit Währung und die Adresse eines Bildes. Das Formular
          übernimmt sie nur in Felder, die noch leer sind. Die Bildadresse zeigt es nicht an, es speichert sie
          mit dem Wunsch. Gespeichert wird erst, wenn Sie den Wunsch speichern. Die abgerufene Seite selbst
          speichert der Server nicht. Das Bild selbst ruft der Server weder ab noch speichert er es, er
          speichert nur dessen Adresse.
        </p>
        <p>
          Scheitert der Abruf, schreibt der Server eine Zeile in sein Protokoll mit dem Namen des Rechners aus
          dem Link (der Host) und einem groben Grund, zum Beispiel Zeitüberschreitung oder Adresse nicht
          erreichbar. Pfad, Parameter und Inhalt der Seite stehen nicht darin. Für diese Abrufe zählt der
          Server außerdem je Konto die Anfragen (höchstens 10 pro Minute). Er hält dafür die Kontonummer, bis
          zu 10000 Einträge, nur im Arbeitsspeicher. Ein Neustart des Servers setzt die Zähler zurück.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Bilder zu Wünschen</h3>
        <p>
          Ist das Hochladen von Bildern eingerichtet, können Sie zu einem Wunsch ein Bild von Ihrem Gerät
          hochladen (PNG, JPEG, GIF oder WebP, höchstens 5 MiB). Der Server prüft die Bytes, speichert das
          Bild in einem Objektspeicher und liefert es über diese Website aus, an Sie und an die Gäste einer
          geteilten Liste, zu der der Wunsch gehört (siehe unten). Der Dateiname wird nicht gespeichert. Das
          Bild bleibt unverändert, Angaben im Bild selbst, etwa Aufnahmeort oder Kameradaten, bleiben also
          erhalten. Die Adresse eines Bildes aus einem früheren Import wird beim Hochladen entfernt. Das Bild
          bleibt, bis Sie es ersetzen oder entfernen oder den Wunsch oder die Liste löschen.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">API-Token für einen Assistenten</h3>
        <p>
          Mit einem Konto können Sie ein API-Token erzeugen, mit dem ein Assistent Ihrer Wahl Ihre Listen
          lesen und, wenn Sie es erlauben, Wünsche darauf hinzufügen, ändern und entfernen kann. Sie können
          bis zu 10 Token gleichzeitig haben, etwa eines je Assistent, und ein neues widerruft kein anderes.
          Der Server speichert in der Datenbank den SHA-256-Wert des Tokens, nie das Token selbst, den Namen,
          den Sie ihm geben, ob es nur lesen oder auch schreiben darf, den Zeitpunkt der Erstellung, das
          Ablaufdatum (90 Tage, wenn Sie nichts anderes wählen) und den Zeitpunkt des Widerrufs. Der Assistent
          sieht keine Reservierungen, Beteiligungen, Kommentare oder Namen von Gästen. Ein widerrufenes Token
          und seine Aufzeichnungen werden entfernt, wenn Sie ein späteres Token erzeugen, frühestens 90 Tage
          nach dem Widerruf. Löschen Sie Ihr Konto, werden sie mit gelöscht.
        </p>
        <p>
          Der Server zeichnet jeden Werkzeugaufruf eines gültigen Tokens auf: den Zeitpunkt, das Token, den
          Namen des Werkzeugs (etwa add_item), die Nummer der betroffenen Liste oder des Wunsches und das
          Ergebnis (erledigt, abgelehnt oder fehlgeschlagen). Eine Anfrage mit einem widerrufenen oder
          abgelaufenen Token wird abgewiesen, bevor ein Werkzeug läuft. Dazu zeichnet der Server den
          Zeitpunkt, das Token und den Grund (widerrufen oder abgelaufen) auf, ohne das Token selbst.
          Höchstens 60 solche Aufzeichnungen je Token und Minute legt der Server an. Diese Aufzeichnung kann
          in seltenen Fällen ausfallen, etwa bei hoher Last. Eine Anfrage mit einem Token, das der Server
          nicht kennt, hinterlässt keine Aufzeichnung. Die Aufzeichnungen enthalten keine IP-Adresse und
          keinen Inhalt eines Wunsches. Sie dienen dazu nachzuvollziehen, was ein Token getan hat und wann es
          abgewiesen wurde, werden in der App nicht angezeigt und nicht an Dritte weitergegeben.
        </p>
        <p>
          Zum Schutz des Zugangs zählt der Server die Aufrufe je Token (höchstens 60 pro Minute) und die
          Anfragen mit fehlendem oder ungültigem Token je IP-Adresse (höchstens 10 in 15 Minuten). Diese
          Zähler existieren ausschließlich im Arbeitsspeicher des Servers, je bis zu 10000 Einträge. Ein
          Neustart des Servers setzt sie zurück.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Link zum Teilen einer Liste</h3>
        <p>
          Zu einer Liste kann die Besitzerin oder der Besitzer einen Link zum Teilen erzeugen. Der Link
          enthält eine zufällige Kennung. Die Besitzerin oder der Besitzer kann ihn jederzeit widerrufen und
          eine neue Kennung erzeugen, wodurch die alte ungültig wird.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Geteilte Listen als Gast</h3>
        <p>
          Wer den Link zu einer geteilten Liste öffnet, braucht kein Konto und muss zum Öffnen nichts
          eingeben. Der Server zeigt die Liste mit ihren Wünschen: Titel, Anlass, Datum, Begrüßungstext, den
          Namen der Besitzerin oder des Besitzers und die Angaben zu den Wünschen. Eine Anmeldung ist dafür
          nicht nötig, und eine angemeldete Sitzung wird auf dieser Seite nur gelesen, um der Besitzerin oder
          dem Besitzer einer Liste diese Liste unter dem eigenen Link nicht zu zeigen.
        </p>
        <p>
          Hat die Besitzerin oder der Besitzer zu einem Wunsch ein Bild hochgeladen, liefert der Server dieses
          Bild an jeden aus, der den Link der Liste kennt. Der Abruf eines Bildes setzt kein Cookie und
          schreibt nichts in die Datenbank.
        </p>
        <p>
          Damit der Server Sie bei einem späteren Besuch wiedererkennt, setzt er beim Öffnen einer gültigen
          Liste das Cookie <code>__Host-guest</code>. Es enthält nur einen zufällig erzeugten Schlüssel und
          keine Angabe zu Ihrer Person. Es ist für Skripte der Seite nicht lesbar (HttpOnly), wird nur über
          HTTPS gesendet (Secure), gilt nur für diese Domain und hat SameSite Lax. Sein Pfad ist /, deshalb
          gilt ein Schlüssel für alle geteilten Listen, die Sie mit diesem Browser öffnen. Es läuft nach 365
          Tagen ab, und jeder erfolgreiche Besuch verlängert es. Ein Link, der nichts öffnet, setzt kein
          Cookie. Den Schlüssel gibt der Server nur als SHA-256-Wert an die Datenbank weiter. Sie können das
          Cookie jederzeit in Ihrem Browser löschen, dann sieht Sie der Server beim nächsten Besuch als neuen
          Gast und Sie können frühere Reservierungen und Kommentare mit diesem Browser nicht mehr zurücknehmen
          oder löschen.
        </p>
        <p>
          Wenn Sie einen Wunsch reservieren, speichert der Server in der Datenbank den SHA-256-Wert Ihres
          Schlüssels, den Wunsch, die Anzahl und den Zeitpunkt. Einen Namen verlangt die Reservierung nicht.
          Andere Gäste derselben Liste sehen nur, dass der Wunsch vergeben ist. Die Besitzerin oder der
          Besitzer der Liste erfährt nicht, dass reserviert wurde und von wem, und die Antworten für die
          Besitzerin oder den Besitzer enthalten keine Angabe dazu. Sie können Ihre Reservierung jederzeit
          wieder freigeben, dann wird die Zeile gelöscht.
        </p>
        <p>
          Wenn Sie sich an einem Wunsch beteiligen, speichert der Server den SHA-256-Wert Ihres Schlüssels,
          den Wunsch, den Betrag in Cent, den Namen, den Sie freiwillig dazu angeben, und den Zeitpunkt.
          Andere Gäste derselben Liste sehen Betrag und Namen. Die Besitzerin oder der Besitzer der Liste
          erfährt weder, dass es Beteiligungen gibt, noch deren Beträge, Namen oder Summe. Solange die Liste
          offen ist, können Sie Ihre Beteiligung ändern. Sie können sie jederzeit zurücknehmen, auch wenn die
          Liste geschlossen ist. Erst die Rücknahme löscht die Zeile.
        </p>
        <p>
          Wenn Sie einen Kommentar zu einem Wunsch schreiben, speichert der Server den Text, den Namen, den
          Sie freiwillig dazu angeben, den Zeitpunkt, den Wunsch und den SHA-256-Wert Ihres Schlüssels. Andere
          Gäste derselben Liste sehen Text, Namen und Zeitpunkt. Die Besitzerin oder der Besitzer der Liste
          kann Ihren Kommentar lesen, mit dem Namen, den Sie angegeben haben, und dem Zeitpunkt, aber ohne den
          Schlüssel und ohne zu erfahren, ob Sie einen Wunsch reserviert haben. Die Besitzerin oder der
          Besitzer kann darauf antworten. Die Antwort wird mit Bezug auf Ihren Kommentar gespeichert und nur
          dem Gast angezeigt, der den Kommentar geschrieben hat, nicht den anderen Gästen. Das Formular weist
          vor dem Absenden darauf hin. Geben Sie keine Angaben ein, die Sie nicht teilen möchten. Sie können
          Ihren Kommentar mit diesem Browser jederzeit löschen, dann wird auch die Antwort darauf gelöscht.
          Reservierungen, Beteiligungen und Kommentare werden außerdem gelöscht, wenn die Besitzerin oder der
          Besitzer den Wunsch oder die Liste löscht.
        </p>
        <p>
          Die Verarbeitung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein berechtigtes
          Interesse daran, Gäste einer geteilten Liste bei einem späteren Besuch wiederzuerkennen und ihnen zu
          ermöglichen, Wünsche abzustimmen und sich darüber auszutauschen. Ein Link, der unbekannt, widerrufen
          oder fehlerhaft ist, führt immer zur selben Antwort, ohne Hinweis auf den Grund.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links zu anderen Anbietern</h3>
        <p>
          Auf dieser Website verlinken wir selbst auf keine anderen Anbieter. Zu einem Wunsch kann die
          Besitzerin oder der Besitzer einer Liste eine Internetadresse eintragen, meist die eines Geschäfts.
          Sie erscheint in der Liste als Link, auch für Gäste einer geteilten Liste. Plugins oder andere
          Elemente dieser Anbieter sind auf unserer Website nicht eingebunden, sodass beim Besuch unserer
          Website keine Daten an diese Anbieter übermittelt werden. Erst wenn Sie einen solchen Link
          anklicken, öffnet er sich in einem neuen Tab; ab dann gelten die Datenschutzbestimmungen des
          jeweiligen Anbieters. Für den Inhalt dieser Seiten sind deren Betreiber verantwortlich.
        </p>
        <p>
          Die Links zur Telefonnummer und zur E-Mail-Adresse öffnen die Telefon- bzw. Mailanwendung Ihres
          Geräts. Dabei werden von dieser Website keine Daten übermittelt.
        </p>
      </div>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="site-wishlist" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">wishlist</h2>
      <!-- legal-change: site-wishlist -->
      <p>This section applies to the website wishlist. It adds to the general sections above.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Account and sign in</h3>
        <p>
          Anyone who wants to manage lists can create an account as an owner, as long as registration is open.
          It can be closed. As the sign in name, the form asks for your email address. The server does not
          check the format. The account is secured by a password and a code from an authenticator app (TOTP).
          Without an account, no sign in is possible.
        </p>
        <p>
          We process the data of your account on the basis of Art. 6(1)(b) GDPR, to perform the contract about
          the account you requested.
        </p>
        <p>
          The server stores in the database: the sign in name as you enter it, and a second time in lower case
          so that one address cannot create two accounts, the password only as an Argon2id hash and never in
          plain text, the TOTP secret, a counter of the last code used, which prevents a code from being used
          again, and the time of creation. In addition there are an internal account number, a random ID and a
          flag with which an account can be blocked. The flag currently sets nothing. The TOTP secret is
          stored unencrypted in the database.
        </p>
        <p>
          A registration counts as confirmed only with the first valid code. At the next registration, the
          server automatically deletes accounts that were never confirmed, are older than 24 hours and have no
          list. Until then, such an account can exist for longer than 24 hours.
        </p>
        <p>
          When you sign in or confirm your registration, the server sets the cookie
          <code>__Host-session</code>. It is technically necessary so that you stay signed in. It contains
          only an ID, cannot be read by scripts of the page (HttpOnly), is sent only over HTTPS (Secure),
          applies only to this domain and has SameSite Lax. It has no expiry date and your browser deletes it
          when you close it. The server ends the session after 2 hours without use, after 12 hours at the
          latest. The session with the ID, the account number and the sign in name exists only in the working
          memory of the server. When you sign out, the server removes it and the cookie. A restart of the
          server ends all sessions.
        </p>
        <p>
          The page keeps a CSRF token that the server creates for your session only in working memory. It is
          not stored in the browser.
        </p>
        <p>
          For the routes for registering, confirming and signing in, the server limits attempts several times:
          per address (5 per minute), per sign in name and address (10 in 15 minutes) and per sign in name
          alone (100 per hour). For this it keeps the addresses of the connections and the sign in names,
          these only as a SHA-256 value, up to 100000 entries per counter, only in working memory. An entry is
          removed at the latest at one of the next requests after its counter has refilled completely (after
          about a minute, 15 minutes or an hour, depending on the counter), or when the server restarts. The
          server does not tidy up on its own, only when a request arrives.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Sign in through an identity provider</h3>
        <p>
          If the operator has set up an external identity provider (OpenID Connect), the sign in page also
          offers signing in through this provider. Your browser then sends you to the provider’s page to sign
          in. There you enter your data with the provider, not with us. The server also calls the provider
          itself to verify the sign in. It requests the details openid, profile and email. The provider’s own
          privacy policy governs which data the provider processes.
        </p>
        <p>
          For this sign in, the server sets the cookie <code>__Host-login</code> at the start. It is
          technically necessary, contains a signed state of the sign in (check values against forgery and
          replay), cannot be read by scripts of the page (HttpOnly), is sent only over HTTPS (Secure), applies
          only to this domain and has SameSite Lax. It has no expiry date, the server accepts it for 10
          minutes at most and removes it as soon as the provider sends you back. After that the server sets
          the cookie <code>__Host-session</code> as described above.
        </p>
        <p>
          When an identity signs in for the first time, the server creates an account for it only if
          registration is open. If it is closed, the sign in is rejected and nothing is stored. For such an
          account, the server stores in the database the issuer of the provider, the ID of your identity at
          the provider (subject) and the time of the link, together with an internal account number, a random
          ID and a user name of the form owner-number. The server does not store your email address and your
          name from the provider in the database. The match is made by issuer and subject alone, never by
          email address. We process the data on the basis of Art. 6(1)(b) GDPR. It is deleted with the
          account.
        </p>
        <p>
          For this sign in, the session in the server’s working memory additionally contains the user name or,
          if it is missing, the email address that the provider sends, and the provider’s ID token. The ID
          token serves only to tell the provider, when you sign out, which sign in ends. It reaches your
          browser only when you sign out, as part of the provider’s sign out address (parameter
          id_token_hint). Your browser sends it to the provider’s sign out page, if the provider has one, and
          we do not store it there. When you sign out, the server removes the session. Signing out at the
          provider itself is the provider’s responsibility.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Content of your account</h3>
        <p>
          With an account you can create lists and wishes. The server stores them in the database until you
          delete them. A list consists of: title, occasion, date of the event, greeting text, the flag whether
          it is archived, and the time of creation and last change. A wish consists of: title, description,
          web address, address of a picture, shop, price with currency, priority, quantity, the position in
          the list, the flag whether it is archived, and the time of creation and last change. You enter this
          information yourself or take it from the import of a product link that you trigger yourself (see
          below).
        </p>
        <p>
          The row of your account in the database also contains a user name of the form owner-number, which is
          assigned without your sign in data, and the time of last use. The session in working memory
          additionally contains the time it was issued, last used and expires.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Import of a product link</h3>
        <p>
          If you import a product link in the wish form, the server fetches this link, and only this one. If
          the shop redirects to another address, the server follows up to three such redirects. During the
          fetch the server sends neither cookies nor data of your account. The shop sees the server’s address,
          not yours. From the page fetched, the server takes title, description, name of the shop, price with
          currency and the address of a picture. The form takes them over only into fields that are still
          empty. It does not display the picture address, it stores it with the wish. Storing happens only
          when you save the wish. The server does not store the page fetched. The server neither fetches nor
          stores the picture itself, it stores only its address.
        </p>
        <p>
          If the fetch fails, the server writes a line to its log with the name of the machine from the link
          (the host) and a rough reason, for example timeout or address not reachable. Path, parameters and
          content of the page are not in it. For these fetches the server also counts the requests per account
          (at most 10 per minute). For this it keeps the account number, up to 10000 entries, only in working
          memory. A restart of the server resets the counters.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Pictures for wishes</h3>
        <p>
          If uploading pictures is set up, you can upload a picture from your device for a wish (PNG, JPEG,
          GIF or WebP, at most 5 MiB). The server checks the bytes, stores the picture in an object store and
          delivers it through this website, to you and to the guests of a shared list that the wish belongs to
          (see below). The file name is not stored. The picture stays unchanged, so information in the picture
          itself, such as the place of recording or camera data, is kept. The address of a picture from an
          earlier import is removed on upload. The picture stays until you replace or remove it or delete the
          wish or the list.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">API token for an assistant</h3>
        <p>
          With an account you can create an API token that lets an assistant of your choice read your lists
          and, if you allow it, add, change and remove wishes on them. You can have up to 10 tokens at a time,
          such as one per assistant, and a new one revokes no other. The server stores in the database the
          SHA-256 value of the token, never the token itself, the name you give it, whether it may only read
          or also write, the time of creation, the expiry (90 days unless you choose otherwise) and the time
          of revocation. The assistant cannot see reservations, contributions, comments or the names of
          guests. A revoked token and its records are removed when you create a later token, at the earliest
          90 days after the revocation. Deleting your account deletes them with it.
        </p>
        <p>
          The server records every tool call of a valid token: the time, the token, the name of the tool (such
          as add_item), the number of the list or wish concerned and the outcome (done, refused or failed). A
          request with a revoked or expired token is refused before any tool runs. For this the server records
          the time, the token and the reason (revoked or expired), without the token itself. The server makes
          at most 60 such records per token and minute. This record can fail in rare cases, such as under
          heavy load. A request with a token the server does not know leaves no record. The records hold no IP
          address and no content of a wish. They serve to trace what a token did and when it was refused, are
          not shown in the app and are not passed on to third parties.
        </p>
        <p>
          To protect the endpoint, the server counts calls per token (at most 60 per minute) and requests with
          a missing or invalid token per IP address (at most 10 in 15 minutes). These counters exist only in
          the working memory of the server, up to 10000 entries each. A restart of the server resets them.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Link for sharing a list</h3>
        <p>
          The owner can create a link for sharing for a list. The link contains a random ID. The owner can
          revoke it at any time and create a new ID, which makes the old one invalid.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Shared lists as a guest</h3>
        <p>
          Anyone who opens the link to a shared list needs no account and has to enter nothing to open it. The
          server shows the list with its wishes: title, occasion, date, greeting text, the name of the owner
          and the details of the wishes. No sign in is needed for this, and a signed in session is read on
          this page only so that the owner of a list is not shown this list under their own link.
        </p>
        <p>
          If the owner has uploaded a picture for a wish, the server delivers this picture to anyone who knows
          the link of the list. Fetching a picture sets no cookie and writes nothing to the database.
        </p>
        <p>
          So that the server can recognize you on a later visit, it sets the cookie
          <code>__Host-guest</code> when you open a valid list. It contains only a randomly generated key and
          no detail about you. It cannot be read by scripts of the page (HttpOnly), is sent only over HTTPS
          (Secure), applies only to this domain and has SameSite Lax. Its path is /, so one key applies to all
          shared lists you open with this browser. It expires after 365 days, and every successful visit
          extends it. A link that opens nothing sets no cookie. The server passes the key to the database only
          as a SHA-256 value. You can delete the cookie in your browser at any time. The server then sees you
          as a new guest on your next visit, and you can no longer withdraw or delete earlier reservations and
          comments with this browser.
        </p>
        <p>
          If you reserve a wish, the server stores in the database the SHA-256 value of your key, the wish,
          the quantity and the time. The reservation does not ask for a name. Other guests of the same list
          see only that the wish is taken. The owner of the list does not learn that something was reserved or
          by whom, and the answers for the owner contain no detail about it. You can release your reservation
          at any time, and the row is then deleted.
        </p>
        <p>
          If you contribute to a wish, the server stores the SHA-256 value of your key, the wish, the amount
          in cents, the name you give voluntarily and the time. Other guests of the same list see the amount
          and the name. The owner of the list learns neither that contributions exist nor their amounts, names
          or total. As long as the list is open, you can change your contribution. You can withdraw it at any
          time, even when the list is closed. Only the withdrawal deletes the row.
        </p>
        <p>
          If you write a comment on a wish, the server stores the text, the name you give voluntarily, the
          time, the wish and the SHA-256 value of your key. Other guests of the same list see text, name and
          time. The owner of the list can read your comment, with the name you gave and the time, but without
          the key and without learning whether you reserved a wish. The owner can reply to it. The reply is
          stored with a reference to your comment and shown only to the guest who wrote the comment, not to
          the other guests. The form points this out before you send it. Do not enter anything you do not want
          to share. You can delete your comment with this browser at any time, and the reply to it is then
          deleted as well. Reservations, contributions and comments are also deleted when the owner deletes
          the wish or the list.
        </p>
        <p>
          The processing is based on Art. 6(1)(f) GDPR. We have a legitimate interest in recognizing guests of
          a shared list on a later visit and in letting them coordinate wishes and talk about them. A link
          that is unknown, revoked or malformed always leads to the same answer, without a hint about the
          reason.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Links to other providers</h3>
        <p>
          On this website we ourselves link to no other providers. For a wish, the owner of a list can enter a
          web address, usually that of a shop. It appears in the list as a link, also for guests of a shared
          list. Plugins or other elements of these providers are not embedded on our website, so no data is
          passed to these providers when you visit our website. Only when you click such a link does it open
          in a new tab; from then on the privacy provisions of the respective provider apply. The operators of
          these pages are responsible for their content.
        </p>
        <p>
          The links for the phone number and the email address open the phone or mail application of your
          device. This website passes no data in doing so.
        </p>
      </div>
    </section>
  </div>
</template>
