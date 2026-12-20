// SPDX-License-Identifier: LicenseRef-Proprietary

import { defaultLocale, readSettings } from './shared/settings'

// The addresses are build-time settings, read in one place: shared/settings.ts.
const settings = readSettings(process.env)

// The site of Simon Ostendorf. A static site: every page is rendered to HTML at build time.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },
  telemetry: false,

  // The shared UI library: tokens, the controls and the color mode.
  extends: ['@ostendorf-cloud/ui'],

  modules: ['@nuxt/eslint', '@nuxtjs/i18n'],

  // The tokens of the site, loaded after the layer. They override the defaults of the library.
  css: ['~/assets/css/site.css'],

  typescript: { strict: true, typeCheck: false },

  devServer: { host: '127.0.0.1', port: 3300 },

  runtimeConfig: { public: { ...settings } },

  nitro: {
    // static-server compresses nothing when a request arrives, so the build writes .gz and .br files.
    compressPublicAssets: true,
    prerender: {
      // The root pages that lead to a language, the two files for search engines and the page for
      // an unknown address. The pages of the languages are found through their links.
      routes: [
        '/index.html',
        '/cv/index.html',
        '/imprint/index.html',
        '/privacy/index.html',
        '/de-DE',
        '/en-US',
        '/de-DE/cv',
        '/en-US/cv',
        '/de-DE/imprint',
        '/en-US/imprint',
        '/de-DE/privacy',
        '/en-US/privacy',
        '/robots.txt',
        '/sitemap.xml',
        '/404.html',
      ],
      failOnError: true,
    },
  },

  app: {
    head: {
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },

  i18n: {
    strategy: 'prefix',
    defaultLocale,
    baseUrl: settings.siteUrl,
    locales: [
      { code: 'de-DE', language: 'de-DE', name: 'Deutsch', file: 'de-DE.json' },
      { code: 'en-US', language: 'en-US', name: 'English', file: 'en-US.json' },
    ],
    // The path decides the language. The root addresses are files that choose one with a script
    // (public/choose-language.js), so the module sets no cookie: the site has none.
    detectBrowserLanguage: false,
  },
})
