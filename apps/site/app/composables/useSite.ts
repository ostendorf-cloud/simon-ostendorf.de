// SPDX-License-Identifier: LicenseRef-Proprietary

import { buildHead, type PagePath } from '../../shared/seo'
import type { Settings } from '../../shared/settings'

// The settings of the build: shared/settings.ts. They are written into every page. The file server
// writes the real addresses into the page when it starts, so the page a browser or a crawler gets
// is complete and the page the browser renders agrees with it.
export function useSiteSettings(): Settings {
  return useRuntimeConfig().public as unknown as Settings
}

// A link is null when its address is not set. The component then renders nothing: the file server
// leaves no element in the HTML for it either.
export function useSiteLinks() {
  const settings = useSiteSettings()
  return computed(() => ({
    repository: settings.repositoryUrl || null,
    // The legal pages have no default in the image: no address, no link.
    imprint: settings.imprintUrl || null,
    privacy: settings.privacyUrl || null,
  }))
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
