<!-- SPDX-License-Identifier: LicenseRef-Proprietary -->
<script setup lang="ts">
import { cvFor, isExpired, month, period, skillGroups } from '../../shared/cv'

// The CV. The data is the website data of the project cv, copied into apps/site/data/cv and bundled
// at build time (shared/cv.ts). Nothing is requested when the page is built or viewed. The links of a
// project are plain links.
const { t, locale } = useI18n()
usePageHead('/cv', { title: 'cv.meta.title', description: 'cv.meta.description' })

const cv = computed(() => cvFor(locale.value))
const groups = computed(() => skillGroups(cv.value))
const present = computed(() => t('cv.present'))
const now = new Date()

const metaClass = 'text-sm text-muted-foreground'
const linkClass = 'text-primary underline-offset-4 hover:underline'
</script>

<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-12 px-4 py-12 sm:px-6">
    <h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">{{ t('cv.heading') }}</h1>

    <section v-if="cv.experience.length > 0" id="experience" class="flex flex-col gap-4">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.experience') }}</h2>
      <ul class="flex flex-col gap-4">
        <li v-for="entry in cv.experience" :key="entry.id">
          <UiCard>
            <UiCardHeader>
              <h3 data-slot="card-title" class="leading-snug font-semibold">{{ entry.title }}</h3>
              <UiCardDescription>{{ entry.employer }}</UiCardDescription>
              <p :class="metaClass">
                {{ period(entry.start, entry.end, locale, present) }}
                <template v-if="entry.location"> · {{ entry.location }}</template>
                <template v-if="entry.employment_type"> · {{ entry.employment_type }}</template>
              </p>
            </UiCardHeader>
            <UiCardContent v-if="entry.summary">
              <p>{{ entry.summary }}</p>
            </UiCardContent>
          </UiCard>
        </li>
      </ul>
    </section>

    <section v-if="cv.education.length > 0" id="education" class="flex flex-col gap-4">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.education') }}</h2>
      <ul class="flex flex-col gap-4">
        <li v-for="entry in cv.education" :key="entry.id">
          <UiCard>
            <UiCardHeader>
              <h3 data-slot="card-title" class="leading-snug font-semibold">{{ entry.degree }}</h3>
              <UiCardDescription>{{ entry.institution }}</UiCardDescription>
              <p :class="metaClass">
                {{ period(entry.start, entry.end, locale, present) }}
                <template v-if="entry.grade"> · {{ t('cv.grade', { grade: entry.grade }) }}</template>
              </p>
            </UiCardHeader>
            <UiCardContent v-if="entry.summary">
              <p>{{ entry.summary }}</p>
            </UiCardContent>
          </UiCard>
        </li>
      </ul>
    </section>

    <section v-if="cv.certificates.length > 0" id="certificates" class="flex flex-col gap-4">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.certificates') }}</h2>
      <ul class="flex flex-col gap-4">
        <li v-for="entry in cv.certificates" :key="entry.id">
          <UiCard>
            <UiCardHeader>
              <h3 data-slot="card-title" class="leading-snug font-semibold">{{ entry.name }}</h3>
              <UiCardDescription>{{ entry.issuer }}</UiCardDescription>
              <p :class="metaClass">
                {{ t('cv.issued', { date: month(entry.issued, locale) }) }}
                <template v-if="entry.valid_until">
                  · {{ t('cv.validUntil', { date: month(entry.valid_until, locale) }) }}
                </template>
              </p>
              <p v-if="isExpired(entry.valid_until, now)">
                <UiBadge variant="outline">{{ t('cv.expired') }}</UiBadge>
              </p>
            </UiCardHeader>
          </UiCard>
        </li>
      </ul>
    </section>

    <section v-if="groups.length > 0" id="skills" class="flex flex-col gap-6">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.skills') }}</h2>
      <div v-for="group in groups" :key="group.category?.id ?? 'other'" class="flex flex-col gap-3">
        <h3 class="text-lg font-semibold">{{ group.category?.name ?? t('cv.sections.skillsOther') }}</h3>
        <ul class="flex flex-wrap gap-2">
          <li v-for="skill in group.skills" :key="skill.id">
            <UiBadge variant="outline" class="h-auto gap-1.5 py-1 text-sm whitespace-normal">
              <span>{{ skill.name }}</span>
              <span class="text-muted-foreground">· {{ t(`cv.level.${skill.level}`) }}</span>
            </UiBadge>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="cv.projects.length > 0" id="projects" class="flex flex-col gap-4">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.projects') }}</h2>
      <ul class="grid gap-4 sm:grid-cols-2">
        <li v-for="project in cv.projects" :key="project.id">
          <UiCard class="h-full">
            <UiCardHeader>
              <h3 data-slot="card-title" class="leading-snug font-semibold break-words">
                {{ project.name ?? project.github_repo }}
              </h3>
              <p v-if="project.state" :class="metaClass">{{ t(`cv.state.${project.state}`) }}</p>
            </UiCardHeader>
            <UiCardContent class="flex flex-col gap-3">
              <p>{{ project.summary ?? project.description }}</p>
              <ul
                v-if="project.links && project.links.length > 0"
                class="flex flex-wrap gap-x-4 gap-y-1 text-sm"
              >
                <li v-for="link in project.links" :key="link.url">
                  <a :class="linkClass" :href="link.url" rel="noopener">{{ t(`cv.link.${link.type}`) }}</a>
                </li>
              </ul>
            </UiCardContent>
          </UiCard>
        </li>
      </ul>
    </section>

    <section v-if="cv.languages.length > 0" id="languages" class="flex flex-col gap-4">
      <h2 class="text-2xl font-semibold">{{ t('cv.sections.languages') }}</h2>
      <ul class="flex flex-wrap gap-2">
        <li v-for="language in cv.languages" :key="language.id">
          <UiBadge variant="outline" class="h-auto gap-1.5 py-1 text-sm whitespace-normal">
            <span>{{ language.name }}</span>
            <span class="text-muted-foreground">· {{ t(`cv.level.${language.level}`) }}</span>
          </UiBadge>
        </li>
      </ul>
    </section>
  </div>
</template>
