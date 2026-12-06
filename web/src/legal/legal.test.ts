import { render } from '@testing-library/vue'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick, type App, type Plugin } from 'vue'

import AppFooter from '../components/AppFooter.vue'
import { createAppI18n, installI18n, type Locale } from '../i18n'
import { routeTable } from '../lib/routeTable'
import ImprintView from '../views/ImprintView.vue'
import PrivacyView from '../views/PrivacyView.vue'
import { clearOperatorMeta, OPERATOR_FIXTURE, setOperatorMeta } from './operator.fixture'
import { STORAGE, telHref } from './operator'

// The operator is read from the page after the mount, so every test renders with the fixture
// operator in the document head and waits one tick for it to appear.
beforeEach(() => {
  setOperatorMeta(OPERATOR_FIXTURE)
})
afterEach(clearOperatorMeta)

// The texts follow the ostendorf.tech texts, adapted to what this site does. These tests pin
// the structure and the facts the adaptation rests on, so a later edit cannot drop a section
// or bring back one this site has no basis for.

/** plugins collects what installI18n installs, so a component under test
 *  gets exactly the app's own i18n setup. */
function appPlugins(locale: Locale): Plugin[] {
  const plugins: Plugin[] = []
  const fake = {
    use(plugin: Plugin) {
      plugins.push(plugin)
      return fake
    },
  }
  installI18n(fake as unknown as App, createAppI18n(locale))
  return plugins
}

async function renderPage(component: typeof ImprintView, locale: Locale): Promise<HTMLElement> {
  const { container } = render(component, { global: { plugins: appPlugins(locale) } })
  await nextTick()
  return container as HTMLElement
}

/** textOf is the rendered text of a page with its whitespace collapsed, so a
 *  pinned clause does not depend on how the template wraps its lines. */
async function textOf(component: typeof ImprintView, locale: Locale): Promise<string> {
  return ((await renderPage(component, locale)).textContent ?? '').replace(/\s+/g, ' ')
}

const locales: Locale[] = ['de', 'en']

// The line both legal pages show while the operator is missing, per language. It names nobody.
const OPERATOR_FALLBACK: Record<Locale, string> = {
  de: 'Die Angaben zum Betreiber dieser Website werden beim Laden der Seite eingefügt und sind gerade nicht verfügbar. Bitte laden Sie die Seite mit aktiviertem JavaScript neu.',
  en: 'The details of the operator of this website are added when the page loads and are not available right now. Please reload the page with JavaScript enabled.',
}

