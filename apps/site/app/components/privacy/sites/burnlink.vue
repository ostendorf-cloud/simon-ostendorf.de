<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="site-burnlink" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">burnlink</h2>
      <!-- legal-change: site-burnlink -->
      <p>Dieser Abschnitt gilt für die Website burnlink. Er ergänzt die allgemeinen Abschnitte oben.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Lokaler Speicher (Sprache und Farbdarstellung)</h3>
        <p>
          Wenn Sie auf dem Impressum oder der Datenschutzerklärung die Sprache wechseln, speichert Ihr Browser
          diese Wahl im lokalen Speicher (localStorage) auf Ihrem Gerät, unter dem Schlüssel „govue-language“.
          Wenn Sie über den Schalter in der Kopfzeile die Farbdarstellung wählen (hell, dunkel oder wie das
          System), speichert Ihr Browser auch diese Wahl dort, unter dem Schlüssel „govue-theme“. Beim
          nächsten Besuch liest Ihr Browser die Farbdarstellung dort wieder aus. Beide Wahlen werden nicht an
          unseren Server gesendet. Sie können sie in den Einstellungen Ihres Browsers löschen. Darüber hinaus
          speichern wir zurzeit, außer in den Datenbanken, die der folgende Abschnitt zu Link und Schlüssel
          nennt, keine weiteren Informationen in Ihrem Endgerät und greifen auch auf keine anderen dort
          gespeicherten Informationen zu. Wir setzen auch kein Device-Fingerprinting im Browser ein.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Link und Schlüssel im Browser</h3>
        <p>
          Beim Teilen und Öffnen eines Geheimnisses bleiben das Geheimnis, sein Klartext, der Schlüssel und
          eine Passphrase nur im Arbeitsspeicher der geöffneten Seite und werden nirgends gespeichert. Beim
          Verlassen der Seite löscht sie diese Inhalte aus dem Arbeitsspeicher. Nach dem Öffnen entfernt die
          Seite den Schlüssel aus der Adresszeile. Der Link selbst steht in der Zwischenablage, und Ihr
          Browser zeichnet ihn beim Laden der Seite samt Schlüssel in seinem Verlauf auf. Das Entfernen aus
          der Adresszeile löscht diesen Verlaufseintrag nicht. Ein noch nicht geöffneter Link kann daher von
          jemandem mit Zugriff auf Ihren Browser geöffnet werden.
        </p>
        <p>
          Die Seite eines Anfrage-Links (<code>/r/&#123;id&#125;</code>) öffnet beim Laden die
          IndexedDB-Datenbank „burnlink-request-links“ in Ihrem Browser und liest dort, ob Ihr Browser den
          Schlüssel zu diesem Anfrage-Link hält. Fehlt die Datenbank, legt Ihr Browser sie dabei an. Sie
          enthält die Schlüssel der Anfrage-Links, die Sie in diesem Browser erstellt haben. Die Startseite
          schreibt einen Schlüssel dorthin, sobald Sie einen Anfrage-Link erstellt haben. Hält Ihr Browser den
          Schlüssel, öffnet die Seite außerdem die Datenbank „burnlink-request-link-submissions“. Sie enthält
          die Einsendungen zu Ihren Anfrage-Links, die dieser Browser abgerufen hat. Die Datenbank speichert
          sie entschlüsselt, als Text oder als Dateiname, Dateityp und Dateidaten, und jeder mit Zugriff auf
          dieses Browserprofil kann sie lesen. Beide Datenbanken bleiben auf Ihrem Gerät und werden nicht an
          unseren Server gesendet. Sie können sie in den Einstellungen Ihres Browsers löschen, dann gehen die
          Schlüssel und die gespeicherten Einsendungen verloren.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Verschlüsselte Geheimnisse</h3>
        <p>
          Der Browser verschlüsselt ein Geheimnis mit der Web-Crypto-Schnittstelle, bevor etwas hochgeladen
          wird. Der Schlüssel steht in dem Teil des Links nach dem Zeichen #. Ein Browser sendet diesen Teil
          nicht an einen Server. Der Server erhält deshalb weder einen Schlüssel noch einen Klartext, auch
          keine Passphrase, keinen Dateinamen und keinen Dateiinhalt.
        </p>
        <p>Der Server speichert:</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            die verschlüsselten Daten genau so, wie sie ankamen, eine zufällige Kennung und den Zeitpunkt des
            Ablaufs. Der Server kann die Daten nicht entschlüsseln
          </li>
          <li>
            nur wenn der Absender eine Benachrichtigung wünscht: die Zieladresse der Benachrichtigung (siehe
            „Benachrichtigung beim Abruf“)
          </li>
        </ul>
        <p>Gespeichert wird in einem Redis-kompatiblen Speicher (Valkey), der zum Dienst gehört.</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Beim ersten Öffnen wird ein Geheimnis in demselben Schritt ausgeliefert und gelöscht. Ein zweiter
            Abruf erhält nichts.
          </li>
          <li>
            Wird es nicht geöffnet, läuft es mit seiner Lebensdauer ab. Der Absender wählt sie innerhalb der
            Grenzen, die der Betreiber einstellt. Ohne andere Einstellung liegen diese bei einer Minute bis
            sieben Tagen, und ohne Wahl gelten 24 Stunden. Mehr als 30 Tage lässt der Dienst nicht zu.
          </li>
          <li>
            Abgelaufene und geöffnete Geheimnisse sind im Datenspeicher nicht zu unterscheiden. Dass ein
            Geheimnis geöffnet wurde, halten nur die Protokolle fest (siehe „Server-Log-Dateien“).
          </li>
        </ul>
        <p>
          Die Speicherung erfolgt auf Grundlage von Art. 6 Abs. 1 lit. b DSGVO. Sie ist erforderlich, um die
          vom Absender gewünschte einmalige Weitergabe des Geheimnisses auszuführen.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Benachrichtigung beim Abruf</h3>
        <p>
          Der Absender kann eine Benachrichtigung wünschen, sobald sein Geheimnis zum ersten Mal geöffnet
          wird. Dafür gibt er entweder eine Webhook-Adresse oder eine E-Mail-Adresse an, nie beides. Die
          Zieladresse ist personenbezogen, wenn sie eine Person erkennen lässt. Folgendes gilt dafür.
        </p>
        <h4 class="font-semibold">Webhook</h4>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Nur wenn der Absender eine Benachrichtigung wünscht: die von ihm eingegebene Webhook-Adresse, im
            Klartext, unter derselben Kennung und mit derselben Lebensdauer wie das Geheimnis. Der Server kann
            diese Adresse lesen. Sie kann personenbezogene Daten enthalten. Sie wird beim ersten Öffnen
            gelöscht, spätestens mit dem Ablauf.
          </li>
          <li>
            Beim ersten Öffnen sendet der Server genau eine Anfrage an diese Adresse, mit der Kennung des
            Links und dem Zeitpunkt des Öffnens, nie mit dem Geheimnis. Bei einem Fehler wiederholt er sie
            höchstens zweimal. Die Adresse wird nicht protokolliert.
          </li>
          <li>
            Der Empfänger der Anfrage ist der Betreiber des vom Absender gewählten Dienstes. Er sieht die
            Kennung, den Zeitpunkt und die Internetadresse, von der unser Server sendet.
          </li>
        </ul>
        <h4 class="font-semibold">E-Mail</h4>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Nur wenn der Betreiber einen Mailserver eingerichtet hat und der Absender eine Benachrichtigung
            per E-Mail wünscht: die von ihm eingegebene E-Mail-Adresse, im Klartext, unter derselben Kennung
            und mit derselben Lebensdauer wie das Geheimnis. Der Server kann diese Adresse lesen. Sie ist
            personenbezogen, und es kann die Adresse einer anderen Person als des Absenders sein. Sie wird
            beim ersten Öffnen gelöscht, spätestens mit dem Ablauf.
          </li>
          <li>
            Beim ersten Öffnen sendet der Server genau eine E-Mail mit festem Text an diese Adresse. Sie nennt
            die Kennung des Links und den Zeitpunkt des Öffnens, nie das Geheimnis, nie den Link und nichts
            über die Person, die es geöffnet hat. Bei einem Fehler wiederholt der Server den Versand höchstens
            zweimal.
          </li>
          <li>
            Die Mail läuft über den Mailserver des Betreibers, ausschließlich über eine verschlüsselte
            Verbindung. Dieser Mailserver und der Anbieter des Postfachs sehen die Adresse und die Mail. Die
            Adresse wird nicht protokolliert.
          </li>
          <li>
            Um den Versand zu begrenzen (höchstens drei Mails je Adresse und eine Höchstzahl je Stunde für den
            gesamten Dienst), zählt der Server im Datenspeicher des Dienstes (Redis oder Valkey), wie viele
            Mails eine Adresse in der laufenden Stunde erhielt. Er zählt unter einem Hashwert mit einem
            geheimen Schlüssel des Betreibers. Die Adresse steht dort nicht. Die Zähler werden nach höchstens
            einer Stunde gelöscht. Ist der Datenspeicher für die Zähler nicht erreichbar, sendet der Server
            keine Mail.
          </li>
        </ul>
        <p>
          Die Verarbeitung der Zieladresse erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO. Wir haben ein
          berechtigtes Interesse daran, die vom Absender gewünschte Benachrichtigung zuzustellen und dabei den
          Versand zu begrenzen, um Missbrauch zu verhindern. Die Adresse wird dafür nur kurz gespeichert und
          einmal verwendet.
        </p>
      </div>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="site-burnlink" class="flex flex-col gap-6">
      <h2 class="text-xl font-semibold">burnlink</h2>
      <!-- legal-change: site-burnlink -->
      <p>This section applies to the website burnlink. It adds to the general sections above.</p>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Local storage (language and color scheme)</h3>
        <p>
          If you change the language on the imprint or the privacy policy, your browser keeps this choice in
          its local storage (localStorage) on your device, under the key “govue-language”. If you choose the
          color scheme with the switch in the header (light, dark or like the system), your browser keeps this
          choice there too, under the key “govue-theme”. On your next visit your browser reads the color
          scheme from there. Neither choice is sent to our server. You can delete them in your browser
          settings. Beyond that, except for the databases that the next section on the link and the key names,
          we currently store no other information on your device and access no other information stored there
          either. We also use no device fingerprinting in the browser.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Link and key in the browser</h3>
        <p>
          When you share or open a secret, the secret, its plaintext, the key and a passphrase stay in the
          memory of the open page only and are saved nowhere. When you leave the page, it clears them from
          memory. After a reveal, the page removes the key from the address bar. The link itself is in your
          clipboard, and your browser records it with the key in its history when the page loads. Removing the
          key from the address bar does not delete that history entry, so someone with access to your browser
          can still open a link that was not revealed yet.
        </p>
        <p>
          When it loads, the page of a request link (<code>/r/&#123;id&#125;</code>) opens the IndexedDB
          database “burnlink-request-links” in your browser and reads there whether your browser holds the key
          to this request link. If the database is missing, your browser creates it at that moment. It holds
          the keys of the request links you created in this browser. The home page writes a key there as soon
          as you have created a request link. If your browser holds the key, the page also opens the database
          “burnlink-request-link-submissions”. It holds the submissions to your request links that this
          browser has fetched. The database stores them decrypted, as text or as file name, file type and file
          data, and anyone with access to this browser profile can read them. Both databases stay on your
          device and are not sent to our server. You can delete them in your browser settings, and the keys
          and the saved submissions are then lost.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Encrypted secrets</h3>
        <p>
          The browser encrypts a secret with the Web Crypto interface before anything is uploaded. The key
          sits in the part of the link after the # character. A browser does not send that part to a server.
          The server therefore receives neither a key nor a plaintext, and no passphrase, file name or file
          content either.
        </p>
        <p>The server stores:</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            the encrypted data exactly as it arrived, a random id and the time of expiry. The server cannot
            decrypt the data
          </li>
          <li>
            only if the sender asks for a notification: the target address of the notification (see
            “Notification when a secret is opened”)
          </li>
        </ul>
        <p>It is stored in a Redis compatible store (Valkey) that belongs to the service.</p>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            The first time a secret is opened, it is handed out and deleted in the same step. A second request
            gets nothing.
          </li>
          <li>
            If it is not opened, it expires with its lifetime. The sender chooses it within limits the
            operator configures. Unless set otherwise, the limits are one minute to seven days, and 24 hours
            applies when none is chosen. The service allows no more than 30 days.
          </li>
          <li>
            An expired secret and an opened one cannot be told apart in the data store. Only the logs record
            that a secret was opened (see “Server log files”).
          </li>
        </ul>
        <p>
          The storage is based on Art. 6(1)(b) GDPR. It is required to carry out the one-time handover of the
          secret that the sender asks for.
        </p>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">Notification when a secret is opened</h3>
        <p>
          The sender can ask for a notification when the secret is opened for the first time. For this the
          sender gives either a webhook address or an email address, never both. The target address is
          personal data if it identifies a person. The following applies.
        </p>
        <h4 class="font-semibold">Webhook</h4>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Only if the sender asks for a notification: the webhook address the sender entered, in plain text,
            under the same id and with the same lifetime as the secret. The server can read this address. It
            may contain personal data. It is deleted when the secret is first opened, and at the latest when
            it expires.
          </li>
          <li>
            When the secret is first opened, the server sends exactly one request to that address, with the id
            of the link and the time it was opened, never the secret. On a failure it repeats the request at
            most twice. The address is not logged.
          </li>
          <li>
            The recipient of the request is the operator of the service the sender chose. It sees the id, the
            time and the internet address our server sends from.
          </li>
        </ul>
        <h4 class="font-semibold">Email</h4>
        <ul class="flex list-disc flex-col gap-2 pl-6">
          <li>
            Only if the operator has set up a mail server and the sender asks for a notification by mail: the
            e-mail address the sender entered, in plain text, under the same id and with the same lifetime as
            the secret. The server can read this address. It is personal data, and it may be the address of
            someone other than the sender. It is deleted when the secret is first opened, and at the latest
            when it expires.
          </li>
          <li>
            When the secret is first opened, the server sends exactly one mail with fixed text to that
            address. It names the id of the link and the time it was opened, never the secret, never the link
            and nothing about the person who opened it. On a failure the server repeats the send at most
            twice.
          </li>
          <li>
            The mail goes through the operator's mail server, only over an encrypted connection. That mail
            server and the provider of the mailbox see the address and the mail. The address is not logged.
          </li>
          <li>
            To limit sending (at most three mails per address and a maximum per hour for the whole service),
            the server counts in the service's data store (Redis or Valkey) how many mails an address got in
            the current hour. It counts under a hash value with a secret key held by the operator. The address
            is not in it. The counts are deleted after one hour at most. If the data store cannot be reached
            for the counts, the server sends no mail.
          </li>
        </ul>
        <p>
          The target address is processed on the basis of Art. 6(1)(f) GDPR. We have a legitimate interest in
          delivering the notification the sender asks for and in limiting the sending to prevent abuse. The
          address is stored only briefly for this and used once.
        </p>
      </div>
    </section>
  </div>
</template>
