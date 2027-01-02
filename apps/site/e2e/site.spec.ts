// SPDX-License-Identifier: Apache-2.0

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// The suite runs the static build with the default addresses. Its operator values are the
// placeholders of the file server, because only a running image writes the real values in. The image
// is tested by `task check:image-run`.
const locales = [
  { code: 'de-DE', home: 'Simon Ostendorf', imprint: 'Impressum', privacy: 'Datenschutzerklärung' },
  { code: 'en-US', home: 'Simon Ostendorf', imprint: 'Imprint', privacy: 'Privacy policy' },
] as const
const paths = ['', '/cv', '/imprint', '/privacy'] as const
const themes = ['light', 'dark'] as const

// The title of the open station with the latest start in the English CV data, so a new import does
// not break the test. It repeats the rule of currentRole, which the unit tests cover.
function newestOpenTitle(): string {
  const cv = JSON.parse(readFileSync(new URL('../data/cv/cv.en.json', import.meta.url), 'utf8')) as {
    experience: { title: string; start: string; end: string | null }[]
  }
  const open = cv.experience
    .filter((entry) => entry.end === null)
    .sort((a, b) => (a.start < b.start ? 1 : -1))
  return (open[0] ?? cv.experience.sort((a, b) => b.start.localeCompare(a.start))[0]!).title
}

async function useTheme(page: Page, theme: (typeof themes)[number]) {
  await page.addInitScript((value) => window.localStorage.setItem('ui-color-mode', value), theme)
}

for (const locale of locales) {
  for (const path of paths) {
    for (const theme of themes) {
      test(`${locale.code}${path || ' home'} has no accessibility violation in ${theme} mode`, async ({
        page,
      }) => {
        await useTheme(page, theme)
        await page.goto(`/${locale.code}${path}`)
        await expect(page.locator('h1')).toHaveCount(1)
        await expect(page.locator('html')).toHaveAttribute('lang', locale.code)
        if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
        const result = await new AxeBuilder({ page }).analyze()
        expect(
          result.violations.map(
            (violation) =>
              `${violation.id}: ${violation.help} ${violation.nodes.map((node) => node.html.slice(0, 120)).join(' | ')}`,
          ),
        ).toEqual([])
      })
    }
  }
}

test('the home page leads to the other two sites', async ({ page }) => {
  await page.goto('/en-US')
  await expect(page.getByRole('link', { name: 'Go to ostendorf.dev' })).toHaveAttribute(
    'href',
    /ostendorf\.dev/,
  )
})

test('the privacy policy has a section for every other site and a link to each', async ({ page }) => {
  await page.goto('/en-US/privacy')
  for (const id of ['ostendorf-dev', 'ostendorf-tech', 'me-ostendorf-link', 'burnlink', 'qarr', 'wishlist']) {
    await expect(page.locator(`#site-${id}`)).toBeVisible()
  }
})

test('the privacy policy of the German page is German and names the sections', async ({ page }) => {
  await page.goto('/de-DE/privacy')
  await expect(page.locator('#server-logs')).toContainText('Server-Log-Dateien')
  await expect(page.locator('main [lang="de-DE"]').first()).toBeVisible()
  await expect(page.locator('main')).not.toContainText('Umami')
})

test('the privacy policy names the contract with Cloudflare in both languages', async ({ page }) => {
  await page.goto('/de-DE/privacy')
  await expect(page.locator('#cloudflare')).toContainText('Vertrag über Auftragsverarbeitung')
  await page.goto('/en-US/privacy')
  await expect(page.locator('#cloudflare')).toContainText('data processing agreement')
})

