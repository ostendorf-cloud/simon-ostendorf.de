{{- /* SPDX-License-Identifier: Apache-2.0 */ -}}
{{/* The base name of the resources. The chart name has a dot, which a Service name does not allow. */}}
{{- define "site.name" -}}
{{- default "simon-ostendorf" .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/* The name of every resource. */}}
{{- define "site.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := include "site.name" . }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "site.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "site.selectorLabels" -}}
app.kubernetes.io/name: {{ include "site.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "site.labels" -}}
helm.sh/chart: {{ include "site.chart" . }}
{{ include "site.selectorLabels" . }}
app.kubernetes.io/component: site
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/* The image reference. A digest wins over a tag. The tag defaults to appVersion. */}}
{{- define "site.image" -}}
{{- if .Values.imageDigest -}}
{{- printf "%s@%s" .Values.imageRepository .Values.imageDigest -}}
{{- else -}}
{{- printf "%s:%s" .Values.imageRepository (default .Chart.AppVersion .Values.imageTag) -}}
{{- end -}}
{{- end }}

{{/* The public address: the value, or built from host and TLS secret, or empty. */}}
{{- define "site.publicUrl" -}}
{{- if .Values.publicUrl -}}
{{- trimSuffix "/" .Values.publicUrl -}}
{{- else if .Values.ingressHost -}}
{{- printf "%s://%s" (ternary "https" "http" (ne (default "" .Values.ingressTlsSecret) "")) .Values.ingressHost -}}
{{- end -}}
{{- end }}

{{/* The origin of the page: the public address without its path. */}}
{{- define "site.pageOrigin" -}}
{{- regexFind "^https?://[^/]+" (include "site.publicUrl" .) | lower -}}
{{- end }}

{{/* The address of the API on a host of its own, or empty while it shares the host of the page. The
scheme is the one of the page, because a browser blocks a call from HTTPS to HTTP. */}}
{{- define "site.apiUrl" -}}
{{- if and .Values.api.enabled .Values.api.host -}}
{{- $page := include "site.pageOrigin" . | required "api.host needs the address of the page: set publicUrl or ingressHost" -}}
{{- $url := printf "%s://%s" (splitList "://" $page | first) .Values.api.host -}}
{{- if or (eq $url $page) (eq .Values.api.host .Values.ingressHost) -}}
{{- fail "api.host must differ from the host of the page. Leave it empty to keep the API on that host" -}}
{{- end -}}
{{- $url -}}
{{- end -}}
{{- end }}

{{/* The security context of the pod. With hardeningEnabled it is fixed and a value cannot weaken it
(the schema rejects one). Without it the chart sets none and the podSecurityContext applies. */}}
{{- define "site.podSecurityContext" -}}
{{- if .Values.hardeningEnabled -}}
runAsNonRoot: true
runAsUser: 65532
runAsGroup: 65532
fsGroup: 65532
seccompProfile:
  type: RuntimeDefault
{{- else -}}
{{- with .Values.podSecurityContext }}{{ toYaml . }}{{ end -}}
{{- end -}}
{{- end }}

{{/* The security context of the container, by the same rule. */}}
{{- define "site.securityContext" -}}
{{- if .Values.hardeningEnabled -}}
privileged: false
allowPrivilegeEscalation: false
readOnlyRootFilesystem: true
runAsNonRoot: true
runAsUser: 65532
runAsGroup: 65532
capabilities:
  drop: ["ALL"]
seccompProfile:
  type: RuntimeDefault
{{- else -}}
{{- with .Values.securityContext }}{{ toYaml . }}{{ end -}}
{{- end -}}
{{- end }}

