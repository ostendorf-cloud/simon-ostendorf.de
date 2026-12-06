#!/usr/bin/env bash
#
# Starts the container image given as $1, of the kind $2 ("frontend" or
# "api"), and asserts it serves its part of the site the way the Helm chart
# runs it: health, readiness and metrics on the admin listener, and on the
# public one the prerendered pages, the security headers and the 404 page
# per language for the frontend, or the JSON 404 for the API, which has no
# endpoint yet. Run by the docker-build job in .github/workflows/checks.yaml
# right after it builds and loads the image, so this never needs a registry.
#
# The container starts with ALLOW_PLAIN_HTTP and the required variables with
# made up values: the five OPERATOR_ ones for the frontend and CONTACT_TO for
# the API, without which they refuse to start. Neither image holds a secret.
set -euo pipefail

if [[ $# -ne 2 || ($2 != "frontend" && $2 != "api") ]]; then
  echo "usage: $0 <image-ref> frontend|api" >&2
  exit 1
fi

image="$1"
kind="$2"
container="simon-ostendorf-de-smoke-${kind}-$$"
base_url="http://127.0.0.1:8080"
admin_url="http://127.0.0.1:8081"
ready_timeout=30
fail=0

cleanup() {
  local status=$?
  if [[ $status -ne 0 ]]; then
    echo "---- ${container} logs ----" >&2
    docker logs "$container" 2>&1 || true
    echo "---- end ${container} logs ----" >&2
  fi
  docker rm --force "$container" >/dev/null 2>&1 || true
  exit "$status"
}
trap cleanup EXIT

# The frontend names the operator on the imprint and the privacy page and
# refuses to start without the five required facts. They are made up here and
# name nobody. The API reads no operator fact, but it refuses to start without
# CONTACT_TO, so it gets an invented recipient on the reserved domain
# example.test.
operator_env=()
case "$kind" in
  frontend)
    operator_env=(
      --env "OPERATOR_NAME=Fixture Operator GmbH"
      --env "OPERATOR_STREET=Fixture Street 1"
      --env "OPERATOR_POSTAL_CODE=12345"
      --env "OPERATOR_CITY=Fixtureville"
      --env "OPERATOR_EMAIL=operator@fixture.test"
    )
    ;;
  api)
    operator_env=(--env "CONTACT_TO=inbox@example.test")
    ;;
esac

# ALLOW_PLAIN_HTTP matches docker-compose.yaml's own local run: this
# script talks to the container directly over plain HTTP, with nothing
# terminating TLS in front of it, unlike the chart's own default.
docker run \
  --detach \
  --name "$container" \
  --publish "127.0.0.1:8080:8080" \
  --publish "127.0.0.1:8081:8081" \
  --env "ALLOW_PLAIN_HTTP=true" \
  ${operator_env[@]+"${operator_env[@]}"} \
  "$image" >/dev/null

# wait_for_health polls /healthz on the admin listener for up to
# ready_timeout seconds, failing immediately once the container itself
# has exited rather than waiting out the full timeout for a process that
# is already gone.
wait_for_health() {
  local elapsed=0 state exit_code
  while ((elapsed < ready_timeout)); do
    state="$(docker inspect --format '{{.State.Running}}' "$container" 2>/dev/null || echo false)"
    if [[ $state != "true" ]]; then
      exit_code="$(docker inspect --format '{{.State.ExitCode}}' "$container" 2>/dev/null || echo unknown)"
      echo "${container} exited early with code ${exit_code}" >&2
      return 1
    fi
    if curl --fail --silent --show-error --max-time 2 "${admin_url}/healthz" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
    elapsed=$((elapsed + 1))
  done
  echo "timed out after ${ready_timeout}s waiting for /healthz" >&2
  return 1
}

if ! wait_for_health; then
  exit 1
fi

# The assert_* helpers each record a failure and keep going, checking
# everything rather than stopping at the first failure. All default to
# base_url, the public listener; a last argument points at the admin
# listener instead.
assert_status() {
  local path="$1" want="$2" url="${3:-$base_url}" got
  got="$(curl --silent --output /dev/null --write-out '%{http_code}' "${url}${path}")" || got=""
  if [[ $got != "$want" ]]; then
    echo "GET ${url}${path}: want status ${want}, got \"${got}\"" >&2
    fail=1
  fi
}

assert_contains() {
  local path="$1" needle="$2" url="${3:-$base_url}" body
  body="$(curl --silent "${url}${path}")" || body=""
  if [[ $body != *"$needle"* ]]; then
    echo "GET ${url}${path}: missing \"${needle}\"" >&2
    fail=1
  fi
}