test('the language switch keeps the page and stores the choice', async ({ page }) => {
  await page.goto('/de-DE/imprint')
  await expect(page.getByRole('main')).toContainText('Streitbeilegungsverfahren')
  await page.getByRole('button', { name: /^(Sprache|Language): / }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en-US\/imprint$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  await expect(page.getByRole('main')).toContainText('dispute resolution proceedings')
  await waitUntilIdle(page)
  expect((await storedKeys(page)).local).toEqual(['ui-locale'])
  expect(await page.context().cookies()).toEqual([])
  expect(await page.evaluate(() => window.localStorage.getItem('ui-locale'))).toBe('en-US')
})

test('the footer links the imprint and the privacy policy from the settings', async ({ page }) => {
  await page.goto('/en-US')
  const nav = page.getByRole('navigation', { name: 'Legal' })
  await expect(nav.getByRole('link', { name: 'Imprint' })).toHaveAttribute(
    'href',
    'https://simon-ostendorf.de/imprint',
  )
  await expect(nav.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
    'href',
    'https://simon-ostendorf.de/privacy',
  )
})

test('the footer leads from the home page to the CV, which shows the experience', async ({ page }) => {
  await page.goto('/en-US')
  await page.locator('footer').getByRole('link', { name: 'CV' }).click()
  await expect(page).toHaveURL(/\/en-US\/cv$/)
  await expect(page.locator('#experience')).toBeVisible()
  await expect(page.locator('#experience h2')).toHaveText('Experience')
})

test('the language switch keeps the CV page', async ({ page }) => {
  await serveCv(page)
  await page.goto('/de-DE/cv')
  await expect(page.locator('#experience h2')).toHaveText('Berufserfahrung')
  await expect(page.locator('a[download]')).toHaveAttribute('download', 'cv.de.pdf')
  await page.getByRole('button', { name: /^(Sprache|Language): / }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en-US\/cv$/)
  await expect(page.locator('#experience h2')).toHaveText('Experience')
  await expect(page.locator('a[download]')).toHaveAttribute('download', 'cv.en.pdf')
})

test('the theme switch changes the mode and keeps it after a reload', async ({ page }) => {
  await page.goto('/en-US')
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

for (const path of ['/', '/cv', '/imprint', '/privacy']) {
  test(`${path} offers both languages without a script`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto(path)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await page.getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(new RegExp(`/en-US${path === '/' ? '' : path}$`))
    await context.close()
  })

  test(`${path} leads to the language of the browser`, async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US' })
    const page = await context.newPage()
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/en-US${path === '/' ? '' : path}$`))
    await context.close()
  })

  test(`${path} leads to the stored language before the language of the browser`, async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US' })
    await context.addInitScript(() => window.localStorage.setItem('ui-locale', 'de-DE'))
    const page = await context.newPage()
    await page.goto(path)
    await expect(page).toHaveURL(new RegExp(`/de-DE${path === '/' ? '' : path}$`))
    await context.close()
  })
}

test('a language the site does not have leads to German', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' })
  const page = await context.newPage()
  await page.goto('/privacy')
  await expect(page).toHaveURL(/\/de-DE\/privacy$/)
  await context.close()
})

test('an unknown address answers with the error page', async ({ page }) => {
  const response = await page.goto('/en-US/nothing-here')
  expect(response?.status()).toBe(404)
  await expect(page.locator('h1')).toHaveCount(1)
})

for (const locale of locales) {
  for (const path of paths) {
    test(`${locale.code}${path || ' home'} fits a phone of 360 pixels without a sideways scroll`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 })
      await page.goto(`/${locale.code}${path}`)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
}

for (const locale of locales) {
  for (const path of paths) {
    for (const width of [375, 768, 1280]) {
      test(`${locale.code}${path || ' home'} shows the language and theme controls apart at ${width} pixels`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.goto(`/${locale.code}${path}`)
        const language = page.getByRole('button', { name: /^(Sprache|Language): / })
        const theme = page.getByRole('button', { name: /^(Farbdarstellung|Theme)$/ })
        await expect(language).toBeVisible()
        await expect(theme).toBeVisible()
        const a = (await language.boundingBox())!
        const b = (await theme.boundingBox())!
        const [left, right] = a.x < b.x ? [a, b] : [b, a]
        expect(right.x - (left.x + left.width)).toBeGreaterThanOrEqual(4)
        expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(2)
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(0)
      })
    }
  }
}

test('the theme button shows one icon and its menu offers three modes', async ({ page }) => {
  await page.goto('/en-US')
  const button = page.getByRole('button', { name: 'Theme' })
  await expect(button.locator('svg:visible')).toHaveCount(1)
  await button.click()
  await expect(page.getByRole('menuitemradio')).toHaveText(['Light', 'Dark', 'System'])
})

for (const theme of themes) {
  test(`the theme button shows the icon of the stored ${theme} mode from the start`, async ({ page }) => {
    await useTheme(page, theme)
    await page.goto('/en-US')
    const icons = page.getByRole('button', { name: 'Theme' }).locator('svg:visible')
    await expect(icons).toHaveCount(1)
    await expect(icons).toHaveClass(new RegExp(`theme-icon-${theme}`))
  })
}

test('the CV shows the name and the current role and hides the page frame in print', async ({ page }) => {
  await page.goto('/en-US/cv')
  await expect(page.locator('h1')).toHaveText('Simon Ostendorf')
  await expect(page.locator('main header p').first()).toContainText(newestOpenTitle())
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('banner')).toBeHidden()
  await expect(page.locator('footer')).toBeHidden()
})

for (const locale of locales) {
  test(`${locale.code} CV lists the skills without a level and the languages with one`, async ({ page }) => {
    await page.goto(`/${locale.code}/cv`)
    const skills = page.locator('#skills li')
    await expect(skills.first()).toBeVisible()
    for (const text of await skills.allInnerTexts()) expect(text).not.toContain('·')
    const levels = page.locator('#languages li p:last-child')
    await expect(levels.first()).toBeVisible()
    for (const text of await levels.allInnerTexts()) expect(text.trim()).not.toBe('')
  })
}

// The privacy policy (LegalLocalStorage) names every entry the site writes to the storage of
// the browser. A new key here needs a new sentence there.
async function storedKeys(page: Page) {
  return page.evaluate(() => ({
    local: Object.keys(window.localStorage).sort(),
    session: Object.keys(window.sessionStorage).sort(),
  }))
}

// The color mode module writes in an idle callback after hydration, so the page has to be idle first.
async function waitUntilIdle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        window.requestIdleCallback(() => window.requestIdleCallback(() => resolve())),
      ),
  )
}

test('a visit without a choice stores only the scroll positions', async ({ page }) => {
  await page.goto('/en-US')
  await waitUntilIdle(page)
  expect(await storedKeys(page)).toEqual({ local: [], session: ['vue-router:scroll'] })
  await page.locator('footer').getByRole('link', { name: 'CV' }).click()
  await expect(page).toHaveURL(/\/en-US\/cv$/)
  await waitUntilIdle(page)
  expect(await storedKeys(page)).toEqual({ local: [], session: ['vue-router:scroll'] })
  expect(await page.context().cookies()).toEqual([])
})

test('a choice of the color scheme is stored', async ({ page }) => {
  await page.goto('/en-US')
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('ui-color-mode'))).toBe('dark')
  await page.getByRole('button', { name: 'Theme' }).click()
  await page.getByRole('menuitemradio', { name: 'System' }).click()
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('ui-color-mode'))).toBeNull()
})

test('a page script that fails to load leaves only the entries of the privacy policy', async ({ page }) => {
  const scripts = async (path: string) =>
    [...(await (await page.request.get(path)).text()).matchAll(/\/_nuxt\/[\w-]+\.js/g)].map(([name]) => name)
  const home = new Set(await scripts('/en-US'))
  const cvOnly = (await scripts('/en-US/cv')).filter((name) => !home.has(name))
  expect(cvOnly.length).toBeGreaterThan(0)
  await page.route(
    (url) => cvOnly.includes(url.pathname),
    (route) => route.abort(),
  )
  await page.goto('/en-US')
  await waitUntilIdle(page)
  await page.locator('footer').getByRole('link', { name: 'CV' }).click()
  await expect(page).toHaveURL(/\/en-US\/cv$/)
  await expect
    .poll(async () => (await storedKeys(page)).session)
    .toEqual(['nuxt:reload', 'nuxt:reload:state', 'vue-router:scroll'])
  expect((await storedKeys(page)).local).toEqual([])
})

async function serveCv(page: Page) {
  await page.route('**/api/v1/cv*', (route) => {
    const req = route.request()
    const lang = new URL(req.url()).searchParams.get('lang')
    if (req.url().includes('.pdf'))
      return route.fulfill({
        contentType: 'application/pdf',
        body: req.method() === 'HEAD' ? '' : '%PDF-demo',
      })
    const data = JSON.parse(readFileSync(new URL(`../data/cv/cv.${lang}.json`, import.meta.url), 'utf8'))
    data.experience[0].title = 'Demo role ' + lang
    return route.fulfill({ json: data })
  })
}

for (const { code } of locales) {
  const lang = code.slice(0, 2)
  test(code + ' refreshes the CV and downloads the localized PDF', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await serveCv(page)
    await page.goto('/' + code + '/cv')
    await expect(page.locator('#experience')).toContainText('Demo role ' + lang)
    const link = page.locator('a[download]')
    await expect(link).toHaveAttribute('href', '/api/v1/cv.pdf?lang=' + lang)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    const download = page.waitForEvent('download')
    await link.click()
    expect((await download).suggestedFilename()).toBe('cv.' + lang + '.pdf')
    await page.emulateMedia({ media: 'print' })
    await expect(link).toBeHidden()
  })
  test(code + ' reads the CV from the API host', async ({ page }) => {
    const calls: string[] = []
    page.on('request', (req) => {
      if (new URL(req.url()).pathname.includes('/v1/cv')) calls.push(req.url())
    })
    await page.route('https://api.example.test/v1/cv*', (route) => {
      const headers = { 'Access-Control-Allow-Origin': new URL(page.url()).origin }
      if (route.request().url().includes('.pdf'))
        return route.fulfill({ headers, contentType: 'application/pdf', body: '' })
      const data = JSON.parse(readFileSync(new URL(`../data/cv/cv.${lang}.json`, import.meta.url), 'utf8'))
      data.experience[0].title = 'API host role ' + lang
      return route.fulfill({ headers, json: data })
    })
    await page.route('**/' + code + '/cv', async (route) => {
      const response = await route.fetch()
      const html = await response.text()
      const split = html.replace('cvApiUrl:""', 'cvApiUrl:"https://api.example.test/"')
      expect(split).not.toEqual(html)
      await route.fulfill({ response, body: split })
    })
    await page.goto('/' + code + '/cv', { waitUntil: 'networkidle' })
    await expect(page.locator('#experience')).toContainText('API host role ' + lang)
    await expect(page.locator('a[download]')).toHaveAttribute(
      'href',
      'https://api.example.test/v1/cv.pdf?lang=' + lang,
    )
    expect(calls.sort()).toEqual([
      'https://api.example.test/v1/cv.pdf?lang=' + lang,
      'https://api.example.test/v1/cv?lang=' + lang,
    ])
  })
  for (const failure of ['503', 'html', 'broken', 'language', 'offline']) {
    test(code + ' keeps the bundled CV on ' + failure, async ({ page }) => {
      const data = JSON.parse(readFileSync(new URL(`../data/cv/cv.${lang}.json`, import.meta.url), 'utf8'))
      await page.route('**/api/v1/cv*', (route) => {
        if (failure === 'offline') return route.abort()
        if (failure === 'language') {
          const other = structuredClone(data)
          other.experience[0].title = 'Wrong language'
          return route.fulfill({ json: { ...other, language: lang === 'de' ? 'en' : 'de' } })
        }
        return route.fulfill({
          status: failure === '503' ? 503 : failure === 'html' ? 404 : 200,
          contentType: 'text/html',
          body: '<html>',
        })
      })
      await page.goto('/' + code + '/cv', { waitUntil: 'networkidle' })
      await expect(page.locator('#experience')).toContainText(data.experience[0].title)
      await expect(page.locator('#languages')).toBeVisible()
      await expect(page.locator('a[download]')).toHaveCount(0)
    })
  }
  test(code + ' makes no API requests when disabled', async ({ page }) => {
    const calls: string[] = []
    page.on('request', (req) => {
      if (new URL(req.url()).pathname.startsWith('/api/')) calls.push(req.method())
    })
    await page.route('**/' + code + '/cv', async (route) => {
      const response = await route.fetch()
      const html = await response.text()
      const disabled = html.replace('cvApi:"true"', 'cvApi:""')
      expect(disabled).not.toEqual(html)
      await route.fulfill({ response, body: disabled })
    })
    await page.goto('/' + code + '/cv', { waitUntil: 'networkidle' })
    await expect(page.locator('#experience')).toBeVisible()
    await expect(page.locator('a[download]')).toHaveCount(0)
    expect(calls).toEqual([])
  })
  test.describe(code + ' static CV', () => {
    test.use({ javaScriptEnabled: false })
    test('works without scripts', async ({ page }) => {
      await page.goto('/' + code + '/cv')
      await expect(page.locator('#experience')).toBeVisible()
      await expect(page.locator('#languages')).toBeVisible()
      await expect(page.locator('a[download]')).toHaveCount(0)
    })
  })
}