{{/* The variables the chart sets itself. extraEnv may not name one of them. */}}
{{- define "site.ownedEnv" -}}
STATIC_SERVER_LISTEN_ADDR STATIC_SERVER_PUBLIC_URL STATIC_SERVER_VAR_IMPRINT_URL STATIC_SERVER_VAR_PRIVACY_URL STATIC_SERVER_VAR_PRIVACY_SELF_HOSTING STATIC_SERVER_VAR_PRIVACY_HETZNER_HOSTING STATIC_SERVER_VAR_PRIVACY_CLOUDFLARE STATIC_SERVER_VAR_PRIVACY_HETZNER_MAIL STATIC_SERVER_VAR_REPOSITORY_URL STATIC_SERVER_VAR_CV_API STATIC_SERVER_VAR_CV_API_URL STATIC_SERVER_VAR_SHOW_SKILL_LEVELS STATIC_SERVER_METRICS_LISTEN_ADDR STATIC_SERVER_TLS_CERT_FILE STATIC_SERVER_TLS_KEY_FILE STATIC_SERVER_BEHIND_TLS_PROXY STATIC_SERVER_LOG_LEVEL STATIC_SERVER_DIR STATIC_SERVER_MANIFEST STATIC_SERVER_MODE
{{- end }}

{{/* Fails when extraEnv names a variable that the chart owns, any other setting of the server
(STATIC_SERVER_ without VAR_) or GODEBUG. The operator values are values of the chart. */}}
{{- define "site.checkExtraEnv" -}}
{{- $owned := splitList " " (include "site.ownedEnv" .root) }}
{{- range .list }}
{{- if or (has .name $owned) (hasPrefix "STATIC_SERVER_VAR_OPERATOR_" .name) (and (hasPrefix "STATIC_SERVER_" .name) (not (hasPrefix "STATIC_SERVER_VAR_" .name))) (eq .name "GODEBUG") }}
{{- fail (printf "extraEnv: %s is set by the chart or changes the server. Use the values of the chart instead" .name) }}
{{- end }}
{{- end }}
{{- end }}

{{/* The operator of the site: the person of the imprint and the controller of the privacy policy.
The five first values are required. The others are optional: an empty value removes its line from
the pages. The values are made into the variables STATIC_SERVER_VAR_OPERATOR_*. */}}
{{- define "site.operatorEnv" -}}
{{- $operator := .Values.operator }}
{{- range $field := list "name" "street" "postalCode" "city" "email" }}
{{- if not (index $operator $field) }}
{{- fail (printf "operator.%s is required: the imprint names the operator, and the server does not start without it" $field) }}
{{- end }}
{{- end }}
{{- range $field := list "name" "street" "postalCode" "city" "email" "country" "phone" "representative" "register" "vatId" "contentResponsible" "dataProtection" }}
- name: STATIC_SERVER_VAR_OPERATOR_{{ $field | snakecase | upper }}
  value: {{ index $operator $field | toString | quote }}
{{- end }}
{{- end }}

{{/* The environment of the server container, as the items of an env list. */}}
{{- define "site.containerEnv" -}}
- name: STATIC_SERVER_LISTEN_ADDR
  value: ":3000"
{{- with include "site.publicUrl" . }}
- name: STATIC_SERVER_PUBLIC_URL
  value: {{ . | quote }}
{{- end }}
{{- /* The variables are always set, also to an empty value: an empty value removes the link that the image has by default. */}}
- name: STATIC_SERVER_VAR_IMPRINT_URL
  value: {{ .Values.imprintUrl | quote }}
- name: STATIC_SERVER_VAR_PRIVACY_URL
  value: {{ .Values.privacyUrl | quote }}
- name: STATIC_SERVER_VAR_PRIVACY_SELF_HOSTING
  value: "{{ if .Values.privacySelfHosting }}true{{ end }}"
- name: STATIC_SERVER_VAR_PRIVACY_HETZNER_HOSTING
  value: "{{ if .Values.privacyHetznerHosting }}true{{ end }}"
- name: STATIC_SERVER_VAR_PRIVACY_CLOUDFLARE
  value: "{{ if .Values.privacyCloudflare }}true{{ end }}"
- name: STATIC_SERVER_VAR_PRIVACY_HETZNER_MAIL
  value: "{{ if .Values.privacyHetznerMail }}true{{ end }}"
