// SPDX-License-Identifier: Apache-2.0

import cvDe from '../data/cv/cv.de.json'
import cvEn from '../data/cv/cv.en.json'

// The CV of the site. The data is the public part of the release of ostendorf-cloud/cv that go.mod
// pins. `task generate:cv` writes it into apps/site/data/cv, and the build bundles it. With the CV
// service the browser loads the same shape again (app/composables/useCv.ts). Pure functions, so tests
// can read them. The types follow the schema `Cv` in api/openapi.yaml.

export type Level = 'familiar' | 'working' | 'proficient' | 'expert'
export type ProjectState = 'active' | 'maintained' | 'archived' | 'in_development'

export interface Experience {
  id: string
  employer: string
  title: string
  start: string
  end: string | null
  summary: string | null
  location: string | null
  employment_type: string | null
}

export interface Education {
  id: string
  institution: string
  degree: string
  start: string
  end: string | null
  summary: string | null
  grade: string | null
}

export interface Certificate {
  id: string
  name: string
  issuer: string
  issued: string
  valid_until: string | null
}

export interface Skill {
  id: string
  name: string
  level?: Level
  category: string
}

export interface SkillCategory {
  id: string
  name: string
  order: number | null
}

// The types of a project link, in the order the page shows them.
export const linkTypes = ['repository', 'docs', 'website'] as const

export interface ProjectLink {
  type: (typeof linkTypes)[number]
  url: string
}

export interface Project {
  id: string
  github_repo: string
  description: string
  category: string
  emoji: string | null
  name: string
  summary?: string
  links?: ProjectLink[]
  state?: ProjectState
}

export interface SpokenLanguage {
  id: string
  name: string
  level: Level
}

export interface Cv {
  schema_version: 1
  language: 'de' | 'en'
  experience: Experience[]
  education: Education[]
  certificates: Certificate[]
  skills: Skill[]
  skill_categories: SkillCategory[]
  projects: Project[]
  languages: SpokenLanguage[]
}

const byLocale: Record<string, Cv> = {
  'de-DE': cvDe as Cv,
  'en-US': cvEn as Cv,
}

// The CV in the language of a locale. An unknown locale gets the German one, like the default locale.
export function cvFor(locale: string): Cv {
  return byLocale[locale] ?? byLocale['de-DE']!
}

// The links of a project in the order of linkTypes. An empty list without links.
export function projectLinks(project: Pick<Project, 'links'>): ProjectLink[] {
  return [...(project.links ?? [])].sort((a, b) => linkTypes.indexOf(a.type) - linkTypes.indexOf(b.type))
}

// "YYYY-MM" as month and year in the language of the locale. The date is read as UTC so the time zone
// of the build or the browser cannot move it to another month.
function monthYear(value: string, locale: string): string {
  const [year, month] = value.split('-').map(Number)
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year!, month! - 1, 1)),
  )
}

// The period of an entry. An open end (null) is the word for "present", which the page translates.
export function period(start: string, end: string | null, locale: string, present: string): string {
  return `${monthYear(start, locale)} – ${end === null ? present : monthYear(end, locale)}`
}

// A single month, for the date of a certificate.
export function month(value: string, locale: string): string {
  return monthYear(value, locale)
}

export interface SkillGroup {
  // null for the last group, which holds the skills of a category the CV does not list.
  category: SkillCategory | null
  skills: Skill[]
}

// The skills grouped by category in the order of the category (a category without an order goes
// last, in the order of the list). Skills of an unknown category form one more group at the end.
export function skillGroups(cv: Pick<Cv, 'skills' | 'skill_categories'>): SkillGroup[] {
  const ordered = cv.skill_categories
    .map((category, index) => ({ category, index }))
    .sort((a, b) => {
      const left = a.category.order ?? Number.POSITIVE_INFINITY
      const right = b.category.order ?? Number.POSITIVE_INFINITY
      return left === right ? a.index - b.index : left < right ? -1 : 1
    })
    .map((entry) => entry.category)
  const known = new Set(ordered.map((category) => category.id))
  const groups: SkillGroup[] = ordered
    .map((category) => ({ category, skills: cv.skills.filter((skill) => skill.category === category.id) }))
    .filter((group) => group.skills.length > 0)
  const rest = cv.skills.filter((skill) => !known.has(skill.category))
  if (rest.length > 0) groups.push({ category: null, skills: rest })
  return groups
}

// A certificate is valid through the month of valid_until. It is expired from the first day after.
export function isExpired(validUntil: string | null, now: Date): boolean {
  if (validUntil === null) return false
  const [year, month] = validUntil.split('-').map(Number)
  return now.getTime() >= Date.UTC(year!, month!, 1)
}

// The station to show as the current role: the open one (end is null) with the latest start. Without an
// open one, the station with the latest start. Without stations, null. On a tie the first in the list
// wins.
export function currentRole(cv: Pick<Cv, 'experience'>): Experience | null {
  const latest = (list: Experience[]): Experience | null =>
    list.reduce<Experience | null>(
      (best, entry) => (best === null || entry.start > best.start ? entry : best),
      null,
    )
  return latest(cv.experience.filter((entry) => entry.end === null)) ?? latest(cv.experience)
}

export function knownState(state?: string): state is ProjectState {
  return ['active', 'maintained', 'archived', 'in_development'].includes(state ?? '')
}

function validMonth(value: unknown): boolean {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function validCv(value: unknown, lang: string): value is Cv {
  const cv = value as Cv | null
  return (
    cv?.schema_version === 1 &&
    cv.language === lang &&
    Array.isArray(cv.experience) &&
    cv.experience.length > 0 &&
    [
      cv.experience,
      cv.education,
      cv.certificates,
      cv.skills,
      cv.skill_categories,
      cv.projects,
      cv.languages,
    ].every((list) => Array.isArray(list) && list.every((item) => item && typeof item.id === 'string')) &&
    [...cv.experience, ...cv.education].every(
      (entry) => validMonth(entry.start) && (entry.end === null || validMonth(entry.end)),
    ) &&
    cv.certificates.every(
      (entry) => validMonth(entry.issued) && (entry.valid_until === null || validMonth(entry.valid_until)),
    ) &&
    cv.projects.every(
      (project) =>
        project.links == null ||
        (Array.isArray(project.links) &&
          project.links.every(
            (link) =>
              link &&
              linkTypes.includes(link.type) &&
              typeof link.url === 'string' &&
              /^https?:\/\//i.test(link.url),
          )),
    )
  )
}
