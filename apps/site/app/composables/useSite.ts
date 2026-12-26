// SPDX-License-Identifier: Apache-2.0

import { buildHead, type PagePath } from '../../shared/seo'
import type { Settings } from '../../shared/settings'

// The settings of the build: shared/settings.ts. They are written into every page. The file server
// writes the real addresses into the page when it starts, so the page a browser or a crawler gets
// is complete and the page the browser renders agrees with it.
export function useSiteSettings(): Settings {
  return useRuntimeConfig().public as unknown as Settings
}

// The head of a page: title, description, canonical and alternate links, Open Graph data and
// structured data. The title and the description are message keys of the page, written out so the key check sees them.
export function usePageHead(path: PagePath, keys: { title: string; description: string }) {
  const { t, locale } = useI18n()
  const settings = useSiteSettings()
  useHead(() =>
    buildHead({
      settings,
      locale: locale.value,
      path,
      title: t(keys.title),
      description: t(keys.description),
    }),
  )
}
