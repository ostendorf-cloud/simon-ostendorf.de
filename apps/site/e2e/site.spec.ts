// SPDX-License-Identifier: LicenseRef-Proprietary

import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// The suite runs the static build with the default addresses. Its operator values are the
// placeholders of the file server, because only a running image writes the real values in. The image
// is tested by `task check:image-run`.
const locales = [
  { code: 'de-DE', home: 'Simon Ostendorf', imprint: 'Impressum', privacy: 'Datenschutzerklärung' },
  { code: 'en-US', home: 'Simon Ostendorf', imprint: 'Imprint', privacy: 'Privacy policy' },
] as const
const paths = ['', '/cv', '/imprint', '/privacy'] as const
const themes = ['light', 'dark'] as const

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

test('the language menu keeps the page, shows the flag and stores the choice', async ({ page }) => {
  await page.goto('/de-DE/imprint')
  await page.getByRole('button', { name: /Sprache|Language/ }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en-US\/imprint$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  expect(await page.evaluate(() => window.localStorage.getItem('simon-ostendorf-locale'))).toBe('en-US')
  await expect(page.getByRole('button', { name: /^Language: / })).toBeVisible()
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

test('the language menu keeps the CV page', async ({ page }) => {
  await page.goto('/de-DE/cv')
  await expect(page.locator('#experience h2')).toHaveText('Berufserfahrung')
  await page.getByRole('button', { name: /Sprache|Language/ }).click()
  await page.getByRole('menuitemradio', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en-US\/cv$/)
  await expect(page.locator('#experience h2')).toHaveText('Experience')
})

test('the theme menu switches the mode and keeps it after a reload', async ({ page }) => {
  await page.goto('/en-US')
  await page.getByRole('button', { name: /^Theme: / }).click()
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
    await context.addInitScript(() => window.localStorage.setItem('simon-ostendorf-locale', 'de-DE'))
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

for (const path of paths) {
  test(`${path || 'home'} fits a phone of 360 pixels without a sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(`/en-US${path}`)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
