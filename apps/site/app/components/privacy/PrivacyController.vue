<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
// The text of the privacy policy in German and in English. The German text is the binding one. Every
// sentence that differs from the old text of the owner carries a `legal-change` comment with an id,
// in both languages. The owner confirms them (see CONTRIBUTING.md).
const { locale } = useI18n()
</script>

<template>
  <div v-if="locale === 'de-DE'" lang="de-DE" class="flex flex-col gap-8">
    <section id="privacy-notes" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Datenschutz</h2>
      <p>
        Die Betreiber dieser Seiten nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Wir behandeln Ihre
        personenbezogenen Daten vertraulich und entsprechend den gesetzlichen Datenschutzvorschriften sowie
        dieser Datenschutzerklärung.
      </p>
      <p>
        Wenn Sie diese Website benutzen, werden verschiedene personenbezogene Daten erhoben. Personenbezogene
        Daten sind Daten, mit denen Sie persönlich identifiziert werden können. Die vorliegende
        Datenschutzerklärung erläutert, welche Daten wir erheben und wofür wir sie nutzen. Sie erläutert auch,
        wie und zu welchem Zweck das geschieht.
      </p>
      <p>
        Wir weisen darauf hin, dass die Datenübertragung im Internet (z. B. bei der Kommunikation per E-Mail)
        Sicherheitslücken aufweisen kann. Ein lückenloser Schutz der Daten vor dem Zugriff durch Dritte ist
        nicht möglich.
      </p>
    </section>

    <section id="responsible-body" class="flex flex-col gap-3">
      <h2 id="responsible" class="text-xl font-semibold">Hinweis zur verantwortlichen Stelle</h2>
      <p>Die verantwortliche Stelle für die Datenverarbeitung auf dieser Website ist:</p>
      <!-- legal-change: controller-operator -->
      <LegalOperator kind="controller" />
      <p>
        Verantwortliche Stelle ist die natürliche oder juristische Person, die allein oder gemeinsam mit
        anderen über die Zwecke und Mittel der Verarbeitung von personenbezogenen Daten (z. B. Namen,
        E-Mail-Adressen o. Ä.) entscheidet.
      </p>
    </section>

    <section id="storage-period" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Speicherdauer</h2>
      <p>
        Soweit innerhalb dieser Datenschutzerklärung keine speziellere Speicherdauer genannt wurde, verbleiben
        Ihre personenbezogenen Daten bei uns, bis der Zweck für die Datenverarbeitung entfällt. Wenn Sie ein
        berechtigtes Löschersuchen geltend machen oder eine Einwilligung zur Datenverarbeitung widerrufen,
        werden Ihre Daten gelöscht, sofern wir keine anderen rechtlich zulässigen Gründe für die Speicherung
        Ihrer personenbezogenen Daten haben (z. B. steuer- oder handelsrechtliche Aufbewahrungsfristen); im
        letztgenannten Fall erfolgt die Löschung nach Fortfall dieser Gründe.
      </p>
    </section>

    <section id="legal-bases" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">
        Allgemeine Hinweise zu den Rechtsgrundlagen der Datenverarbeitung auf dieser Website
      </h2>
      <p>
        Sofern Sie in die Datenverarbeitung eingewilligt haben, verarbeiten wir Ihre personenbezogenen Daten
        auf Grundlage von Art. 6 Abs. 1 lit. a DSGVO bzw. Art. 9 Abs. 2 lit. a DSGVO, sofern besondere
        Datenkategorien nach Art. 9 Abs. 1 DSGVO verarbeitet werden. Im Falle einer ausdrücklichen
        Einwilligung in die Übertragung personenbezogener Daten in Drittstaaten erfolgt die Datenverarbeitung
        außerdem auf Grundlage von Art. 49 Abs. 1 lit. a DSGVO. Sofern Sie in die Speicherung von Cookies oder
        in den Zugriff auf Informationen in Ihr Endgerät (z. B. via Device-Fingerprinting) eingewilligt haben,
        erfolgt die Datenverarbeitung zusätzlich auf Grundlage von § 25 Abs. 1 TDDDG. Die Einwilligung ist
        jederzeit widerrufbar. Sind Ihre Daten zur Vertragserfüllung oder zur Durchführung vorvertraglicher
        Maßnahmen erforderlich, verarbeiten wir Ihre Daten auf Grundlage des Art. 6 Abs. 1 lit. b DSGVO. Des
        Weiteren verarbeiten wir Ihre Daten, sofern diese zur Erfüllung einer rechtlichen Verpflichtung
        erforderlich sind auf Grundlage von Art. 6 Abs. 1 lit. c DSGVO. Die Datenverarbeitung kann ferner auf
        Grundlage unseres berechtigten Interesses nach Art. 6 Abs. 1 lit. f DSGVO erfolgen. Über die jeweils
        im Einzelfall einschlägigen Rechtsgrundlagen wird in den folgenden Absätzen dieser
        Datenschutzerklärung informiert.
      </p>
    </section>

    <section id="recipients" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Empfänger von personenbezogenen Daten</h2>
      <!-- legal-change: recipients -->
      <p>
        Wir geben personenbezogene Daten nicht an Dritte weiter, es sei denn, wir sind gesetzlich dazu
        verpflichtet.
      </p>
    </section>
  </div>
  <div v-else lang="en-US" class="flex flex-col gap-8">
    <section id="privacy-notes" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Data protection</h2>
      <p>
        The operators of these pages take the protection of your personal data very seriously. We treat your
        personal data as confidential and in accordance with the statutory data protection regulations and
        this privacy policy.
      </p>
      <p>
        When you use this website, various personal data is collected. Personal data is any data that can be
        used to identify you personally. This privacy policy explains what data we collect and what we use it
        for. It also explains how and for what purpose this happens.
      </p>
      <p>
        We point out that data transmission over the internet (for example, when communicating by email) can
        have security gaps. Complete protection of data against access by third parties is not possible.
      </p>
    </section>

    <section id="responsible-body" class="flex flex-col gap-3">
      <h2 id="responsible" class="text-xl font-semibold">Information about the controller</h2>
      <p>The controller responsible for data processing on this website is:</p>
      <!-- legal-change: controller-operator -->
      <LegalOperator kind="controller" />
      <p>
        The controller is the natural or legal person who alone, or jointly with others, determines the
        purposes and means of the processing of personal data (such as names, email addresses, and the like).
      </p>
    </section>

    <section id="storage-period" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Storage period</h2>
      <p>
        Unless a more specific storage period is stated within this privacy policy, your personal data will
        remain with us until the purpose for the data processing no longer applies. If you assert a legitimate
        request for deletion or withdraw your consent to data processing, your data will be deleted, unless we
        have other legally permissible grounds for storing your personal data (for example, retention periods
        under tax or commercial law); in the latter case, deletion will take place once those grounds cease to
        apply.
      </p>
    </section>

    <section id="legal-bases" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">
        General notes on the legal grounds for data processing on this website
      </h2>
      <p>
        Where you have given consent to data processing, we process your personal data on the basis of Art.
        6(1)(a) GDPR, or Art. 9(2)(a) GDPR where special categories of data under Art. 9(1) GDPR are
        processed. Where you have given explicit consent to the transfer of personal data to third countries,
        data processing is additionally carried out on the basis of Art. 49(1)(a) GDPR. Where you have
        consented to the storage of cookies or to access to information on your device (for example, via
        device fingerprinting), data processing is additionally carried out on the basis of Section 25(1)
        TDDDG (the German Telecommunications-Digital-Services-Data-Protection Act). Consent can be withdrawn
        at any time. Where your data is required for the performance of a contract or to carry out
        pre-contractual measures, we process your data on the basis of Art. 6(1)(b) GDPR. We further process
        your data where this is necessary to comply with a legal obligation, on the basis of Art. 6(1)(c)
        GDPR. Data processing may also be carried out on the basis of our legitimate interest under Art.
        6(1)(f) GDPR. The legal grounds relevant in each individual case are set out in the following
        paragraphs of this privacy policy.
      </p>
    </section>

    <section id="recipients" class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Recipients of personal data</h2>
      <!-- legal-change: recipients -->
      <p>We do not pass personal data on to third parties unless we are legally obliged to do so.</p>
    </section>
  </div>
</template>
