// SPDX-License-Identifier: Apache-2.0
import { cvFor, validCv, type Cv } from '../../shared/cv'

export function useCv() {
  const { locale } = useI18n()
  const settings = useSiteSettings()
  const base = useRuntimeConfig().app.baseURL
  const live = shallowRef<Cv>()
  const cv = computed(() => live.value ?? cvFor(locale.value))
  const pdf = ref('')
  onMounted(() => {
    if (!settings.cvApi) return
    watch(
      locale,
      (code, _, cleanup) => {
        live.value = undefined
        pdf.value = ''
        const lang = cvFor(code).language
        const url = (settings.cvApiUrl.replace(/\/+$/, '') || base + 'api') + '/v1/cv'
        const file = url + '.pdf?lang=' + lang
        const controller = new AbortController()
        const { signal } = controller
        cleanup(() => controller.abort())
        void fetch(url + '?lang=' + lang, { signal, redirect: 'error' })
          .then(async (response) => {
            if (!response.ok) return
            const data: unknown = await response.json()
            if (!signal.aborted && validCv(data, lang)) live.value = data
          })
          .catch(() => undefined)
        void fetch(file, { signal, method: 'HEAD', redirect: 'error' })
          .then((response) => {
            if (
              !signal.aborted &&
              response.status === 200 &&
              response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() === 'application/pdf'
            )
              pdf.value = file
          })
          .catch(() => undefined)
      },
      { immediate: true, flush: 'sync' },
    )
  })
  return { cv, pdf }
}
