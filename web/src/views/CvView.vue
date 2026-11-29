<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { GovueEmptyState, GovuePage, GovueSkeleton } from '@ostendorf-cloud/govue'

import {
  formatMonth,
  groupSkills,
  hasContent,
  isExpired,
  knownLevel,
  pdfUrl,
  projectLanguages,
  projectName,
  repositoryUrl,
  useCv,
  type CvCertificate,
} from '../lib/cv'

// The curriculum vitae, read in the browser from the site's own API, see
// lib/cv.ts. The prerendered page is the shell: the heading, the loading state
// and a note for a visitor without JavaScript. Any failure of the read shows
// the one neutral placeholder, never an error page. A section with no entry is
// left out. The PDF link needs a document, so it is hidden while the API has
// none.
const { t, locale } = useI18n()
const { state } = useCv()

const showPlaceholder = computed(
  () =>
    state.value.status === 'unavailable' ||
    (state.value.status === 'ready' && !hasContent(state.value.document)),
)

/** month writes a YYYY-MM month in the active language. */
function month(value: string): string {
  return formatMonth(value, locale.value)
}

/** period writes the time span of a position or a study. An end of null is
 *  open, an end equal to the start is one month. */
function period(start: string, end: string | null): string {
  if (end === start) {
    return month(start)
  }
  return t('cv.period', { start: month(start), end: end ? month(end) : t('cv.present') })
}

/** joined is the non-empty parts, in a line. */
function joined(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part !== null && part !== undefined && part.trim() !== '')
    .join(' · ')
}

/** certificateLine is what is known about a certificate besides its name. */
function certificateLine(certificate: CvCertificate): string {
  return joined(
    certificate.issuer,
    certificate.issued ? t('cv.issued', { date: month(certificate.issued) }) : null,
    certificate.valid_until ? t('cv.validUntil', { date: month(certificate.valid_until) }) : null,
  )
}

/** skillLevelWord is the level of a skill in words, or undefined for a level
 *  this site does not know. */
function skillLevelWord(value: string): string | undefined {
  const level = knownLevel(value)
  return level ? t(`cv.skillLevel.${level}`) : undefined
}

/** languageLevelWord is the level of a spoken language in words, or undefined
 *  for a level this site does not know. */
function languageLevelWord(value: string): string | undefined {
  const level = knownLevel(value)
  return level ? t(`cv.languageLevel.${level}`) : undefined
}
</script>

