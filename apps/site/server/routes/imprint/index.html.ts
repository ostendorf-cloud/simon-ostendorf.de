// SPDX-License-Identifier: Apache-2.0

import { siteStartPage } from '../../utils/start-page'
import type { Settings } from '../../../shared/settings'

// Written once at build time: the prerender renders this route into a file. No server runs.
export default defineEventHandler((event) => {
  setHeader(event, 'Content-Type', 'text/html; charset=utf-8')
  return siteStartPage(useRuntimeConfig(event).public as unknown as Settings, 'imprint')
})
