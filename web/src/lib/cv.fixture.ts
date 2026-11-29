import { vi } from 'vitest'

import type { CvDocument } from './cv'

/** Shared by the tests of the cv page and of its client side read. */

/** cvDocument is a document with every section filled. The CKA certificate
 *  has expired, the Terraform one has not and the AWS one never does. The
 *  category "gone" of the skill "Lost" is not listed, and "Unused" has no
 *  skill. */
export function cvDocument(language = 'en'): CvDocument {
  return {
    schema_version: 1,
    language,
    experience: [
      {
        id: 'now',
        employer: 'Example Corp',
        title: 'Platform Engineer',
        start: '2026-03',
        end: null,
        summary: 'Builds platforms.',
        location: 'Remote',
        employment_type: 'Full-time',
      },
      {
        id: 'before',
        employer: 'Old Corp',
        title: 'Working Student',
        start: '2023-07',
        end: '2026-02',
        summary: null,
        location: null,
        employment_type: null,
      },
    ],
    education: [
      {
        id: 'uni',
        institution: 'Example University',
        degree: 'B.Sc. Computer Science',
        start: '2020-10',
        end: '2024-03',
        summary: null,
        grade: '1.7',
      },
    ],
    certificates: [
      { id: 'cka', name: 'CKA', issuer: 'CNCF', issued: '2019-03', valid_until: '2020-03' },
      {
        id: 'tf',
        name: 'Terraform Associate',
        issuer: 'HashiCorp',
        issued: '2024-05',
        valid_until: '2999-12',
      },
      {
        id: 'aws',
        name: 'Solutions Architect',
        issuer: 'AWS',
        issued: '2021-01',
        valid_until: null,
      },
    ],
    skill_categories: [
      { id: 'programming', name: 'Programming', order: 1 },
      { id: 'platforms', name: 'Platforms', order: null },
      { id: 'unused', name: 'Unused', order: null },
    ],
    skills: [
      { id: 'bash', name: 'Bash', level: 'working', category: 'programming' },
      { id: 'go', name: 'Go', level: 'proficient', category: 'programming' },
      { id: 'rust', name: 'Rust', level: 'familiar', category: 'programming' },
      { id: 'k8s', name: 'Kubernetes', level: 'expert', category: 'platforms' },
      { id: 'odd', name: 'Odd level', level: 'wizard', category: 'platforms' },
      { id: 'lost', name: 'Lost', level: 'working', category: 'gone' },
    ],
    projects: [
      {
        id: 'cv',
        github_repo: 'ostendorf-cloud/cv',
        description: 'The cv service.',
        languages: [
          { name: 'Go', bytes: 750 },
          { name: 'Shell', bytes: 249 },
          { name: 'Empty', bytes: 0 },
        ],
      },
      { id: 'bare', github_repo: '', description: '' },
    ],
    languages: [
      { id: 'de', name: 'German', level: 'expert' },
      { id: 'en', name: 'English', level: 'proficient' },
    ],
  }
}

/** emptyDocument is a valid document with no entry in any section. */
export function emptyDocument(language = 'en'): CvDocument {
  return {
    schema_version: 1,
    language,
    experience: [],
    education: [],
    certificates: [],
    skills: [],
    skill_categories: [],
    projects: [],
    languages: [],
  }
}

/** stubFetch replaces the global fetch with a fake that answers every call
 *  with respond, and returns the fake so a test can read its calls. */
export function stubFetch(respond: () => Response | Promise<Response>) {
  const fake = vi.fn<typeof fetch>(() => Promise.resolve(respond()))
  vi.stubGlobal('fetch', fake)
  return fake
}

/** stubNetworkFailure makes every fetch reject, as a browser does offline. */
export function stubNetworkFailure() {
  const fake = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')))
  vi.stubGlobal('fetch', fake)
  return fake
}

/** requestedUrl is the URL of call n of a fake fetch, resolved against the
 *  page origin the way the browser does. */
export function requestedUrl(fake: ReturnType<typeof stubFetch>, n = 0): URL {
  const input = fake.mock.calls[n][0]
  const text = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  return new URL(text, window.location.origin)
}

export function jsonResponse(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })
}

/** unavailableResponse is the API's 503 while cvd has no copy. */
export function unavailableResponse(): Response {
  return jsonResponse(
    { error: { code: 'unavailable', message: 'the CV is not available', request_id: 'r1' } },
    503,
  )
}

/** notConfiguredResponse is the API's 503 on a site with no CVD_URL. */
export function notConfiguredResponse(): Response {
  return jsonResponse(
    { error: { code: 'not_configured', message: 'the CV is not available', request_id: 'r1' } },
    503,
  )
}
