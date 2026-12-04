{{/*
Expand the name of the chart.
*/}}
{{- define "simon-ostendorf-de.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
Create a default fully qualified app name.
We truncate at 63 chars because some Kubernetes name fields are limited to
this (by the DNS naming spec).
*/}}
{{- define "simon-ostendorf-de.fullname" -}}
{{- if .Values.fullnameOverride -}}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- $name := default .Chart.Name .Values.nameOverride -}}
{{- if contains $name .Release.Name -}}
{{- .Release.Name | trunc 63 | trimSuffix "-" -}}
{{- else -}}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" -}}
{{- end -}}
{{- end -}}
{{- end -}}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "simon-ostendorf-de.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
The site is two workloads deployed together, one release and one version tag:
the frontend (the pages) and the API (the data under /api). Each has its own
fullname, selector labels, common labels and ServiceAccount name. Every
selector uses a different app.kubernetes.io/name: sharing one would make each
Service and each NetworkPolicy select the pods of both instead of just their
own.
*/}}

{{/*
Release labels of an object that belongs to no single part, the Ingress and
the HTTPRoute, which route to the frontend and the API alike: the release and
the site, no part's name and no component.
*/}}
{{- define "simon-ostendorf-de.release.labels" -}}
helm.sh/chart: {{ include "simon-ostendorf-de.chart" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/part-of: {{ include "simon-ostendorf-de.name" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{/*
API fullname: the release's own fullname with "-api" appended.
*/}}
{{- define "simon-ostendorf-de.api.fullname" -}}
{{- printf "%s-api" (include "simon-ostendorf-de.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
API selector labels. Deliberately excludes app.kubernetes.io/version: a selector
must stay stable across an image upgrade, matchLabels is immutable once a
Deployment exists.
*/}}
{{- define "simon-ostendorf-de.api.selectorLabels" -}}
app.kubernetes.io/name: {{ include "simon-ostendorf-de.name" . }}-api
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/*
API common labels.
*/}}
{{- define "simon-ostendorf-de.api.labels" -}}
helm.sh/chart: {{ include "simon-ostendorf-de.chart" . }}
{{ include "simon-ostendorf-de.api.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/component: api
app.kubernetes.io/part-of: {{ include "simon-ostendorf-de.name" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{/*
API ServiceAccount name.
*/}}
{{- define "simon-ostendorf-de.api.serviceAccountName" -}}
{{- if .Values.api.serviceAccount.create -}}
{{- default (include "simon-ostendorf-de.api.fullname" .) .Values.api.serviceAccount.name -}}
{{- else -}}
{{- default "default" .Values.api.serviceAccount.name -}}
{{- end -}}
{{- end -}}

{{/*
The secret files of the API, as a list of dicts "env", "key" and "path": the _FILE variable, the
key of existingSecret and the file name below the mount. Only a setting whose key name is set,
and only while existingSecret.name is set. Empty list otherwise. The previous challenge key
without the current one fails the render: the API refuses it too.
*/}}
{{- define "simon-ostendorf-de.api.secretFiles" -}}
{{- $files := list -}}
{{- $secret := .Values.existingSecret | default dict -}}
{{- if $secret.name -}}
{{- $keys := $secret.keys | default dict -}}
{{- if and $keys.challengeKeyPrevious (not $keys.challengeKey) -}}
{{- fail "existingSecret.keys.challengeKeyPrevious needs existingSecret.keys.challengeKey: the previous key only verifies, the current one issues" -}}
{{- end -}}
{{- range $s := list
  (dict "env" "CHALLENGE_KEY_FILE" "key" $keys.challengeKey "path" "challenge-key")
  (dict "env" "CHALLENGE_KEY_PREVIOUS_FILE" "key" $keys.challengeKeyPrevious "path" "challenge-key-previous")
  (dict "env" "SMTP_USERNAME_FILE" "key" $keys.smtpUsername "path" "smtp-username")
  (dict "env" "SMTP_PASSWORD_FILE" "key" $keys.smtpPassword "path" "smtp-password") -}}
{{- if $s.key -}}
{{- $files = append $files $s -}}
{{- end -}}
{{- end -}}
{{- end -}}
{{- toYaml $files -}}
{{- end -}}

{{/*
Frontend fullname: the release's own fullname with "-frontend" appended.
*/}}
{{- define "simon-ostendorf-de.frontend.fullname" -}}
{{- printf "%s-frontend" (include "simon-ostendorf-de.fullname" .) | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{/*
Frontend selector labels; see the API's for why they exclude the version.
*/}}
{{- define "simon-ostendorf-de.frontend.selectorLabels" -}}
app.kubernetes.io/name: {{ include "simon-ostendorf-de.name" . }}-frontend
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end -}}

{{/*
Frontend common labels.
*/}}
{{- define "simon-ostendorf-de.frontend.labels" -}}
helm.sh/chart: {{ include "simon-ostendorf-de.chart" . }}
{{ include "simon-ostendorf-de.frontend.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/component: frontend
app.kubernetes.io/part-of: {{ include "simon-ostendorf-de.name" . }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end -}}

{{/*
Frontend ServiceAccount name.
*/}}
{{- define "simon-ostendorf-de.frontend.serviceAccountName" -}}
{{- if .Values.frontend.serviceAccount.create -}}
{{- default (include "simon-ostendorf-de.frontend.fullname" .) .Values.frontend.serviceAccount.name -}}
{{- else -}}
{{- default "default" .Values.frontend.serviceAccount.name -}}
{{- end -}}
{{- end -}}

{{/*
The trusted proxy list as both workloads and the route guard read it: the value
of config.trustedProxies trimmed, or empty when it holds no entry. A value of
only commas and whitespace holds no entry, since the application trims every
entry and drops an empty one. One helper keeps the guard and TRUSTED_PROXIES in
agreement: a value the guard refuses is never rendered.
*/}}
{{- define "simon-ostendorf-de.trustedProxies" -}}
{{- $v := .Values.config.trustedProxies | default "" | trim -}}
{{- if $v | replace "," "" | trim -}}
{{- $v -}}
{{- end -}}
{{- end -}}

{{/*
The port a base URL names, for the egress rule of a target: the port after the
host, or 80 for http and 443 for any other scheme. The URL comes validated from
the values schema. The result is a number as text, turn it into one with "int".
*/}}
{{- define "simon-ostendorf-de.networkPolicy.urlPort" -}}
{{- $url := urlParse . -}}
{{- if regexMatch ":[0-9]+$" $url.host -}}
{{- regexFind "[0-9]+$" $url.host -}}
{{- else if eq $url.scheme "http" -}}
80
{{- else -}}
443
{{- end -}}
{{- end -}}

{{/*
The egress rule of one target, a dict "to", "port" and "url": the base URL the
port comes from, unless "port" is set. Used by both workloads.
*/}}
{{- define "simon-ostendorf-de.networkPolicy.targetRule" -}}
{{- $port := .port | default (include "simon-ostendorf-de.networkPolicy.urlPort" .url | int) -}}
{{- include "ostendorf-netpol.egressRule" (dict "to" .to "port" $port) -}}
{{- end -}}

{{/*
The ingress rules of one workload, as a list. Called with a dict "context", the
root context, "port", the http port, and "adminPort". The http port is always
admitted, from the sources of networkPolicy.ingressController.from, any source
while it is empty. The admin port is always admitted, from the scraper in
networkPolicy.scraper.from. The library's scraperRule fails the render while that list is empty.
*/}}
{{- define "simon-ostendorf-de.networkPolicy.ingress" -}}
{{- $np := .context.Values.networkPolicy -}}
{{- $rules := list (include "ostendorf-netpol.ingressRule" (dict "from" (($np.ingressController | default dict).from) "port" .port) | fromYaml) -}}
{{- $rules = append $rules (include "ostendorf-netpol.scraperRule" (dict "from" (($np.scraper | default dict).from) "port" .adminPort) | fromYaml) -}}
{{- toYaml $rules -}}
{{- end -}}
