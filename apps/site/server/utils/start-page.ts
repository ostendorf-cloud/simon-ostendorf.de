// SPDX-License-Identifier: Apache-2.0

import { startPage } from '#ui/start-page'
import { defaultLocale, locales, type Settings } from '../../shared/settings'
import { rootTitles, type RootTarget } from '../../shared/site-text'

const names = { 'de-DE': 'Deutsch', 'en-US': 'English' }

export function siteStartPage(settings: Settings, target: RootTarget): string {
  return startPage({
    locales: locales.map((code) => ({ code, name: names[code] })),
    defaultLocale,
    title: rootTitles[target],
    path: target ? `/${target}` : '',
    base: settings.basePath,
    siteUrl: settings.siteUrl,
    icon: `${settings.basePath}/favicon.svg`,
  })
}