<template>
  <GovuePage :title="t('cv.heading')">
    <GovueEmptyState
      v-if="showPlaceholder"
      :title="t('cv.unavailable.title')"
      :description="t('cv.unavailable.text')"
    />

    <template v-else-if="state.status === 'ready'">
      <p>
        <a
          :href="pdfUrl(locale)"
          class="inline-flex min-h-11 items-center font-medium text-accent-text hover:underline"
          >{{ t('cv.pdf.link', { language: t(`cv.pdf.language.${locale}`) }) }}</a
        >
      </p>

      <section
        v-if="state.document.experience.length > 0"
        aria-labelledby="cv-experience"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-experience" class="text-xl font-semibold text-text">
          {{ t('cv.sections.experience') }}
        </h2>
        <ul class="flex flex-col gap-5">
          <li
            v-for="entry in state.document.experience"
            :key="entry.id"
            class="flex flex-col gap-1"
          >
            <h3 class="text-base font-semibold text-text">{{ entry.title }}</h3>
            <p class="text-text">
              {{ joined(entry.employer, entry.location, entry.employment_type) }}
            </p>
            <p class="text-sm text-text-muted">{{ period(entry.start, entry.end) }}</p>
            <p v-if="entry.summary" class="text-text-muted">{{ entry.summary }}</p>
          </li>
        </ul>
      </section>

      <section
        v-if="state.document.education.length > 0"
        aria-labelledby="cv-education"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-education" class="text-xl font-semibold text-text">
          {{ t('cv.sections.education') }}
        </h2>
        <ul class="flex flex-col gap-5">
          <li v-for="entry in state.document.education" :key="entry.id" class="flex flex-col gap-1">
            <h3 class="text-base font-semibold text-text">{{ entry.degree }}</h3>
            <p class="text-text">
              {{
                joined(
                  entry.institution,
                  entry.grade ? t('cv.grade', { grade: entry.grade }) : null,
                )
              }}
            </p>
            <p class="text-sm text-text-muted">{{ period(entry.start, entry.end) }}</p>
            <p v-if="entry.summary" class="text-text-muted">{{ entry.summary }}</p>
          </li>
        </ul>
      </section>

      <section
        v-if="state.document.certificates.length > 0"
        aria-labelledby="cv-certificates"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-certificates" class="text-xl font-semibold text-text">
          {{ t('cv.sections.certificates') }}
        </h2>
        <ul class="flex flex-col gap-4">
          <li
            v-for="certificate in state.document.certificates"
            :key="certificate.id"
            class="flex flex-col gap-1"
          >
            <p class="font-semibold text-text">{{ certificate.name }}</p>
            <p class="text-sm text-text-muted">
              {{ certificateLine(certificate) }}
              <span v-if="isExpired(certificate.valid_until)"> ({{ t('cv.expired') }})</span>
            </p>
          </li>
        </ul>
      </section>

      <section
        v-if="state.document.skills.length > 0"
        aria-labelledby="cv-skills"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-skills" class="text-xl font-semibold text-text">
          {{ t('cv.sections.skills') }}
        </h2>
        <section
          v-for="group in groupSkills(state.document)"
          :key="group.id"
          :aria-labelledby="`cv-skills-${group.id}`"
          class="flex flex-col gap-2"
        >
          <h3 :id="`cv-skills-${group.id}`" class="text-base font-semibold text-text">
            {{ group.name ?? t('cv.skillsOther') }}
          </h3>
          <ul class="flex flex-col gap-1">
            <li v-for="skill in group.skills" :key="skill.id">
              <span class="font-medium text-text">{{ skill.name }}</span>
              <span v-if="skillLevelWord(skill.level)" class="text-text-muted">
                · {{ skillLevelWord(skill.level) }}</span
              >
            </li>
          </ul>
        </section>
      </section>

      <section
        v-if="state.document.projects.length > 0"
        aria-labelledby="cv-projects"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-projects" class="text-xl font-semibold text-text">
          {{ t('cv.sections.projects') }}
        </h2>
        <ul class="flex flex-col gap-4">
          <li
            v-for="project in state.document.projects"
            :key="project.id"
            class="flex flex-col gap-1"
          >
            <p class="font-semibold text-text">
              <a
                v-if="repositoryUrl(project)"
                :href="repositoryUrl(project)"
                rel="noopener"
                class="text-accent-text hover:underline"
                >{{ projectName(project) }}</a
              >
              <template v-else>{{ projectName(project) }}</template>
            </p>
            <p v-if="project.description.trim() !== ''" class="text-text-muted">
              {{ project.description }}
            </p>
            <p v-if="projectLanguages(project).length > 0" class="text-sm text-text-muted">
              {{ t('cv.projectLanguages', { languages: projectLanguages(project).join(', ') }) }}
            </p>
          </li>
        </ul>
      </section>

      <section
        v-if="state.document.languages.length > 0"
        aria-labelledby="cv-languages"
        class="flex flex-col gap-4"
      >
        <h2 id="cv-languages" class="text-xl font-semibold text-text">
          {{ t('cv.sections.languages') }}
        </h2>
        <ul class="flex flex-col gap-1">
          <li v-for="language in state.document.languages" :key="language.id">
            <span class="font-medium text-text">{{ language.name }}</span>
            <span v-if="languageLevelWord(language.level)" class="text-text-muted">
              · {{ languageLevelWord(language.level) }}</span
            >
          </li>
        </ul>
      </section>
    </template>

    <div v-else role="status" aria-busy="true" class="flex flex-col gap-4">
      <span class="sr-only">{{ t('cv.loading') }}</span>
      <GovueSkeleton :lines="4" />
      <!-- The prerendered page is this state. A visitor without JavaScript
           never gets the data, and the note says so. -->
      <noscript>
        <p class="text-text-muted">{{ t('cv.noscript') }}</p>
      </noscript>
    </div>
  </GovuePage>
</template>
