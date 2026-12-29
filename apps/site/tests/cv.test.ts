// SPDX-License-Identifier: Apache-2.0

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  currentRole,
  cvFor,
  validCv,
  knownState,
  isExpired,
  linkTypes,
  month,
  period,
  projectLinks,
  skillGroups,
  type Experience,
  type ProjectLink,
  type Skill,
  type SkillCategory,
} from '../shared/cv'

const skill = (id: string, category: string): Skill => ({ id, name: id, level: 'working', category })
const category = (id: string, order: number | null): SkillCategory => ({ id, name: id, order })

const station = (id: string, start: string, end: string | null): Experience => ({
  id,
  employer: id,
  title: id,
  start,
  end,
  summary: null,
  location: null,
  employment_type: null,
})

describe('currentRole', () => {
  it('prefers the open station over a later closed one', () => {
    const open = station('open', '2020-01', null)
    expect(currentRole({ experience: [station('closed', '2024-01', '2024-06'), open] })).toBe(open)
  })

  it('takes the latest start of several open stations', () => {
    const later = station('later', '2023-05', null)
    expect(currentRole({ experience: [station('earlier', '2021-01', null), later] })).toBe(later)
  })

  it('takes the latest closed station when none is open', () => {
    const latest = station('latest', '2022-01', '2023-01')
    expect(currentRole({ experience: [station('old', '2018-01', '2019-01'), latest] })).toBe(latest)
  })

  it('is null without stations', () => {
    expect(currentRole({ experience: [] })).toBeNull()
  })

  it('takes the first station on a tie', () => {
    const first = station('first', '2022-01', null)
    expect(currentRole({ experience: [first, station('second', '2022-01', null)] })).toBe(first)
  })
})

describe('period', () => {
  it('writes month and year in the language of the locale', () => {
    expect(period('2024-03', '2026-02', 'en-US', 'present')).toBe('March 2024 – February 2026')
    expect(period('2024-03', '2026-02', 'de-DE', 'heute')).toBe('März 2024 – Februar 2026')
  })

  it('names the present word for an open end', () => {
    expect(period('2026-03', null, 'en-US', 'present')).toBe('March 2026 – present')
    expect(period('2026-03', null, 'de-DE', 'heute')).toBe('März 2026 – heute')
  })

  it('does not move a month at the edge of a year, whatever the time zone', () => {
    expect(month('2025-01', 'en-US')).toBe('January 2025')
    expect(month('2025-12', 'en-US')).toBe('December 2025')
  })
})

describe('skillGroups', () => {
  it('orders the groups by order, a missing order last, and keeps the list order among equals', () => {
    const groups = skillGroups({
      skill_categories: [category('a', null), category('b', 2), category('c', 1), category('d', null)],
      skills: [skill('1', 'a'), skill('2', 'b'), skill('3', 'c'), skill('4', 'd')],
    })
    expect(groups.map((group) => group.category?.id)).toEqual(['c', 'b', 'a', 'd'])
  })

  it('puts the skills of an unknown category in one last group', () => {
    const groups = skillGroups({
      skill_categories: [category('a', 1)],
      skills: [skill('1', 'x'), skill('2', 'a'), skill('3', 'y')],
    })
    expect(groups.map((group) => group.category?.id ?? null)).toEqual(['a', null])
    expect(groups[1]?.skills.map((entry) => entry.id)).toEqual(['1', '3'])
  })

  it('leaves out a category without skills', () => {
    const groups = skillGroups({
      skill_categories: [category('a', 1), category('b', 2)],
      skills: [skill('1', 'b')],
    })
    expect(groups.map((group) => group.category?.id)).toEqual(['b'])
  })
})

describe('isExpired', () => {
  const now = new Date('2026-06-15T12:00:00Z')

  it('is false without an end', () => {
    expect(isExpired(null, now)).toBe(false)
  })

  it('is false through the month of valid_until and true from the next month', () => {
    expect(isExpired('2026-06', now)).toBe(false)
    expect(isExpired('2026-06', new Date('2026-06-30T23:59:59Z'))).toBe(false)
    expect(isExpired('2026-06', new Date('2026-07-01T00:00:00Z'))).toBe(true)
    expect(isExpired('2026-05', now)).toBe(true)
    expect(isExpired('2026-12', now)).toBe(false)
  })
})

describe('cvFor', () => {
  it('gives the document of the language of the locale', () => {
    expect(cvFor('de-DE').language).toBe('de')
    expect(cvFor('en-US').language).toBe('en')
  })
})

describe('projectLinks', () => {
  const link = (type: ProjectLink['type']): ProjectLink => ({ type, url: `https://example.test/${type}` })

  it('sorts into repository, documentation, landing page, without changing its input', () => {
    const links = [link('website'), link('repository'), link('docs')]
    expect(projectLinks({ links }).map((entry) => entry.type)).toEqual(['repository', 'docs', 'website'])
    expect(links.map((entry) => entry.type)).toEqual(['website', 'repository', 'docs'])
  })

  it('leaves out what is missing', () => {
    expect(projectLinks({ links: [link('website'), link('repository')] }).map((entry) => entry.type)).toEqual(
      ['repository', 'website'],
    )
    expect(projectLinks({})).toEqual([])
  })
})

describe('the data files', () => {
  const dir = join(__dirname, '..', 'data', 'cv')

  it.each(['de', 'en'])('cv.%s.json has schema 1, no contact data and no @', (language) => {
    const text = readFileSync(join(dir, `cv.${language}.json`), 'utf-8')
    const data = JSON.parse(text)
    expect(data.schema_version).toBe(1)
    expect(data.language).toBe(language)
    expect(data).not.toHaveProperty('contact')
    expect(data).not.toHaveProperty('references')
    expect(text).not.toContain('@')
  })

  it.each(['de-DE', 'en-US'])('names every project and links only known types in %s', (locale) => {
    const { projects } = cvFor(locale)
    expect(projects.length).toBeGreaterThan(0)
    for (const project of projects) {
      expect(project.name, project.id).toBeTruthy()
      expect(project.name, project.id).not.toMatch(/^ostendorf-cloud\//)
      for (const link of project.links ?? []) expect(linkTypes, project.id).toContain(link.type)
    }
  })

  it.each(['de-DE', 'en-US'])('has a label for every link type in %s', (locale) => {
    const messages = JSON.parse(
      readFileSync(join(__dirname, '..', 'i18n', 'locales', `${locale}.json`), 'utf-8'),
    )
    for (const { state } of cvFor(locale).projects) if (state) expect(messages.cv.state[state]).toBeTruthy()
    for (const type of linkTypes) expect(messages.cv.link[type], type).toBeTruthy()
  })
})

it('accepts a CV without skill levels and refuses incomplete or mismatched answers', () => {
  const cv = { ...cvFor('de-DE'), skills: [{ id: 'one', name: 'One', category: 'other' }] }
  expect(validCv(cv, 'de')).toBe(true)
  expect(validCv(cv, 'en')).toBe(false)
  for (const change of [
    { schema_version: 2 },
    { projects: null },
    { experience: [] },
    { experience: [{ id: 'one', start: 'invalid', end: null }] },
    { projects: [{ id: 'one', links: [null] }] },
  ])
    expect(validCv({ ...cv, ...change }, 'de')).toBe(false)
  expect(knownState('future')).toBe(false)
})
