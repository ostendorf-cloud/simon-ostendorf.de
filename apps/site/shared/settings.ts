// SPDX-License-Identifier: Apache-2.0

// The build-time settings of the site, in one place. The pages, the sitemap and the canonical links
// read the addresses from here, and nothing else holds an address.
//
// The image is built once. Its build sets every variable to a placeholder of the file server, and
// the file server writes the real value into the files when the container starts. A build for
// development or for the tests takes the defaults below.

export const locales = ['de-DE', 'en-US'] as const
export type LocaleCode = (typeof locales)[number]
// German is the binding language of the legal text, so it is the default.
export const defaultLocale: LocaleCode = 'de-DE'

export interface Settings {
  /** The public address of this site, with its path. Canonical links, alternate links and the sitemap carry it. */
  siteUrl: string
  /** The source repository. */
  repositoryUrl: string
  /** The imprint and the privacy policy. On this site they point at the pages of this site. Empty means no link. */
  imprintUrl: string
  privacyUrl: string
  /** The base path in the files the build writes by hand: the root pages. Empty at the root of a host. */
  basePath: string
  /** Shows the level of each skill on the CV page. Any non-empty value shows the levels. */
  showSkillLevels: string
  /** Loads the current CV and offers the PDF from the CV service. Any non-empty value turns it on. */
  cvApi: string
  /** The address of the CV service on a host of its own. Empty means /api on the host of the page. */
  cvApiUrl: string
}

const defaults: Settings = {
  siteUrl: 'https://simon-ostendorf.de',
  repositoryUrl: 'https://github.com/ostendorf-cloud/simon-ostendorf.de',
  imprintUrl: 'https://simon-ostendorf.de/imprint',
  privacyUrl: 'https://simon-ostendorf.de/privacy',
  basePath: '',
  showSkillLevels: '',
  cvApi: 'true',
  cvApiUrl: '',
}

// The environment variable of each setting.
export const variables: Record<keyof Settings, string> = {
  siteUrl: 'SIMON_OSTENDORF_SITE_URL',
  repositoryUrl: 'SIMON_OSTENDORF_REPOSITORY_URL',
  imprintUrl: 'SIMON_OSTENDORF_IMPRINT_URL',
  privacyUrl: 'SIMON_OSTENDORF_PRIVACY_URL',
  basePath: 'SIMON_OSTENDORF_SITE_BASE',
  cvApi: 'SIMON_OSTENDORF_CV_API',
  cvApiUrl: 'SIMON_OSTENDORF_CV_API_URL',
  showSkillLevels: 'SIMON_OSTENDORF_SHOW_SKILL_LEVELS',
}

// A setting that may be empty, and a setting that is a plain value and no address.
const optional: (keyof Settings)[] = ['imprintUrl', 'privacyUrl', 'basePath', 'showSkillLevels', 'cvApiUrl']
const plain: (keyof Settings)[] = ['cvApi', 'basePath', 'showSkillLevels']

/** Checks that a value is an http or https address and returns it without a trailing slash. */
export function normalizeUrl(name: string, value: string): string {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${name} is not an address: ${value}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${name} must start with http:// or https://: ${value}`)
  }
  if (url.search !== '' || url.hash !== '') {
    throw new Error(`${name} must have no query and no fragment: ${value}`)
  }
  return value.replace(/\/+$/, '')
}

/** Reads the settings from the environment of the build. An empty variable counts as unset. */
export function readSettings(env: Record<string, string | undefined>): Settings {
  const result = { ...defaults }
  for (const key of Object.keys(variables) as (keyof Settings)[]) {
    const name = variables[key]
    const value = env[name]?.trim()
    if (!value && optional.includes(key)) {
      result[key] = defaults[key]
    } else if (plain.includes(key)) {
      result[key] = value ?? defaults[key]
    } else {
      result[key] = normalizeUrl(name, value || defaults[key])
    }
  }
  return result
}

/** The address of this site in one locale. */
export function pageUrl(settings: Settings, locale: string, path = ''): string {
  return `${settings.siteUrl}/${locale}${path}`
}
