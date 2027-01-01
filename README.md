<div align="center">

<h1>simon-ostendorf.de</h1>

**The personal site of Simon Ostendorf, and the one place for the imprint and the privacy policy of all his sites.**

[![license](https://img.shields.io/badge/license-Apache--2.0-00656e?style=flat-square&labelColor=24292f)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/ostendorf-cloud/simon-ostendorf.de/check.yaml?label=CI&style=flat-square&labelColor=24292f)](https://github.com/ostendorf-cloud/simon-ostendorf.de/actions/workflows/check.yaml)
[![scorecard](https://img.shields.io/ossf-scorecard/github.com/ostendorf-cloud/simon-ostendorf.de?label=scorecard&style=flat-square&labelColor=24292f&color=00656e)](https://scorecard.dev/viewer/?uri=github.com/ostendorf-cloud/simon-ostendorf.de)

**[🌐 simon-ostendorf.de](https://simon-ostendorf.de)** · **[🛠️ Contributing](CONTRIBUTING.md)**

</div>

---

## ✨ What it is

A site in German and English with four pages: a home page with links to ostendorf.dev and ostendorf.tech, the CV, the imprint and the privacy policy. The pages are static files. An optional small service adds the current CV and its PDF. The other sites of the owner link their footers here, so the legal text exists once.

- The German text of the legal pages is binding. The English text is a translation.
- The privacy policy has one section for each other site. A new site is one file and one line (see [CONTRIBUTING](CONTRIBUTING.md)).
- The build renders both CV languages from the pinned [CV release](https://github.com/ostendorf-cloud/cv). With the optional API, the browser checks this site for current data and a downloadable PDF. Without JavaScript or the service, the built pages still show the full web CV.
- The addresses `/`, `/cv`, `/imprint` and `/privacy` never change. They lead to the page in the language of the visitor, from the stored choice or the language of the browser, and offer both languages without a script.
- The site sets no cookie and uses no tracking. It stores the color mode and the language in the local storage of the browser after you choose them. The language switch writes `ui-locale`. If you chose a language on an earlier version, the start pages use your browser language until you choose again.
- The name and address of the operator are not in this repository. The deployment sets them when the container starts.

## 🚀 Quick start

The image is `ghcr.io/ostendorf-cloud/simon-ostendorf-site`. It starts only when the five required operator values are set:

```sh
docker run --rm -p 3000:3000 --read-only \
  -e STATIC_SERVER_VAR_OPERATOR_NAME="Max Mustermann" \
  -e STATIC_SERVER_VAR_OPERATOR_STREET="Musterstrasse 1" \
  -e STATIC_SERVER_VAR_OPERATOR_POSTAL_CODE=12345 \
  -e STATIC_SERVER_VAR_OPERATOR_CITY=Musterstadt \
  -e STATIC_SERVER_VAR_OPERATOR_EMAIL=kontakt@example.test \
  ghcr.io/ostendorf-cloud/simon-ostendorf-site
```

The optional values are `OPERATOR_COUNTRY`, `OPERATOR_PHONE`, `OPERATOR_REPRESENTATIVE`, `OPERATOR_REGISTER`, `OPERATOR_VAT_ID`, `OPERATOR_CONTENT_RESPONSIBLE` and `OPERATOR_DATA_PROTECTION`. An empty value removes its line from the pages. A value is plain ASCII text of at most 200 characters, so write `ae` for an umlaut. The same values are the `operator` block of the Helm chart in [charts/simon-ostendorf.de](charts/simon-ostendorf.de/README.md).

The following image settings control the privacy policy. All four are off by default. Any non-empty value turns a setting on, even `false`. Leave it empty or unset to turn it off. In the chart, use booleans.

| Image variable | Chart value | When to enable it |
| --- | --- | --- |
| `STATIC_SERVER_VAR_PRIVACY_SELF_HOSTING` | `privacySelfHosting` | You use your own hardware in Germany. |
| `STATIC_SERVER_VAR_PRIVACY_HETZNER_HOSTING` | `privacyHetznerHosting` | You use a rented server in the European Union. |
| `STATIC_SERVER_VAR_PRIVACY_CLOUDFLARE` | `privacyCloudflare` | Cloudflare proxies requests and connects to your server over TLS. Leave off for DNS alone. |
| `STATIC_SERVER_VAR_PRIVACY_HETZNER_MAIL` | `privacyHetznerMail` | You run your mail server on a server rented from Hetzner. |

Choose only one hosting setting. Without either one, the privacy policy omits the hosting and server log sections.

The CV page hides the level of each skill by default. The levels of languages always show. Any non-empty value of `STATIC_SERVER_VAR_SHOW_SKILL_LEVELS` shows the levels of the skills, also `false`, so leave it unset or empty to hide them. In the chart the value is `showSkillLevels: true`.

## 📇 CV service

Enable `api.enabled` in the chart and set `api.cvdUrl` and `api.cvdTokenSecretName`. The chart sets `STATIC_SERVER_VAR_CV_API` for the site. Outside Helm, leave this variable empty unless the service is reachable. Any non-empty value enables the browser requests. The site image defaults to off.

The service refreshes both languages together and keeps the last successful response if a refresh fails. It retries after one second, then with growing pauses of up to a minute. The JSON at `/v1/cv?lang=de` omits contact details and references. The download at `/v1/cv.pdf?lang=en` includes the contact block. Both accept `de` and `en`. The chart applies `showSkillLevels` to the page, JSON and PDF together.

### Host of the API

| `api.host` of the chart | Address of the CV | What the chart creates |
| --- | --- | --- |
| `api.example.com` | `https://api.example.com/v1/cv` | An Ingress or HTTPRoute of its own. Only the page may read the API from a browser on another origin. |
| empty, the default | `https://example.com/api/v1/cv` | A path `/api` in the route of the page. No CORS header. |

Outside Helm, set `STATIC_SERVER_VAR_CV_API_URL` of the site to the address of the API, for example `https://api.example.com`. The page then calls that address and its `connect-src` names it. Set `SIMON_OSTENDORF_API_PAGE_ORIGIN` of the service to the origin of the page. Leave both empty when the host of the page routes `/api` to the service.

### Service settings

The image `ghcr.io/ostendorf-cloud/simon-ostendorf-api` runs `serve`. Prefix these variables with `SIMON_OSTENDORF_API_`.

| Variable | Value |
| --- | --- |
| `CVD_URL` | Required HTTPS origin. Local development uses HTTP on loopback. |
| `CVD_TOKEN_FILE` | Required path to the mounted reader credential. Restart after rotation. A plain `CVD_TOKEN` stops startup. |
| `PAGE_ORIGIN` | Origin of the page when the API has a host of its own, for example `https://example.com`. Only this origin gets CORS headers, and the prefix `/api` answers 404. Empty means the API shares the host of the page. |
| `CVD_REFRESH_INTERVAL` | Default `10m`, between `1m` and `24h`. |
| `SHOW_SKILL_LEVELS` | Empty hides skill levels. Any other value shows them. |
| `LISTEN_ADDR` | Default `:8080`. Health checks use `/healthz` and `/readyz` even while cvd is offline. |
| `METRICS_ADDR` | Optional separate listener for `/metrics`. |
| `LOG_LEVEL` | Default `info`. |

## 🔒 Security

Report a vulnerability as described in [SECURITY.md](SECURITY.md).

## 📄 License

The code is under the [Apache License 2.0](LICENSE). The content of the site (texts, legal texts, logo and personal data) is all rights reserved, and [NOTICE](NOTICE) lists its files and the third-party components.