describe('the imprint', () => {
  it.each([
    ['de', ['Kontakt', 'Umsatzsteuer-ID', 'Redaktionell verantwortlich nach § 18 Abs. 2 MStV']],
    ['en', ['Contact', 'VAT ID', 'Editorially responsible under Section 18(2)']],
  ] as const)('has the sections of the ostendorf.tech imprint in %s', async (locale, headings) => {
    const text = await textOf(ImprintView, locale)
    for (const heading of headings) {
      expect(text).toContain(heading)
    }
  })

  it.each(locales)('has one h1 and states the operator in %s', async (locale) => {
    const root = await renderPage(ImprintView, locale)
    expect(root.querySelectorAll('h1')).toHaveLength(1)
    const text = await textOf(ImprintView, locale)
    for (const fact of [
      OPERATOR_FIXTURE.name,
      OPERATOR_FIXTURE.street,
      `${OPERATOR_FIXTURE.postalCode} ${OPERATOR_FIXTURE.city}`,
      OPERATOR_FIXTURE.phone,
      OPERATOR_FIXTURE.email,
      OPERATOR_FIXTURE.vatId,
    ]) {
      expect(text).toContain(fact)
    }
    expect(root.querySelector(`a[href="${telHref(OPERATOR_FIXTURE.phone)}"]`)).not.toBeNull()
    expect(root.querySelector(`a[href="mailto:${OPERATOR_FIXTURE.email}"]`)).not.toBeNull()
  })

  it('shows the country in English only, as the English text always did', async () => {
    expect(await textOf(ImprintView, 'en')).toContain(
      `${OPERATOR_FIXTURE.city}, ${OPERATOR_FIXTURE.country}`,
    )
    expect(await textOf(ImprintView, 'de')).not.toContain(OPERATOR_FIXTURE.country)
  })

  it.each(locales)(
    'leaves out the lines of an optional value the deployment did not set in %s',
    async (locale) => {
      setOperatorMeta({
        name: OPERATOR_FIXTURE.name,
        street: OPERATOR_FIXTURE.street,
        postalCode: OPERATOR_FIXTURE.postalCode,
        city: OPERATOR_FIXTURE.city,
        email: OPERATOR_FIXTURE.email,
      })
      const root = await renderPage(ImprintView, locale)
      const text = await textOf(ImprintView, locale)
      expect(text).toContain(OPERATOR_FIXTURE.email)
      expect(text).not.toContain(OPERATOR_FIXTURE.phone)
      expect(text).not.toContain(OPERATOR_FIXTURE.vatId)
      expect(text).not.toContain(OPERATOR_FIXTURE.country)
      expect(text).not.toContain(OPERATOR_FIXTURE.representative)
      expect(text).not.toContain(OPERATOR_FIXTURE.register)
      expect(text).not.toContain(OPERATOR_FIXTURE.contentResponsible)
      expect(text).not.toMatch(/Umsatzsteuer-ID|VAT ID/)
      expect(text).not.toMatch(/Vertreten durch|Represented by|Registereintrag|Register entry/)
      expect(root.querySelector('a[href^="tel:"]')).toBeNull()
      // No dangling comma after the city when there is no country.
      expect(text).not.toContain(`${OPERATOR_FIXTURE.city},`)
    },
  )

  it.each([
    ['de', 'Vertreten durch: ', 'Registereintrag'],
    ['en', 'Represented by: ', 'Register entry'],
  ] as const)(
    'shows the representative, the register and the content responsible in %s',
    async (locale, representativeLabel, registerHeading) => {
      const root = await renderPage(ImprintView, locale)
      const text = await textOf(ImprintView, locale)
      expect(text).toContain(`${representativeLabel}${OPERATOR_FIXTURE.representative}`)
      const headings = [...root.querySelectorAll('h2')].map((h) => h.textContent?.trim())
      expect(headings).toContain(registerHeading)
      expect(text).toContain(OPERATOR_FIXTURE.register)
      // The content responsible takes the place of the operator's name in that block.
      const blocks = [...root.querySelectorAll('section')]
      const editorial = blocks[blocks.length - 1]?.textContent ?? ''
      expect(editorial).toContain(OPERATOR_FIXTURE.contentResponsible)
      expect(editorial).not.toContain(OPERATOR_FIXTURE.name)
    },
  )

  it.each(locales)(
    'names the operator in the editorial block without a content responsible in %s',
    async (locale) => {
      setOperatorMeta({ ...OPERATOR_FIXTURE, contentResponsible: undefined })
      const root = await renderPage(ImprintView, locale)
      const blocks = [...root.querySelectorAll('section')]
      expect(blocks[blocks.length - 1]?.textContent).toContain(OPERATOR_FIXTURE.name)
    },
  )

  it.each(locales)('does not show the data protection contact in %s', async (locale) => {
    expect(await textOf(ImprintView, locale)).not.toContain(OPERATOR_FIXTURE.dataProtection)
  })

  it.each(locales)(
    'shows a status line and names nobody without the facts from the deployment in %s',
    async (locale) => {
      clearOperatorMeta()
      const root = await renderPage(ImprintView, locale)
      const text = await textOf(ImprintView, locale)
      expect(text).not.toContain(OPERATOR_FIXTURE.name)
      expect(root.querySelector('a[href^="mailto:"]')).toBeNull()
      expect(root.querySelector('a[href^="tel:"]')).toBeNull()
      const status = root.querySelector('[role="status"]')
      expect(status?.textContent?.trim()).toBe(OPERATOR_FALLBACK[locale])
      // The line replaces every operator section, so no empty heading is left.
      expect(root.querySelectorAll('h2')).toHaveLength(0)
    },
  )

  it.each(locales)('shows no status line when the operator is known in %s', async (locale) => {
    const root = await renderPage(ImprintView, locale)
    expect(root.querySelector('[role="status"]')).toBeNull()
  })

  it.each(locales)('renders the operator as text, never as markup, in %s', async (locale) => {
    setOperatorMeta({ ...OPERATOR_FIXTURE, name: '<b id="injected">Example</b>' })
    const root = await renderPage(ImprintView, locale)
    expect(root.querySelector('#injected')).toBeNull()
    expect(root.textContent).toContain('<b id="injected">Example</b>')
  })

  it.each(locales)('has no dispute resolution section in %s', async (locale) => {
    const text = (await textOf(ImprintView, locale)).toLowerCase()
    for (const banned of [
      'streitbeilegung',
      'verbraucherschlichtung',
      'dispute resolution',
      'arbitration',
      'ec.europa.eu',
    ]) {
      expect(text).not.toContain(banned)
    }
  })

  it('says which language is the binding one', async () => {
    expect(await textOf(ImprintView, 'de')).toContain(
      'Rechtlich verbindlich ist die deutsche Fassung.',
    )
    expect(await textOf(ImprintView, 'en')).toContain(
      'The German version is the legally binding one.',
    )
  })

  it('links the English imprint to the German one', async () => {
    const link = (await renderPage(ImprintView, 'en')).querySelector('a[hreflang="de"]')
    expect(link?.getAttribute('href')).toBe('/de/imprint')
  })
})