# assert_header checks one response header of a GET. It matches the header
# name case-insensitively and the value as a substring, so a policy that
# grows a directive does not break it.
assert_header() {
  local path="$1" name="$2" want="$3" headers line
  headers="$(curl --silent --dump-header - --output /dev/null "${base_url}${path}" | tr -d '\r')" || headers=""
  line="$(grep -i -m1 "^${name}:" <<<"$headers")" || line=""
  if [[ -z $line ]]; then
    echo "GET ${base_url}${path}: header ${name} is missing" >&2
    fail=1
  elif [[ $line != *"$want"* ]]; then
    echo "GET ${base_url}${path}: header ${name} lacks \"${want}\", got \"${line}\"" >&2
    fail=1
  fi
}

# assert_security_headers checks the headers govue's DefaultSecurity sets on
# every public answer, a page and an error alike. Strict-Transport-Security
# is left out on purpose: ALLOW_PLAIN_HTTP removes it.
assert_security_headers() {
  local path="$1"
  assert_header "$path" "Content-Security-Policy" "default-src"
  assert_header "$path" "X-Content-Type-Options" "nosniff"
  assert_header "$path" "X-Frame-Options" "DENY"
  assert_header "$path" "Referrer-Policy" "strict-origin-when-cross-origin"
  assert_header "$path" "Permissions-Policy" "="
  assert_header "$path" "Cross-Origin-Opener-Policy" "same-origin"
  assert_header "$path" "Cross-Origin-Resource-Policy" "same-origin"
}

assert_status "/healthz" "200" "$admin_url"
assert_status "/readyz" "200" "$admin_url"
assert_status "/metrics" "200" "$admin_url"

# The public listener answers none of the admin routes.
assert_status "/metrics" "404"
assert_status "/healthz" "404"

case "$kind" in
  frontend)
    # A visitor with no locale yet lands on one by redirect, never on a page
    # served directly at /. The match is anchored at both ends on the
    # expected host, so a redirect to the wrong place fails too. Do not
    # loosen it.
    assert_status "/" "302"
    location="$(curl --silent --output /dev/null --write-out '%{redirect_url}' "${base_url}/")" || location=""
    if [[ $location != "${base_url}/de/" && $location != "${base_url}/en/" ]]; then
      echo "GET ${base_url}/: want redirect to a locale path, got Location \"${location}\"" >&2
      fail=1
    fi

    # Both locales are real prerendered pages, not one with the other
    # silently missing. data-testid="ways" is structural markup of the home
    # page (web/src/views/HomeView.vue), not copy: it exists only in the
    # prerendered page, never in the empty shell web/index.html ships. The
    # lang attribute proves each page was rendered for its own locale.
    for lang in de en; do
      assert_status "/${lang}/" "200"
      assert_contains "/${lang}/" "<html lang=\"${lang}\""
      assert_contains "/${lang}/" 'data-testid="ways"'
      # Every page but the home page is served without a trailing slash.
      for page in cv contact imprint privacy; do
        assert_status "/${lang}/${page}" "200"
        assert_contains "/${lang}/${page}" "<html lang=\"${lang}\""
      done
    done

    assert_status "/robots.txt" "200"
    assert_status "/sitemap.xml" "200"

    # The frontend serves no API: the Ingress routes /api to the API image,
    # and only a development stack forwards it (FRONTEND_DEV_API_PROXY).
    assert_status "/api/anything" "404"

    # There is no top level index.html: every prerendered document lives
    # under its own locale's path.
    assert_status "/index.html" "404"

    # The 404 page of each language, in that language. A path outside any
    # language gets the default language's page.
    for lang in de en; do
      assert_status "/${lang}/nope" "404"
      assert_contains "/${lang}/nope" "<html lang=\"${lang}\""
    done
    assert_status "/nope" "404"
    assert_contains "/nope" '<html lang="en"'

    # The security headers sit outside the router: a page, a 404 page and
    # the redirect at / all carry them, the content security policy
    # included.
    assert_security_headers "/en/"
    assert_security_headers "/de/"
    assert_security_headers "/en/nope"
    assert_security_headers "/de/nope"
    assert_security_headers "/nope"
    ;;
  api)
    # Every public path without an endpoint answers govue's JSON 404, and
    # the API serves no page.
    for path in /api/anything /api/v1/cv /de/ /sitemap.xml; do
      assert_status "$path" "404"
      assert_header "$path" "Content-Type" "application/json"
    done
    # The container runs without CVD_URL, so the two CV routes answer 503
    # not_configured. Reading cvd itself is covered by the Go tests.
    assert_status "/api/cv?lang=en" "503"
    assert_header "/api/cv?lang=en" "Content-Type" "application/json"
    assert_status "/api/cv.pdf?lang=en" "503"
    assert_header "/api/cv.pdf?lang=en" "Content-Type" "application/json"
    assert_security_headers "/api/anything"
    ;;
esac

if [[ $fail -ne 0 ]]; then
  echo "smoke test failed" >&2
  exit 1
fi

echo "smoke test passed"
