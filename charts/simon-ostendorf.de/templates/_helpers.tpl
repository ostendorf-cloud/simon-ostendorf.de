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
API fullname: the release's own fullname with "-api" appended. This is the
workload the chart's top level values (replicaCount, image, service,
resources, probes) configure.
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
{{- if .Values.serviceAccount.create -}}
{{- default (include "simon-ostendorf-de.api.fullname" .) .Values.serviceAccount.name -}}
{{- else -}}
{{- default "default" .Values.serviceAccount.name -}}
{{- end -}}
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
One NetworkPolicy peer from a dict with the optional keys namespaceSelector,
podSelector (each a map of labels, rendered as matchLabels) and cidr. An empty
dict renders "{}", which callers must not use: they test for a non empty
selector first. namespaceSelector and podSelector in one peer mean "pods with
these labels in namespaces with these labels" (both must match). A cidr
renders an ipBlock peer instead.
*/}}
{{- define "simon-ostendorf-de.networkPolicy.peer" -}}
{{- $peer := dict -}}
{{- with .cidr -}}
{{- $_ := set $peer "ipBlock" (dict "cidr" .) -}}
{{- end -}}
{{- with .namespaceSelector -}}
{{- $_ := set $peer "namespaceSelector" (dict "matchLabels" .) -}}
{{- end -}}
{{- with .podSelector -}}
{{- $_ := set $peer "podSelector" (dict "matchLabels" .) -}}
{{- end -}}
{{- toYaml $peer -}}
{{- end -}}

{{/*
The ingress controller peer of an http port rule. Called with the part's
networkPolicy values and the part's name for the error message. There is no
default: no chart can know which namespace and labels the ingress controller or
Gateway of a cluster runs with, and a guess would silently drop every visitor.
The namespaceSelector is required; the podSelector narrows it further and may
stay empty, which admits every pod of that namespace.
*/}}
{{- define "simon-ostendorf-de.networkPolicy.ingressControllerPeer" -}}
{{- $np := index . 0 -}}
{{- $part := index . 1 -}}
{{- $ic := $np.ingressController | default dict -}}
{{- if not $ic.namespaceSelector -}}
{{- fail (printf "%snetworkPolicy.ingressController.namespaceSelector is required when %snetworkPolicy.enabled is true: it names the namespace of the ingress controller or Gateway that may reach the http port. There is no default, since none could fit every cluster." $part $part) -}}
{{- end -}}
{{- include "simon-ostendorf-de.networkPolicy.peer" (dict "namespaceSelector" $ic.namespaceSelector "podSelector" $ic.podSelector) -}}
{{- end -}}

{{/*
The DNS egress rule: UDP and TCP 53, scoped to the destination in
networkPolicy.dns (default kube-dns in kube-system, see values.yaml). Null both
selectors for a port only rule. Called with the part's networkPolicy values.
*/}}
{{- define "simon-ostendorf-de.networkPolicy.dnsRule" -}}
- ports:
    - protocol: UDP
      port: 53
    - protocol: TCP
      port: 53
  {{- $dns := .dns | default dict }}
  {{- if or $dns.namespaceSelector $dns.podSelector }}
  to:
    - {{- include "simon-ostendorf-de.networkPolicy.peer" (dict "namespaceSelector" $dns.namespaceSelector "podSelector" $dns.podSelector) | nindent 6 }}
  {{- end }}
{{- end -}}