describe('the privacy policy', () => {
  it.each([
    [
      'de',
      [
        '1. Datenschutz auf einen Blick',
        '2. Hosting',
        '3. Allgemeine Hinweise und Pflichtinformationen',
        '4. Datenerfassung auf dieser Website',
        '5. Links zu anderen Websites',
        'Hosting auf eigener Hardware',
        'Hinweis zur verantwortlichen Stelle',
        'Speicherdauer',
        'SSL- bzw. TLS-Verschlüsselung',
        'Cookies',
        'Lokaler Speicher (Farbdarstellung)',
        'Server-Log-Dateien',
        'Besucherstatistik mit Umami',
        'Lebenslauf aus eigenem Dienst',
        'Kontaktformular',
        'Anfrage per E-Mail oder Telefon',
        'Links zu anderen Anbietern',
      ],
    ],
    [
      'en',
      [
        '1. Data protection at a glance',
        '2. Hosting',
        '3. General notes and mandatory information',
        '4. Data collection on this website',
        '5. Links to other websites',
        'Hosting on our own hardware',
        'Information about the controller',
        'Storage period',
        'SSL or TLS encryption',
        'Cookies',
        'Local storage (colour scheme)',
        'Server log files',
        'Visitor statistics with Umami',
        'CV from our own service',
        'Contact form',
        'Enquiry by email or phone',
        'Links to other providers',
      ],
    ],
  ] as const)('has the sections of the ostendorf.tech policy in %s', async (locale, headings) => {
    const root = await renderPage(PrivacyView, locale)
    const found = [...root.querySelectorAll('h2, h3')].map((h) =>
      (h.textContent ?? '').replace(/\s+/g, ' ').trim(),
    )
    expect(headings.filter((heading) => !found.includes(heading))).toEqual([])
  })

  it.each(locales)(
    'has one h1 and names the controller and the storage key in %s',
    async (locale) => {
      const root = await renderPage(PrivacyView, locale)
      expect(root.querySelectorAll('h1')).toHaveLength(1)
      const text = await textOf(PrivacyView, locale)
      for (const fact of [
        OPERATOR_FIXTURE.name,
        OPERATOR_FIXTURE.street,
        `${OPERATOR_FIXTURE.postalCode} ${OPERATOR_FIXTURE.city}`,
        OPERATOR_FIXTURE.phone,
        OPERATOR_FIXTURE.email,
        STORAGE.themeKey,
      ]) {
        expect(text).toContain(fact)
      }
      expect(root.querySelector(`a[href="${telHref(OPERATOR_FIXTURE.phone)}"]`)).not.toBeNull()
      expect(root.querySelector(`a[href="mailto:${OPERATOR_FIXTURE.email}"]`)).not.toBeNull()
    },
  )

  it.each(locales)(
    'leaves out the phone line when the deployment sets no phone in %s',
    async (locale) => {
      setOperatorMeta({
        name: OPERATOR_FIXTURE.name,
        street: OPERATOR_FIXTURE.street,
        postalCode: OPERATOR_FIXTURE.postalCode,
        city: OPERATOR_FIXTURE.city,
        email: OPERATOR_FIXTURE.email,
      })
      const root = await renderPage(PrivacyView, locale)
      expect(await textOf(PrivacyView, locale)).toContain(OPERATOR_FIXTURE.email)
      expect(root.querySelector('a[href^="tel:"]')).toBeNull()
    },
  )

  it.each([
    ['de', 'Kontakt für Datenschutzfragen: '],
    ['en', 'Data protection contact: '],
  ] as const)(
    'names the data protection contact in the controller block in %s',
    async (locale, label) => {
      expect(await textOf(PrivacyView, locale)).toContain(
        `${label}${OPERATOR_FIXTURE.dataProtection}`,
      )
    },
  )

  it.each(locales)(
    'leaves out the data protection line when the deployment sets none in %s',
    async (locale) => {
      setOperatorMeta({ ...OPERATOR_FIXTURE, dataProtection: undefined })
      const text = await textOf(PrivacyView, locale)
      expect(text).not.toContain(OPERATOR_FIXTURE.dataProtection)
      expect(text).not.toMatch(/Kontakt für Datenschutzfragen|Data protection contact/)
    },
  )

  it.each(locales)('shows no imprint-only field on the privacy page in %s', async (locale) => {
    const text = await textOf(PrivacyView, locale)
    for (const value of [
      OPERATOR_FIXTURE.representative,
      OPERATOR_FIXTURE.register,
      OPERATOR_FIXTURE.contentResponsible,
    ]) {
      expect(text).not.toContain(value)
    }
  })

  it.each(locales)(
    'shows a status line and names no controller without the facts from the deployment in %s',
    async (locale) => {
      clearOperatorMeta()
      const root = await renderPage(PrivacyView, locale)
      expect(await textOf(PrivacyView, locale)).not.toContain(OPERATOR_FIXTURE.name)
      expect(root.querySelector('a[href^="mailto:"]')).toBeNull()
      expect(root.querySelector('a[href^="tel:"]')).toBeNull()
      const status = root.querySelectorAll('[role="status"]')
      expect(status).toHaveLength(1)
      expect(status[0]?.textContent?.trim()).toBe(OPERATOR_FALLBACK[locale])
    },
  )

  it.each(locales)('shows no status line when the operator is known in %s', async (locale) => {
    const root = await renderPage(PrivacyView, locale)
    expect(root.querySelector('[role="status"]')).toBeNull()
  })

  it('keeps the theme key the one govue stores', () => {
    expect(STORAGE.themeKey).toBe('govue-theme')
  })

  // Each pin is a whole clause, so a changed figure or a flipped negation fails it. A bare
  // figure such as "30 Tagen" would still match the second place it appears in.
  it.each([
    [
      'de',
      [
        // retention and legal basis of ostendorf.tech, the owner's promise for this site
        'und spätestens nach 30 Tagen automatisch gelöscht. Die einzige Ausnahme von diesen 30 Tagen:',
        'Die Statistikdaten werden nach 14 Monaten automatisch gelöscht. In den Sicherungskopien der Datenbank bleiben sie danach noch bis zu 15 Tage erhalten.',
        'Die Erfassung dieser Daten erfolgt auf Grundlage von Art. 6 Abs. 1 lit. f DSGVO.',
        'Die Website wird auf eigener Hardware in Deutschland betrieben.',
        // the recipients: no third party, counting and the cv stay with our own services
        'Wir geben personenbezogene Daten nicht an Dritte weiter, es sei denn, wir sind gesetzlich dazu verpflichtet.',
        'Die Seitenaufrufe zählt unser Server mit unserem eigenen Umami (siehe „Besucherstatistik mit Umami“).',
        'Den Lebenslauf liest die API aus einem eigenen Dienst, ohne dass Daten über Sie weitergegeben werden (siehe „Lebenslauf aus eigenem Dienst“).',
        // no cookie and no stored language
        'Diese Website setzt keine Cookies.',
        'Auch die Sprache wird nicht gespeichert: Sie ergibt sich aus der Adresse der Seite.',
        'Das Ergebnis wird nicht gespeichert.',
        // the one local storage entry
        'speichert Ihr Browser diese Wahl im lokalen Speicher (localStorage) auf Ihrem Gerät',
        'Die Wahl wird nicht an unseren Server gesendet.',
        // the application log of the frontend and the API
        'die Auslieferung der Seiten ebenso wie die API für den Lebenslauf und das Kontaktformular',
        'IP-Adresse in voller Länge.',
        'eine zufällige, von unserem Server vergebene Anfrage-Kennung',
        'Nicht erfasst werden im Zugriffsprotokoll der Anwendung der Browsertyp Ihres Geräts (User-Agent) und eine etwaige Referrer-URL.',
        // each kind of error line with its own fields, and what none of them holds
        'bei einem fehlgeschlagenen Abruf den Fehlercode, den HTTP-Status, die technische Fehlermeldung und die Anfrage-Kennung;',
        'die Sprache, die technische Fehlermeldung, das Alter der Kopie und die Anfrage-Kennung;',
        'bei einem abgefangenen Absturz der Anwendung die Anfragemethode, die Anfrage-Kennung und die technische Fehlermeldung.',
        'bei einer Nachricht aus dem Kontaktformular, die der Mailserver nicht annimmt, den Fehlercode, den HTTP-Status und die technische Fehlermeldung des Mailversands;',
        'Keine dieser Zeilen enthält Ihre IP-Adresse, die aufgerufene Adresse oder eine Angabe aus dem Kontaktformular.',
        // the ingress log
        'erhebt und speichert der vorgeschaltete Ingress',
        'Browsertyp und Browserversion sowie verwendetes Betriebssystem (User-Agent)',
        // the server side counting
        'Umami läuft nicht in Ihrem Browser: Es wird kein Skript geladen, kein Cookie gesetzt',
        'gekürzt auf das Netz /24 (IPv4) bzw. /48 (IPv6); die vollständige IP-Adresse erhält Umami nicht',
        'auch wenn Ihr Browser eine zwischengespeicherte Seite nur neu prüfen lässt und unser Server mit „nicht geändert“ antwortet.',
        'Weiterleitungen, Fehlerseiten, Dateien wie Skripte und Bilder, die Dateien für Suchmaschinen (robots.txt und sitemap.xml) und die Abrufe des Lebenslaufs bei der API werden nicht gezählt.',
        'Nicht erfasst werden außerdem Aufrufe, bei denen Ihr Browser das Signal „Do Not Track“ (DNT) oder „Global Privacy Control“ (GPC) sendet,',
        'Aufrufe, die Ihr Browser nur vorab lädt,',
        'Aufrufe, die Ihr Browser als etwas anderes als einen Seitenaufruf kennzeichnet (zum Beispiel Abrufe durch ein Skript oder in einem eingebetteten Rahmen),',
        'Aufrufe durch Bots und Anfragen aus privaten Adressbereichen.',
        // the cv read
        'Den Dienst ruft der Server der Website auf, nicht Ihr Browser',
        'Von Ihnen wird nichts weitergegeben, weder Ihre IP-Adresse noch Ihr User-Agent noch eine andere Angabe Ihrer Anfrage.',
        'Die Website ruft cvd nur auf, wenn wir einen solchen Dienst für sie konfiguriert haben.',
        'im Arbeitsspeicher der Anwendung vor, je Sprache eine Kopie.',
        'Die API speichert die PDF-Datei nicht zwischen.',
        'bis zu 60 Sekunden',
        // the contact form: data, purpose, basis, recipient, proof of work, rate limit, no cookie
        'verarbeiten wir die Angaben, die Sie eingeben: Ihren Namen, Ihre E-Mail-Adresse und Ihre Nachricht.',
        'Ihre IP-Adresse und Ihr User-Agent stehen nicht in der E-Mail.',
        'Unser Server speichert Ihre Nachricht nicht, er sendet sie nur weiter.',
        'Wir verwenden diese Angaben nur, um Ihre Anfrage zu beantworten.',
        'Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO',
        'Empfänger ist nur der Websitebetreiber.',
        'Den Programmcode dafür lädt Ihr Browser von unserer eigenen Domain.',
        'Es kommt kein Captcha-Dienst und kein Dienst eines Dritten zum Einsatz.',
        'Dafür zählt er die Aufrufe je IP-Adresse, bei IPv6-Adressen je Netz /64.',
        'Diese Zähler liegen nur im Arbeitsspeicher der Anwendung.',
        'Sie werden nicht auf einen Datenträger und nicht in eine Protokolldatei geschrieben und sind nach einem Neustart der Anwendung weg.',
        'Die Rechtsgrundlage für den Spamschutz und die Begrenzung ist Art. 6 Abs. 1 lit. f DSGVO.',
        'Das Formular setzt kein Cookie und speichert nichts in Ihrem Browser.',
      ],
    ],
    [
      'en',
      [
        'are automatically deleted after 30 days at the latest. The only exception to these 30 days:',
        'The statistics data is automatically deleted after 14 months. In the backup copies of the database, it remains for up to a further 15 days afterwards.',
        'This data is collected on the basis of Art. 6(1)(f) GDPR.',
        'The website is operated on our own hardware in Germany.',
        'We do not pass personal data on to third parties unless we are legally obliged to do so.',
        'Our server counts page views with our own Umami (see "Visitor statistics with Umami").',
        'The API reads the CV from a service of our own, without passing on any data about you (see "CV from our own service").',
        'This website sets no cookies.',
        'The language is not stored either: it follows from the address of the page.',
        'The result is not stored.',
        'your browser stores this choice in its local storage (localStorage) on your device',
        'The choice is not sent to our server.',
        'our web server, which delivers the pages, and the API for the CV and the contact form',
        'the IP address in full.',
        'a random request id our server assigns',
        "Your device's browser type (user agent) and any referrer URL are not recorded in the application access log.",
        'for a failed request, the error code, the HTTP status, the technical error message and the request id;',
        'the language, the technical error message, the age of the copy and the request id;',
        'for a caught crash of the application, the request method, the request id and the technical error message.',
        'for a message from the contact form that the mail server does not accept, the error code, the HTTP status and the technical error message of the mail delivery;',
        'None of these lines holds your IP address, the address requested or any detail from the contact form.',
        'the ingress in front of the application (the reverse proxy through which your request reaches our application) automatically collects and stores',
        'browser type and version, and operating system used (user agent)',
        'Umami does not run in your browser: no script is loaded, no cookie is set',
        'shortened to the /24 network (IPv4) or the /48 network (IPv6); Umami does not receive the full IP address',
        'also when your browser only has a cached page revalidated and our server answers "not modified".',
        'Redirects, error pages, files such as scripts and images, the files for search engines (robots.txt and sitemap.xml) and the retrievals of the CV from the API are not counted.',
        'Also not recorded are requests where your browser sends the "Do Not Track" (DNT) or "Global Privacy Control" (GPC) signal,',
        'requests your browser merely preloads,',
        'requests your browser marks as something other than a page visit (for example fetches by a script or inside an embedded frame),',
        'requests by bots and requests from private address ranges.',
        "It is the website's server that calls the service, not your browser",
        'Nothing about you is passed on, neither your IP address nor your user agent nor any other detail of your request.',
        'The website calls cvd only if we have configured such a service for it.',
        "in the application's memory, one copy per language.",
        'The API does not store the PDF file.',
        'up to 60 seconds',
        // the contact form: data, purpose, basis, recipient, proof of work, rate limit, no cookie
        'we process the details you enter: your name, your email address and your message.',
        'Your IP address and your user agent are not in the email.',
        'Our server does not store your message, it only passes it on.',
        'We use these details only to answer your enquiry.',
        'The legal basis is your consent under Art. 6(1)(a) GDPR',
        'The only recipient is the website operator.',
        'Your browser loads the program code for it from our own domain.',
        'No captcha service and no service of a third party is used.',
        'For this it counts the requests per IP address, per /64 network for IPv6 addresses.',
        'These counters live only in the memory of the application.',
        'They are not written to a disk or to a log file, and they are gone after a restart of the application.',
        'The legal basis for the spam protection and the limit is Art. 6(1)(f) GDPR.',
        'The form sets no cookie and stores nothing in your browser.',
      ],
    ],
  ] as const)(
    'pins the claims about what the site collects and keeps in %s',
    async (locale, clauses) => {
      const text = await textOf(PrivacyView, locale)
      expect(clauses.filter((clause) => !text.includes(clause))).toEqual([])
    },
  )

  it.each([
    ['de', ['kein Kontaktformular', 'keine Formulare', 'Es gibt kein Formular']],
    ['en', ['no contact form', 'no form', 'There is no form']],
  ] as const)('does not say the site has no contact form in %s', async (locale, phrases) => {
    // The contact page has a form now, and the text describes it.
    const text = await textOf(PrivacyView, locale)
    expect(phrases.filter((phrase) => text.includes(phrase))).toEqual([])
  })

  it.each(locales)('names every external destination the pages link to in %s', async (locale) => {
    const text = await textOf(PrivacyView, locale)
    for (const name of ['ostendorf.dev', 'ostendorf.tech', 'GitHub']) {
      expect(text).toContain(name)
    }
  })

  it.each([
    ['de', ['Sprach-Cookie', 'govue-language', 'Kontaktdatei']],
    ['en', ['language cookie', 'govue-language', 'contact file']],
  ] as const)('does not claim a cookie or a download in %s', async (locale, phrases) => {
    // The site sets no cookie and offers no file download. The text of the template that
    // says so is dropped.
    const text = await textOf(PrivacyView, locale)
    expect(phrases.filter((phrase) => text.includes(phrase))).toEqual([])
  })

  it.each([
    [
      'de',
      [
        'Impressionen',
        'Instagram',
        'Facebook',
        'LinkedIn',
        'WhatsApp',
        'Telefax',
        'Business-Konto',
        'Allgemeine Geschäftsbedingungen',
      ],
    ],
    [
      'en',
      [
        'Impressions',
        'Instagram',
        'Facebook',
        'LinkedIn',
        'WhatsApp',
        'fax',
        'Business account',
        'Terms and Conditions',
      ],
    ],
  ] as const)(
    'drops the sections of ostendorf.tech this site has no basis for in %s',
    async (locale, dropped) => {
      const text = await textOf(PrivacyView, locale)
      for (const phrase of dropped) {
        expect(text).not.toContain(phrase)
      }
    },
  )

  it.each([
    [
      'de',
      [
        'Geschäftstätigkeit',
        'Kunden',
        'Auftragsverarbeitung',
        'gemeinsame Verarbeitung',
        'gemeinsamen Verarbeitung',
      ],
    ],
    [
      'en',
      ['business activities', 'customers', 'data processing agreement', 'joint controllership'],
    ],
  ] as const)(
    'names no business, customers or processing agreements in %s',
    async (locale, phrases) => {
      // The site sells nothing and has no customers. The recipients passage of
      // ostendorf.tech that speaks of them is dropped. "Auftragsverarbeiter" alone stays
      // allowed: the hosting section says there is none.
      const text = await textOf(PrivacyView, locale)
      expect(phrases.filter((phrase) => text.includes(phrase))).toEqual([])
    },
  )

  it.each(locales)('has no dispute resolution section in %s', async (locale) => {
    const text = (await textOf(PrivacyView, locale)).toLowerCase()
    expect(text).not.toContain('streitbeilegung')
    expect(text).not.toContain('dispute resolution')
  })

  it.each(locales)('uses the pseudonymous wording, not "anonymous", in %s', async (locale) => {
    const text = await textOf(PrivacyView, locale)
    expect(text).not.toMatch(/anonym/i)
    expect(text).toContain(locale === 'de' ? 'pseudonyme Kennung' : 'pseudonymous identifier')
  })

  it('names no hosting provider and no home hosting', async () => {
    for (const locale of locales) {
      const text = await textOf(PrivacyView, locale)
      expect(text).not.toMatch(/zu hause|at home|at my home/i)
      expect(text).not.toMatch(/hetzner|strato|ionos|ovh|aws|amazon/i)
    }
  })

  it('links the English policy to the German one', async () => {
    const link = (await renderPage(PrivacyView, 'en')).querySelector('a[hreflang="de"]')
    expect(link?.getAttribute('href')).toBe('/de/privacy')
  })
})

