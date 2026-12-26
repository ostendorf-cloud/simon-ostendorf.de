// SPDX-License-Identifier: Apache-2.0

// Loads the site from a running image in Chromium and fails on a
// Content-Security-Policy violation, a page error, a console error, a failed request or a request
// to another origin. The page must work with no call outside its own origin.
//
// It opens the root addresses and both languages, switches the language and the theme with the controls of the page, and
// opens the page of an unknown address. On the CV page it checks that the levels of the skills show
// exactly when SHOW_SKILL_LEVELS is set.
//
// Usage: node scripts/image-csp.ts <site url>
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const siteUrl = process.argv[2]
if (!siteUrl) {
  console.error('usage: node scripts/image-csp.ts <site url>')
  process.exit(2)
}
const origin = new URL(siteUrl).origin
// The page may live below a path. The paths below are paths of the site.
const base = new URL(siteUrl).pathname.replace(/\/+$/, '')
const at = (path: string) => new URL(base + path, siteUrl).href

const problems: string[] = []
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const openPage = (path: string) => page.goto(at(path), { waitUntil: 'networkidle' })
  let expectNotFound = false
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`)
    })
  })
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    // The page of an unknown address: the browser logs the status, and Nuxt logs the error it shows.
    if (expectNotFound && !message.text().startsWith('CSP violation')) return
    problems.push(`console error: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.push(`page error: ${error.message}`))
  page.on('requestfailed', (request) => {
    // The browser cancels a request that the page does not need any more, for example the prefetch
    // of the data of the other language when the check opens the next page. That is no failure.
    if (request.failure()?.errorText === 'net::ERR_ABORTED') return
    problems.push(`request failed: ${request.url()}`)
  })
  page.on('request', (request) => {
    const url = request.url()
    if (!url.startsWith('data:') && !url.startsWith('blob:') && new URL(url).origin !== origin) {
      problems.push(`request to another origin: ${url}`)
    }
  })

  for (const path of ['/', '/imprint', '/privacy', '/de-DE', '/en-US', '/de-DE/imprint', '/en-US/privacy']) {
    const response = await page.goto(at(path), { waitUntil: 'networkidle' })
    if (response?.status() !== 200) problems.push(`${path} answered ${response?.status()}`)
    // The root addresses lead on to a language page: the check goes on with the page it landed on.
    const landed = new URL(page.url()).pathname.slice(base.length)
    if (['/', '/imprint', '/privacy'].includes(path)) {
      if (!/^\/(de-DE|en-US)/.test(landed)) problems.push(`${path} led to ${landed}, not to a language`)
      continue
    }
    const header = response?.headers()['content-security-policy'] ?? ''
    if (!header.includes("script-src 'self'") || !header.includes("'sha256-"))
      problems.push(`${path}: the policy has no script hashes`)
    // The structured data is a data block. It must be there, parse and hold no placeholder.
    const data = await page.locator('script[type="application/ld+json"]').first().textContent()
    try {
      JSON.parse(data ?? '')
    } catch {
      problems.push(`${path}: the structured data is missing or no JSON`)
    }
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
    if (canonical === null || !canonical.endsWith(path))
      problems.push(`${path}: the canonical link is ${canonical}`)
  }

  // The settings of the running image: the footer shows the legal links and the repository.
  await page.goto(at('/de-DE'), { waitUntil: 'networkidle' })
  for (const [name, href] of [
    ['Impressum', process.env.IMPRINT_URL],
    ['Datenschutz', process.env.PRIVACY_URL],
  ]) {
    if (!href) continue
    const link = page.getByRole('navigation', { name: 'Rechtliches' }).getByRole('link', { name })
    if ((await link.getAttribute('href')) !== href)
      problems.push(`the ${name} link does not point to ${href}`)
  }
  const repository = process.env.REPOSITORY_URL
  if (repository) {
    const href = await page.getByRole('link', { name: 'Quellcode' }).getAttribute('href')
    if (href !== repository) problems.push(`the repository link is ${href}, want ${repository}`)
  }

  // The menus of both switches open and work without a policy violation: no inline style may be injected.
  await page.getByRole('button', { name: 'Sprache: Deutsch' }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await page.waitForURL(`**${base}/en-US`)
  await page.getByRole('heading', { level: 1, name: 'Simon Ostendorf' }).waitFor({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  await page.locator('html.dark').waitFor({ timeout: 5_000 })

  // The legal pages are written again by the browser when the language changes. The file server has
  // written the values into the script as well, and "" for an empty value. After the switch the page
  // must hold no placeholder, no line of an emptied value and no label without its value.
  // GONE_LABELS is a JSON list of the words of the lines of the emptied values, in both languages.
  const gone: string[] = JSON.parse(process.env.GONE_LABELS ?? '[]')
  const labels = [
    'Telefon:',
    'Phone:',
    'Vertreten durch:',
    'Represented by:',
    'Inhaltlich verantwortlich:',
    'Content responsible:',
    'Kontakt für Datenschutzfragen:',
    'Data protection contact:',
  ]
  for (const [from, to, name, fromName, kind] of [
    ['de-DE', 'en-US', 'English', 'Sprache', 'imprint'],
    ['de-DE', 'en-US', 'English', 'Sprache', 'privacy'],
    ['en-US', 'de-DE', 'Deutsch', 'Language', 'imprint'],
    ['en-US', 'de-DE', 'Deutsch', 'Language', 'privacy'],
  ] as const) {
    await openPage(`/${from}/${kind}`)
    await page.getByRole('button', { name: new RegExp(`^${fromName}: `) }).click()
    await page.getByRole('menuitemradio', { name }).click()
    await page.waitForURL(`**${base}/${to}/${kind}`)
    await page.locator('main h1').waitFor({ timeout: 10_000 })
    await page.waitForLoadState('networkidle')
    const text = await page.locator('main').innerText()
    const where = `${from} to ${to} on /${kind}`
    if (text.includes('__ss_')) problems.push(`${where}: a placeholder is shown`)
    for (const word of gone) {
      if (text.includes(word)) problems.push(`${where}: the line "${word}" is shown, its value is empty`)
    }
    for (const label of labels) {
      if (new RegExp(`${label}\\s*(\\n|$)`).test(text)) problems.push(`${where}: "${label}" has no value`)
    }
    if (/\bundefined\b|\bnull\b/.test(text)) problems.push(`${where}: the text shows undefined or null`)
  }

  // The CV page: the file server removes the level of a skill while the setting is empty. Only the
  // visible text counts, and the levels of languages show in both cases.
  const showLevels = Boolean(process.env.SHOW_SKILL_LEVELS)
  const checkCv = async (locale: string, where: string) => {
    await page.locator('#skills li').first().waitFor({ timeout: 10_000 })
    await page.waitForLoadState('networkidle')
    const file = new URL(`../data/cv/cv.${locale.slice(0, 2)}.json`, import.meta.url)
    const messages = new URL(`../i18n/locales/${locale}.json`, import.meta.url)
    const data = JSON.parse(readFileSync(file, 'utf8')) as { skills: unknown[] }
    const { cv } = JSON.parse(readFileSync(messages, 'utf8')) as { cv: { level: Record<string, string> } }
    const skills = await page.locator('#skills li').allInnerTexts()
    if (skills.length !== data.skills.length)
      problems.push(`${where}: ${skills.length} skills are shown, want ${data.skills.length}`)
    const wrong = skills.filter((text) =>
      showLevels
        ? !Object.values(cv.level).some((level) => text.trim().endsWith(`· ${level}`))
        : text.includes('·'),
    )
    if (wrong.length > 0) {
      const want = showLevels ? 'lack a level' : 'show a level'
      problems.push(`${where}: ${wrong.length} skills ${want}, for example "${wrong[0]}"`)
    }
    const languages = await page.locator('#languages li p:last-child').allInnerTexts()
    if (languages.length === 0 || languages.some((text) => text.trim() === ''))
      problems.push(`${where}: the levels of the languages are missing`)
    if ((await page.locator('main').innerText()).includes('__ss_'))
      problems.push(`${where}: a placeholder is shown`)
  }
  for (const locale of ['de-DE', 'en-US']) {
    await openPage(`/${locale}/cv`)
    await checkCv(locale, `/${locale}/cv`)
  }
  await openPage('/de-DE/cv')
  await page.getByRole('button', { name: /^Sprache: / }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await page.waitForURL(`**${base}/en-US/cv`)
  await page.locator('#experience h2', { hasText: 'Experience' }).waitFor({ timeout: 10_000 })
  await checkCv('en-US', 'de-DE to en-US on /cv')

  expectNotFound = true
  const missing = await page.goto(at('/no-such-page'), { waitUntil: 'networkidle' })
  if (missing?.status() !== 404) problems.push(`/no-such-page answered ${missing?.status()}, want 404`)
  await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 10_000 })
  // The controls of the 404 page work without a violation too.
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^(Language|Sprache): / })
    .click()
  await page.getByRole('menuitemradio').first().waitFor({ timeout: 5_000 })
  await page.keyboard.press('Escape')
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^(Theme|Farbdarstellung)$/ })
    .click()
  await page.getByRole('menuitemradio').first().click()
} catch (error) {
  problems.push(`the check failed: ${error instanceof Error ? error.message : String(error)}`)
} finally {
  await browser.close()
}

if (problems.length > 0) {
  for (const problem of new Set(problems)) console.error(`image-csp: ${problem}`)
  process.exit(1)
}
console.log('image-csp: no policy violation, no failed request and no request to another origin')
