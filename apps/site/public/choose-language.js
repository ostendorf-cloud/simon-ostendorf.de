// SPDX-License-Identifier: LicenseRef-Proprietary

// The root addresses (/, /cv, /imprint and /privacy) have no content. This script sends the visitor to a
// language: the choice stored by the language switch first, then the language of the browser, then
// German. Without a script the page shows a link for each language. Keep the codes in step with
// shared/settings.ts and the key with app/components/LanguageMenu.vue.
;(function () {
  try {
    var languages = ['de-DE', 'en-US']
    var target = ''
    try {
      target = window.localStorage.getItem('simon-ostendorf-locale') || ''
    } catch (error) {
      // Storage can be blocked. The browser language decides.
    }
    if (languages.indexOf(target) === -1) {
      target = languages[0]
      var preferred =
        navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]
      for (var i = 0; i < preferred.length; i++) {
        var tag = String(preferred[i]).toLowerCase()
        var match = languages.filter(function (code) {
          return code.toLowerCase() === tag || code.slice(0, 2).toLowerCase() === tag.slice(0, 2)
        })[0]
        if (match) {
          target = match
          break
        }
      }
    }
    // The site may live below a path: the script sits at the root of the site. The rest of the
    // path is the page: '', 'cv', 'imprint' or 'privacy'.
    var base = new URL(document.currentScript.src).pathname.replace(/choose-language\.js$/, '')
    var rest = window.location.pathname.slice(base.length).replace(/\/+$/, '')
    var page = rest === 'cv' || rest === 'imprint' || rest === 'privacy' ? '/' + rest : ''
    window.location.replace(base + target + page + window.location.search + window.location.hash)
  } catch (error) {
    // The links on the page still work.
  }
})()
