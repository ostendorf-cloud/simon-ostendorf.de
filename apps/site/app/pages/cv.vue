<!-- SPDX-License-Identifier: Apache-2.0 -->
<script setup lang="ts">
import { Download } from '@lucide/vue'
import { currentRole, knownState, isExpired, month, period, projectLinks, skillGroups } from '../../shared/cv'

// The CV. The page is built with the data of the pinned release (shared/cv.ts), so it is complete
// without JavaScript and without the CV service. With the service, useCv loads the current data and
// shows the PDF button once the PDF is there. The links of a project are plain links. Every entry is a
// row with the date in a column of its own, so the dates line up. The print style hides the header,
// the footer and the PDF button.

const { t, locale } = useI18n()
const settings = useSiteSettings()
// A list of none or one, for v-for: the file server removes the element while the setting is empty,
// and v-if would make hydration delete the next element.
const skillLevels = computed(() => (settings.showSkillLevels ? [settings.showSkillLevels] : []))
usePageHead('/cv', { title: 'cv.meta.title', description: 'cv.meta.description' })

const { cv, pdf } = useCv()
const groups = computed(() => skillGroups(cv.value))
const role = computed(() => currentRole(cv.value))
const present = computed(() => t('cv.present'))
const now = new Date()

const metaClass = 'text-sm text-muted-foreground'
const linkClass = 'text-primary underline-offset-4 hover:underline print:text-foreground'
const sectionClass = 'flex flex-col gap-8 print:break-inside-avoid'
const headingClass =
  'border-b pb-2 text-sm font-semibold tracking-wider text-muted-foreground uppercase print:break-after-avoid'
const rowClass = 'grid gap-x-8 gap-y-1 sm:grid-cols-[11rem_1fr] print:break-inside-avoid'
const dateClass = 'text-sm text-muted-foreground tabular-nums'
const bodyClass = 'flex flex-col gap-1 sm:border-l sm:pl-8'
</script>

<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-12 px-4 py-12 sm:px-6 print:max-w-none print:p-0">
    <header class="flex flex-col gap-4 border-b pb-8 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex flex-col gap-2">
        <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('app.name') }}</h1>
        <p v-if="role" class="text-lg text-muted-foreground">{{ role.title }} · {{ role.employer }}</p>
      </div>
      <ClientOnly>
        <UiButton v-if="pdf" as-child variant="outline" size="sm" class="self-start print:hidden">
          <a :href="pdf" :download="`cv.${cv.language}.pdf`" :aria-label="t('cv.download')">
            <Download aria-hidden="true" />
            {{ t('cv.pdf') }}</a
          >
        </UiButton>
      </ClientOnly>
    </header>

    <section v-if="cv.experience.length > 0" id="experience" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.experience') }}</h2>
      <ul class="flex flex-col gap-8">
        <li v-for="entry in cv.experience" :key="entry.id" :class="rowClass">
          <p :class="dateClass">{{ period(entry.start, entry.end, locale, present) }}</p>
          <div :class="bodyClass">
            <h3 class="font-semibold">{{ entry.title }}</h3>
            <p>{{ entry.employer }}</p>
            <p v-if="entry.location || entry.employment_type" :class="metaClass">
              {{ [entry.location, entry.employment_type].filter(Boolean).join(' · ') }}
            </p>
            <p v-if="entry.summary" class="mt-1 max-w-prose leading-relaxed text-pretty">
              {{ entry.summary }}
            </p>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="cv.education.length > 0" id="education" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.education') }}</h2>
      <ul class="flex flex-col gap-8">
        <li v-for="entry in cv.education" :key="entry.id" :class="rowClass">
          <p :class="dateClass">{{ period(entry.start, entry.end, locale, present) }}</p>
          <div :class="bodyClass">
            <h3 class="font-semibold">{{ entry.degree }}</h3>
            <p>{{ entry.institution }}</p>
            <p v-if="entry.grade" :class="metaClass">{{ t('cv.grade', { grade: entry.grade }) }}</p>
            <p v-if="entry.summary" class="mt-1 max-w-prose leading-relaxed text-pretty">
              {{ entry.summary }}
            </p>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="cv.certificates.length > 0" id="certificates" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.certificates') }}</h2>
      <ul class="flex flex-col gap-8">
        <li v-for="entry in cv.certificates" :key="entry.id" :class="rowClass">
          <p :class="dateClass">{{ month(entry.issued, locale) }}</p>
          <div :class="bodyClass">
            <h3 class="font-semibold">{{ entry.name }}</h3>
            <p>{{ entry.issuer }}</p>
            <p v-if="entry.valid_until" :class="metaClass">
              {{ t('cv.validUntil', { date: month(entry.valid_until, locale) }) }}
            </p>
            <p v-if="isExpired(entry.valid_until, now)">
              <UiBadge variant="outline">{{ t('cv.expired') }}</UiBadge>
            </p>
          </div>
        </li>
      </ul>
    </section>

    <section v-if="groups.length > 0" id="skills" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.skills') }}</h2>
      <div class="flex flex-col gap-6">
        <div v-for="group in groups" :key="group.category?.id ?? 'other'" :class="rowClass">
          <h3 class="text-sm font-semibold">{{ group.category?.name ?? t('cv.sections.skillsOther') }}</h3>
          <ul class="flex flex-wrap gap-1.5 sm:border-l sm:pl-8">
            <li v-for="skill in group.skills" :key="skill.id">
              <UiBadge variant="outline" class="h-auto gap-1 py-0.5 text-xs whitespace-normal">
                <span class="hyphens-auto [hyphenate-limit-chars:20]">{{ skill.name }}</span>
                <span
                  v-for="shown in skill.level ? skillLevels : []"
                  :key="shown"
                  :data-ss-any="shown"
                  class="text-muted-foreground"
                  >· {{ t(`cv.level.${skill.level}`) }}</span
                >
              </UiBadge>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section v-if="cv.projects.length > 0" id="projects" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.projects') }}</h2>
      <ul class="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <li
          v-for="project in cv.projects"
          :key="project.id"
          class="flex flex-col gap-2 border-t pt-4 print:break-inside-avoid"
        >
          <h3 class="font-semibold break-words">{{ project.name }}</h3>
          <p v-if="knownState(project.state)" :class="metaClass">{{ t(`cv.state.${project.state}`) }}</p>
          <p class="leading-relaxed text-pretty">{{ project.summary ?? project.description }}</p>
          <ul v-if="projectLinks(project).length > 0" class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <li v-for="link in projectLinks(project)" :key="link.url">
              <a :class="linkClass" :href="link.url" rel="noopener">{{ t(`cv.link.${link.type}`) }}</a>
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <section v-if="cv.languages.length > 0" id="languages" :class="sectionClass">
      <h2 :class="headingClass">{{ t('cv.sections.languages') }}</h2>
      <ul class="flex flex-col gap-2">
        <li v-for="language in cv.languages" :key="language.id" :class="rowClass">
          <p class="font-semibold">{{ language.name }}</p>
          <p class="text-muted-foreground sm:border-l sm:pl-8">
            {{ t(`cv.languageLevel.${language.level}`) }}
          </p>
        </li>
      </ul>
    </section>
  </div>
</template>