describe('the German and English texts', () => {
  it.each([
    ['imprint', ImprintView],
    ['privacy', PrivacyView],
  ] as const)(
    'say the same: one heading per chapter in both languages (%s)',
    async (_name, view) => {
      const headings = async (locale: Locale) =>
        (await renderPage(view, locale)).querySelectorAll('h2, h3, h4').length
      expect(await headings('en')).toBe(await headings('de'))
    },
  )

  it('mark the English privacy and imprint pages as a translation of the binding German text', async () => {
    expect((await renderPage(ImprintView, 'en')).textContent).toContain('legally binding')
    expect((await renderPage(PrivacyView, 'en')).textContent).toContain('legally binding')
  })

  it('link the same external addresses in both languages', async () => {
    const hrefs = async (locale: Locale) =>
      [...(await renderPage(PrivacyView, locale)).querySelectorAll('a')]
        .map((a) => a.getAttribute('href'))
        .filter((href) => href !== null && !href.startsWith('/'))
        .sort()
    expect(await hrefs('en')).toEqual(await hrefs('de'))
  })
})

describe.each(locales)('the %s footer', (locale) => {
  it('links the imprint and the privacy page of its own language at the exact path', () => {
    const { container } = render(AppFooter, { global: { plugins: appPlugins(locale) } })
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs).toContain(`/${locale}/imprint`)
    expect(hrefs).toContain(`/${locale}/privacy`)
  })

  it('has no terms link, the site has no terms', () => {
    const { container } = render(AppFooter, { global: { plugins: appPlugins(locale) } })
    const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs.some((href) => href?.endsWith('/terms'))).toBe(false)
  })
})

describe('the route table', () => {
  it('marks the imprint and the privacy page legal and has no terms route', () => {
    const legal = routeTable.filter((entry) => entry.legal).map((entry) => entry.slug)
    expect(legal.sort()).toEqual(['imprint', 'privacy'])
    expect(routeTable.some((entry) => entry.slug === 'terms')).toBe(false)
  })
})
