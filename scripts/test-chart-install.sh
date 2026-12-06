#!/usr/bin/env bash
#
# Usage: test-chart-install.sh
#
# Builds both images, starts a throwaway kind cluster, loads the images into it and installs the
# chart with "helm install --wait", once with the default values and once with
# charts/simon-ostendorf.de/ci/egress.yaml. Each install is a release of its own in a namespace
# of its own, with a throwaway Secret of random contents for the contact form. The script then checks that the release is deployed, that each part has a
# NetworkPolicy whose selector matches exactly one running pod, and that the policy limits egress
# with the DNS rule first. A cluster whose CNI does not enforce policy still accepts the object,
# so the script does not probe traffic. The cluster and the kubeconfig are removed on every exit,
# a failure included. Run by the chart-install job in .github/workflows/checks.yaml.
set -euo pipefail

chart="charts/simon-ostendorf.de"
cluster="simon-ostendorf-de-install-$$"
tag="kind"
install_timeout="180s"
count=0

workdir="$(mktemp -d "${TMPDIR:-/tmp}/chart-install.XXXXXX")"
# A kubeconfig of its own keeps the run away from the caller's contexts.
export KUBECONFIG="${workdir}/kubeconfig"

cleanup() {
  local status=$?
  if [[ $status -ne 0 && -s $KUBECONFIG ]]; then
    echo "---- cluster state ----" >&2
    kubectl get all,networkpolicy --all-namespaces >&2 || true
    kubectl describe pods --all-namespaces >&2 || true
    echo "---- end cluster state ----" >&2
  fi
  kind delete cluster --name "$cluster" >/dev/null 2>&1 || true
  rm -rf "$workdir"
  exit "$status"
}
trap cleanup EXIT

# The images are built here and loaded into the node, so the job needs no registry and tests
# the code of the commit, not a published tag.
for part in frontend api; do
  docker build --target "$part" --tag "simon-ostendorf-de-${part}:${tag}" .
done

kind create cluster --name "$cluster" --wait 120s
for part in frontend api; do
  kind load docker-image --name "$cluster" "simon-ostendorf-de-${part}:${tag}"
done

helm dependency build "$chart"

# check_policy <namespace> <release> <part>
check_policy() {
  local namespace="$1" release="$2" part="$3"
  local policy="${release}-simon-ostendorf-de-${part}"
  local selector selected got_types dns_port

  # The pod the policy selects has to exist and run, or the policy applies to nothing.
  selector="$(kubectl --namespace "$namespace" get networkpolicy "$policy" \
    --output "go-template={{range \$k, \$v := .spec.podSelector.matchLabels}}{{\$k}}={{\$v}},{{end}}")"
  selector="${selector%,}"
  if [[ -z $selector ]]; then
    echo "networkpolicy ${policy} has an empty pod selector" >&2
    return 1
  fi
  selected="$(kubectl --namespace "$namespace" get pods --selector "$selector" \
    --field-selector status.phase=Running --output name | wc -l | tr -d ' ')"
  if [[ $selected != "1" ]]; then
    echo "networkpolicy ${policy} selects ${selected} running pods with ${selector}, want 1" >&2
    return 1
  fi

  # The contract: egress is always limited, and the first egress rule is DNS on port 53.
  got_types="$(kubectl --namespace "$namespace" get networkpolicy "$policy" \
    --output 'go-template={{range .spec.policyTypes}}{{.}} {{end}}')"
  if [[ " ${got_types}" != *" Egress "* ]]; then
    echo "networkpolicy ${policy} has policy types \"${got_types}\", want Egress among them" >&2
    return 1
  fi
  dns_port="$(kubectl --namespace "$namespace" get networkpolicy "$policy" \
    --output 'go-template={{(index (index .spec.egress 0).ports 0).port}}')"
  if [[ $dns_port != "53" ]]; then
    echo "networkpolicy ${policy} opens port \"${dns_port}\" first, want the DNS port 53" >&2
    return 1
  fi
}

# install_release <values file or empty>
install_release() {
  local values="$1"
  local release namespace deployed
  count=$((count + 1))
  release="site-${count}"
  namespace="$release"

  local args=()
  if [[ -n $values ]]; then
    args+=(--values "$values")
  fi
  # The five operator values have no default and the chart fails the render without them. They
  # are made up. The postal code is set as a string: --set would turn 12345 into a number, which
  # the schema refuses.
  # The chart creates no Secret. ci/egress.yaml names one for the contact form, so every release
  # gets a throwaway one with random contents, made here and gone with the cluster.
  kubectl create namespace "$namespace"
  kubectl --namespace "$namespace" create secret generic simon-ostendorf-de-contact \
    --from-literal="challenge-key=$(openssl rand -hex 32)" \
    --from-literal="challenge-key-previous=$(openssl rand -hex 32)" \
    --from-literal="smtp-username=$(openssl rand -hex 8)" \
    --from-literal="smtp-password=$(openssl rand -hex 16)" >/dev/null
  echo "installing ${chart} as ${release} with values: ${values:-defaults}"
  helm install "$release" "$chart" \
    --namespace "$namespace" \
    --set "frontend.image.repository=simon-ostendorf-de-frontend" \
    --set "frontend.image.tag=${tag}" \
    --set "frontend.image.pullPolicy=Never" \
    --set "api.image.repository=simon-ostendorf-de-api" \
    --set "api.image.tag=${tag}" \
    --set "api.image.pullPolicy=Never" \
    --set "operator.name=Fixture Operator GmbH" \
    --set "operator.street=Fixture Street 1" \
    --set-string "operator.postalCode=12345" \
    --set "operator.city=Fixtureville" \
    --set "operator.email=operator@fixture.test" \
    --set "config.contactTo=inbox@example.test" \
    ${args[@]+"${args[@]}"} \
    --wait \
    --timeout "$install_timeout"

  deployed="$(helm list --namespace "$namespace" --deployed --filter "^${release}\$" --short)"
  if [[ $deployed != "$release" ]]; then
    echo "release ${release} is not in status deployed" >&2
    helm list --namespace "$namespace" --all >&2 || true
    return 1
  fi

  check_policy "$namespace" "$release" frontend
  check_policy "$namespace" "$release" api
}

install_release ""
install_release "${chart}/ci/egress.yaml"

echo "chart install test passed for ${count} release(s)"
