import { onMounted, ref, watch, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { createClient } from '@ostendorf-cloud/govue'

/** The cv data this page reads: the JSON of the API's GET /api/cv?lang=
 *  (schema_version 1), which mirrors the Document type of the cv module's
 *  client package. Only the fields the page shows are typed. An optional
 *  scalar is null when it is not set. */
export interface CvExperience {
  id: string
  employer: string
  title: string
  start: string
  end: string | null
  summary: string | null
  location: string | null
  employment_type: string | null
}

export interface CvEducation {
  id: string
  institution: string
  degree: string
  start: string
  end: string | null
  summary: string | null
  grade: string | null
}

/** CvCertificate is one certificate. issued and valid_until are YYYY-MM, and
 *  valid_until is null for a certificate that does not expire. */
export interface CvCertificate {
  id: string
  name: string
  issuer: string
  issued: string
  valid_until: string | null
}

export interface CvSkill {
  id: string
  name: string
  level: string
  category: string
}

/** CvSkillCategory is one skill group. The list is in display order. */
export interface CvSkillCategory {
  id: string
  name: string
  order: number | null
}

export interface CvProject {
  id: string
  github_repo: string
  description: string
  languages?: { name: string; bytes: number }[]
}

/** CvSpokenLanguage is a language the owner speaks, not the language of the
 *  document. It uses the same four levels as a skill. */
export interface CvSpokenLanguage {
  id: string
  name: string
  level: string
}

export interface CvDocument {
  schema_version: number
  language: string
  experience: CvExperience[]
  education: CvEducation[]
  certificates: CvCertificate[]
  skills: CvSkill[]
  skill_categories: CvSkillCategory[]
  projects: CvProject[]
  languages: CvSpokenLanguage[]
}

/** CvState is what the page renders: nothing yet, the document, or the
 *  neutral placeholder. Every failure is "unavailable": a 503 of the API
 *  (not configured or no copy), a network failure, a timeout, a document of
 *  another schema. The visitor can do nothing about the difference. */
export type CvState =
  { status: 'loading' } | { status: 'ready'; document: CvDocument } | { status: 'unavailable' }

/** SCHEMA_VERSION is the one version of the document this page understands. */
const SCHEMA_VERSION = 1

/** SECTIONS are the lists the page needs. A document that lacks one, or
 *  carries null for it, is refused whole rather than shown as half a page. */
const SECTIONS = [
  'experience',
  'education',
  'certificates',
  'skills',
  'skill_categories',
  'projects',
  'languages',
] as const

/** isCvDocument is the one check of what the API answered. */
export function isCvDocument(value: unknown): value is CvDocument {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const doc = value as Record<string, unknown>
  return doc.schema_version === SCHEMA_VERSION && SECTIONS.every((s) => Array.isArray(doc[s]))
}

/** fetchCv reads the cv document of one language from this site's own API.
 *  It is the only request the page makes, to the same origin only, carrying
 *  the language and nothing else, through govue's client, the one place an
 *  app calls fetch. A failure of any kind resolves to null. */
export async function fetchCv(locale: string, signal?: AbortSignal): Promise<CvDocument | null> {
  try {
    const client = createClient({ baseUrl: '/api' })
    const doc = await client.get<unknown>('/cv', { query: { lang: locale }, signal })
    return isCvDocument(doc) ? doc : null
  } catch {
    return null
  }
}

/** useCv loads the cv document in the browser, after mount: the prerender
 *  never fetches, so it writes the shell with the loading state. A change of
 *  language loads the other document. */
export function useCv(): { state: Ref<CvState> } {
  const { locale } = useI18n()
  const state = ref<CvState>({ status: 'loading' })
  let current = 0

  async function reload(): Promise<void> {
    const request = ++current
    state.value = { status: 'loading' }
    const document = await fetchCv(locale.value)
    if (request !== current) {
      return // a newer load replaced this one
    }
    state.value = document ? { status: 'ready', document } : { status: 'unavailable' }
  }

  onMounted(() => {
    void reload()
    watch(locale, () => void reload())
  })

  return { state }
}

/** pdfUrl is the link of the PDF in a language. The API answers 503 for it
 *  when cvd has no copy, so the page offers it only with a document. */
export function pdfUrl(locale: string): string {
  return `/api/cv.pdf?lang=${encodeURIComponent(locale)}`
}

/** hasContent is true when the document has anything the page shows. */
export function hasContent(document: CvDocument): boolean {
  return (
    document.experience.length > 0 ||
    document.education.length > 0 ||
    document.certificates.length > 0 ||
    document.skills.length > 0 ||
    document.projects.length > 0 ||
    document.languages.length > 0
  )
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/

/** isExpired is true when validUntil, a YYYY-MM month, is before the month of
 *  now, in UTC like the PDF of cvd: a certificate is valid through its last
 *  month. No value, or one that is not a month, is not expired. */
export function isExpired(validUntil: string | null, now: Date = new Date()): boolean {
  if (validUntil === null || !MONTH.test(validUntil)) {
    return false
  }
  return validUntil < now.toISOString().slice(0, 7)
}

/** formatMonth writes a YYYY-MM month in the page language, for example "Mar
 *  2026". A value that is no month is returned as it is. */
export function formatMonth(value: string, locale: string): string {
  const match = MONTH.exec(value)
  if (!match) {
    return value
  }
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date)
}

/** LEVELS are the four levels of a skill or a spoken language, lowest first.
 *  cvd refuses any other value. */
export const LEVELS = ['familiar', 'working', 'proficient', 'expert'] as const
export type Level = (typeof LEVELS)[number]

/** level narrows a value of the document to one of the four, or undefined for
 *  one this page does not know, which then shows no level rather than a
 *  guess. */
export function knownLevel(value: string): Level | undefined {
  return LEVELS.find((l) => l === value)
}

/** SkillGroup is one category with its skills. name is undefined for the
 *  skills whose category the document does not list. */
export interface SkillGroup {
  id: string
  name: string | undefined
  skills: CvSkill[]
}

/** groupSkills puts the skills under their categories, in the display order
 *  of the document. Within a category the higher level comes first and the
 *  document's own order breaks a tie, the order of the PDF. A category with no
 *  skill is left out, and skills of an unlisted category come last in a group
 *  of their own. */
export function groupSkills(document: CvDocument): SkillGroup[] {
  const rank = (skill: CvSkill) => LEVELS.indexOf(skill.level as Level)
  const byLevel = (a: CvSkill, b: CvSkill) => rank(b) - rank(a)

  const known = new Set(document.skill_categories.map((c) => c.id))
  const groups: SkillGroup[] = document.skill_categories.map((c) => ({
    id: c.id,
    name: c.name,
    skills: document.skills.filter((s) => s.category === c.id).sort(byLevel),
  }))
  groups.push({
    id: '',
    name: undefined,
    skills: document.skills.filter((s) => !known.has(s.category)).sort(byLevel),
  })
  return groups.filter((g) => g.skills.length > 0)
}

/** repositoryUrl is the GitHub page of a project's repository, or undefined
 *  when the document names none or one that is not a plain owner/name pair, so
 *  a link built from the document can only ever point at GitHub. */
export function repositoryUrl(project: CvProject): string | undefined {
  return /^[\w.-]+\/[\w.-]+$/.test(project.github_repo)
    ? `https://github.com/${project.github_repo}`
    : undefined
}

/** projectName is the name of a project on the page: the repository's own
 *  name, or the id without one. */
export function projectName(project: CvProject): string {
  const name = project.github_repo.split('/').pop()
  return name ? name : project.id
}

/** projectLanguages is the names of a project's languages, in the order the
 *  document gives them, largest first. A language with no bytes is dropped. */
export function projectLanguages(project: CvProject): string[] {
  return (project.languages ?? []).filter((l) => l.bytes > 0).map((l) => l.name)
}
