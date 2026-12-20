<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="withdraw-consent" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Widerruf Ihrer Einwilligung zur Datenverarbeitung</h2>
      <p>
        Viele Datenverarbeitungsvorgänge sind nur mit Ihrer ausdrücklichen Einwilligung möglich. Sie können
        eine bereits erteilte Einwilligung jederzeit widerrufen. Die Rechtmäßigkeit der bis zum Widerruf
        erfolgten Datenverarbeitung bleibt vom Widerruf unberührt.
      </p>
    </section>

    <section id="objection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">
        Widerspruchsrecht gegen die Datenerhebung in besonderen Fällen sowie gegen Direktwerbung (Art. 21
        DSGVO)
      </h2>
      <p class="uppercase">
        Wenn die Datenverarbeitung auf Grundlage von Art. 6 Abs. 1 lit. e oder f DSGVO erfolgt, haben Sie
        jederzeit das Recht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, gegen die
        Verarbeitung Ihrer personenbezogenen Daten Widerspruch einzulegen; dies gilt auch für ein auf diese
        Bestimmungen gestütztes Profiling. Die jeweilige Rechtsgrundlage, auf denen eine Verarbeitung beruht,
        entnehmen Sie dieser Datenschutzerklärung. Wenn Sie Widerspruch einlegen, werden wir Ihre betroffenen
        personenbezogenen Daten nicht mehr verarbeiten, es sei denn, wir können zwingende schutzwürdige Gründe
        für die Verarbeitung nachweisen, die Ihre Interessen, Rechte und Freiheiten überwiegen oder die
        Verarbeitung dient der Geltendmachung, Ausübung oder Verteidigung von Rechtsansprüchen (Widerspruch
        nach Art. 21 Abs. 1 DSGVO).
      </p>
      <p class="uppercase">
        Werden Ihre personenbezogenen Daten verarbeitet, um Direktwerbung zu betreiben, so haben Sie das
        Recht, jederzeit Widerspruch gegen die Verarbeitung Sie betreffender personenbezogenen Daten zum
        Zwecke derartiger Werbung einzulegen; dies gilt auch für das Profiling, soweit es mit solcher
        Direktwerbung in Verbindung steht. Wenn Sie widersprechen, werden Ihre personenbezogenen Daten
        anschließend nicht mehr zum Zwecke der Direktwerbung verwendet (Widerspruch nach Art. 21 Abs. 2
        DSGVO).
      </p>
    </section>

    <section id="complaint" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Beschwerderecht bei der zuständigen Aufsichtsbehörde</h2>
      <p>
        Im Falle von Verstößen gegen die DSGVO steht den Betroffenen ein Beschwerderecht bei einer
        Aufsichtsbehörde, insbesondere in dem Mitgliedstaat ihres gewöhnlichen Aufenthalts, ihres
        Arbeitsplatzes oder des Orts des mutmaßlichen Verstoßes zu. Das Beschwerderecht besteht unbeschadet
        anderweitiger verwaltungsrechtlicher oder gerichtlicher Rechtsbehelfe.
      </p>
    </section>

    <section id="portability" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Recht auf Datenübertragbarkeit</h2>
      <p>
        Sie haben das Recht, Daten, die wir auf Grundlage Ihrer Einwilligung oder in Erfüllung eines Vertrags
        automatisiert verarbeiten, an sich oder an einen Dritten in einem gängigen, maschinenlesbaren Format
        aushändigen zu lassen. Sofern Sie die direkte Übertragung der Daten an einen anderen Verantwortlichen
        verlangen, erfolgt dies nur, soweit es technisch machbar ist.
      </p>
    </section>

    <section id="access" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Auskunft, Berichtigung und Löschung</h2>
      <p>
        Sie haben im Rahmen der geltenden gesetzlichen Bestimmungen jederzeit das Recht auf unentgeltliche
        Auskunft über Ihre gespeicherten personenbezogenen Daten, deren Herkunft und Empfänger und den Zweck
        der Datenverarbeitung und ggf. ein Recht auf Berichtigung oder Löschung dieser Daten. Hierzu sowie zu
        weiteren Fragen zum Thema personenbezogene Daten können Sie sich jederzeit an uns wenden.
      </p>
    </section>

    <section id="restriction" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Recht auf Einschränkung der Verarbeitung</h2>
      <p>
        Sie haben das Recht, die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu verlangen.
        Hierzu können Sie sich jederzeit an uns wenden. Das Recht auf Einschränkung der Verarbeitung besteht
        in folgenden Fällen:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>
          Wenn Sie die Richtigkeit Ihrer bei uns gespeicherten personenbezogenen Daten bestreiten, benötigen
          wir in der Regel Zeit, um dies zu überprüfen. Für die Dauer der Prüfung haben Sie das Recht, die
          Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu verlangen.
        </li>
        <li>
          Wenn die Verarbeitung Ihrer personenbezogenen Daten unrechtmäßig geschah/geschieht, können Sie statt
          der Löschung die Einschränkung der Datenverarbeitung verlangen.
        </li>
        <li>
          Wenn wir Ihre personenbezogenen Daten nicht mehr benötigen, Sie sie jedoch zur Ausübung,
          Verteidigung oder Geltendmachung von Rechtsansprüchen benötigen, haben Sie das Recht, statt der
          Löschung die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu verlangen.
        </li>
        <li>
          Wenn Sie einen Widerspruch nach Art. 21 Abs. 1 DSGVO eingelegt haben, muss eine Abwägung zwischen
          Ihren und unseren Interessen vorgenommen werden. Solange noch nicht feststeht, wessen Interessen
          überwiegen, haben Sie das Recht, die Einschränkung der Verarbeitung Ihrer personenbezogenen Daten zu
          verlangen.
        </li>
      </ul>
      <p>
        Wenn Sie die Verarbeitung Ihrer personenbezogenen Daten eingeschränkt haben, dürfen diese Daten – von
        ihrer Speicherung abgesehen – nur mit Ihrer Einwilligung oder zur Geltendmachung, Ausübung oder
        Verteidigung von Rechtsansprüchen oder zum Schutz der Rechte einer anderen natürlichen oder
        juristischen Person oder aus Gründen eines wichtigen öffentlichen Interesses der Europäischen Union
        oder eines Mitgliedstaats verarbeitet werden.
      </p>
    </section>

    <section id="advertising-objection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Widerspruch gegen Werbe-E-Mails</h2>
      <p>
        Der Nutzung von im Rahmen der Impressumspflicht veröffentlichten Kontaktdaten zur Übersendung von
        nicht ausdrücklich angeforderter Werbung und Informationsmaterialien wird hiermit widersprochen. Die
        Betreiber der Seiten behalten sich ausdrücklich rechtliche Schritte im Falle der unverlangten
        Zusendung von Werbeinformationen, etwa durch Spam-E-Mails, vor.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="withdraw-consent" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Withdrawing your consent to data processing</h2>
      <p>
        Many data processing operations are only possible with your express consent. You can withdraw consent
        you have already given at any time. The lawfulness of data processing carried out before the
        withdrawal remains unaffected by the withdrawal.
      </p>
    </section>

    <section id="objection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">
        Right to object to the collection of data in special cases, and to direct marketing (Art. 21 GDPR)
      </h2>
      <p class="uppercase">
        Where data processing is based on Art. 6(1)(e) or (f) GDPR, you have the right to object at any time,
        on grounds relating to your particular situation, to the processing of your personal data; this also
        applies to profiling based on these provisions. The legal basis on which any processing is based can
        be found in this privacy policy. If you object, we will no longer process your personal data
        concerned, unless we can demonstrate compelling legitimate grounds for the processing which override
        your interests, rights and freedoms, or the processing serves the establishment, exercise or defense
        of legal claims (objection under Art. 21(1) GDPR).
      </p>
      <p class="uppercase">
        Where your personal data is processed for the purposes of direct marketing, you have the right to
        object at any time to the processing of personal data concerning you for the purposes of such
        marketing; this also applies to profiling to the extent it is related to such direct marketing. If you
        object, your personal data will subsequently no longer be used for the purposes of direct marketing
        (objection under Art. 21(2) GDPR).
      </p>
    </section>

    <section id="complaint" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">
        Right to lodge a complaint with the competent supervisory authority
      </h2>
      <p>
        In the event of breaches of the GDPR, data subjects have the right to lodge a complaint with a
        supervisory authority, in particular in the member state of their habitual residence, place of work,
        or the place of the alleged breach. This right to complain exists without prejudice to any other
        administrative or judicial remedy.
      </p>
    </section>

    <section id="portability" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Right to data portability</h2>
      <p>
        You have the right to have data that we process automatically on the basis of your consent or in
        performance of a contract handed over to you or to a third party in a commonly used, machine-readable
        format. Where you request the direct transfer of the data to another controller, this will only be
        done to the extent it is technically feasible.
      </p>
    </section>

    <section id="access" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Access, rectification and erasure</h2>
      <p>
        Within the scope of the applicable statutory provisions, you have the right at any time to free
        information about your stored personal data, its origin and recipients, and the purpose of the data
        processing, and, where applicable, a right to have this data corrected or deleted. You are welcome to
        contact us at any time regarding this and any further questions about personal data.
      </p>
    </section>

    <section id="restriction" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Right to restriction of processing</h2>
      <p>
        You have the right to request the restriction of the processing of your personal data. You are welcome
        to contact us at any time for this purpose. The right to restriction of processing exists in the
        following cases:
      </p>
      <ul class="flex list-disc flex-col gap-2 pl-6">
        <li>
          If you dispute the accuracy of your personal data stored with us, we generally need time to verify
          this. For the duration of the review, you have the right to demand the restriction of the processing
          of your personal data.
        </li>
        <li>
          If the processing of your personal data was or is unlawful, you may demand the restriction of the
          data processing instead of its erasure.
        </li>
        <li>
          If we no longer need your personal data, but you need it to exercise, defend or assert legal claims,
          you have the right to demand the restriction of the processing of your personal data instead of its
          erasure.
        </li>
        <li>
          If you have lodged an objection under Art. 21(1) GDPR, a balancing of your interests and ours must
          take place. As long as it has not yet been determined whose interests prevail, you have the right to
          demand the restriction of the processing of your personal data.
        </li>
      </ul>
      <p>
        If you have restricted the processing of your personal data, this data may, other than being stored,
        only be processed with your consent, or for the establishment, exercise or defense of legal claims, or
        for the protection of the rights of another natural or legal person, or for reasons of important
        public interest of the European Union or a member state.
      </p>
    </section>

    <section id="advertising-objection" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Objection to promotional emails</h2>
      <p>
        We hereby object to the use of contact details published in the context of the obligation to provide
        an imprint for the purpose of sending unsolicited advertising and information material. The operators
        of these pages expressly reserve the right to take legal action in the event of the unsolicited
        sending of promotional information, for example through spam emails.
      </p>
    </section>
  </div>
</template>