- name: STATIC_SERVER_VAR_REPOSITORY_URL
  value: {{ .Values.repositoryUrl | quote }}
- name: STATIC_SERVER_VAR_CV_API
  value: "{{ if .Values.api.enabled }}true{{ end }}"
- name: STATIC_SERVER_VAR_CV_API_URL
  value: {{ include "site.apiUrl" . | quote }}
- name: STATIC_SERVER_VAR_SHOW_SKILL_LEVELS
  value: "{{ if .Values.showSkillLevels }}true{{ end }}"
{{ include "site.operatorEnv" . }}
{{- if .Values.metricsEnabled }}
- name: STATIC_SERVER_METRICS_LISTEN_ADDR
  value: "0.0.0.0:9091"
{{- end }}
{{- if .Values.tlsSecretName }}
- name: STATIC_SERVER_TLS_CERT_FILE
  value: /tls/tls.crt
- name: STATIC_SERVER_TLS_KEY_FILE
  value: /tls/tls.key
{{- end }}
- name: STATIC_SERVER_BEHIND_TLS_PROXY
  value: {{ .Values.behindTlsProxy | quote }}
- name: STATIC_SERVER_LOG_LEVEL
  value: {{ .Values.logLevel | quote }}
{{- with .Values.extraEnv }}
{{- include "site.checkExtraEnv" (dict "root" $ "list" .) }}
{{ toYaml . }}
{{- end }}
{{- end }}

{{/* The image of the test pod: repository, tag and digest. */}}
{{- define "site.testImage" -}}
{{- if .digest -}}
{{- printf "%s:%s@%s" .repository .tag .digest -}}
{{- else -}}
{{- printf "%s:%s" .repository .tag -}}
{{- end -}}
{{- end }}

{{- define "site.apiFullname" -}}
{{- printf "%s-api" (include "site.fullname" . | trunc 51 | trimSuffix "-") }}
{{- end }}

{{- define "site.apiSelectorLabels" -}}
app.kubernetes.io/name: {{ printf "%s-api" (include "site.name" . | trunc 59 | trimSuffix "-") }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/component: api
{{- end }}

{{- define "site.apiLabels" -}}
helm.sh/chart: {{ include "site.chart" . }}
{{ include "site.apiSelectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- define "site.apiEnv" -}}
- name: SIMON_OSTENDORF_API_LISTEN_ADDR
  value: ":8080"
- name: SIMON_OSTENDORF_API_LOG_LEVEL
  value: {{ .Values.api.logLevel | quote }}
- name: SIMON_OSTENDORF_API_CVD_URL
  value: {{ required "api.cvdUrl is required when the API is enabled" .Values.api.cvdUrl | quote }}
- name: SIMON_OSTENDORF_API_CVD_TOKEN_FILE
  value: /run/secrets/cvd/token
- name: SIMON_OSTENDORF_API_CVD_REFRESH_INTERVAL
  value: {{ .Values.api.cvdRefreshInterval | quote }}
- name: SIMON_OSTENDORF_API_SHOW_SKILL_LEVELS
  value: "{{ if .Values.showSkillLevels }}true{{ end }}"
{{- if include "site.apiUrl" . }}
- name: SIMON_OSTENDORF_API_PAGE_ORIGIN
  value: {{ include "site.pageOrigin" . | quote }}
{{- end }}
{{- if .Values.api.metricsEnabled }}
- name: SIMON_OSTENDORF_API_METRICS_ADDR
  value: ":9092"
{{- end }}
{{- range .Values.api.extraEnv }}
{{- if or (hasPrefix "SIMON_OSTENDORF_API_" .name) (hasPrefix "STATIC_SERVER_" .name) (eq .name "GODEBUG") }}
{{- fail "api.extraEnv cannot override service settings" }}
{{- end }}
{{- end }}
{{- with .Values.api.extraEnv }}
{{ toYaml . }}
{{- end }}
{{- end }}
