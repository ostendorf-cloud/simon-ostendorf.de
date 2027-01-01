# SPDX-License-Identifier: Apache-2.0
"""Starts the built image of the site the way it ships and checks what the file server writes.

Four runs in an isolated project on a free port:

1. Test operator values for every field. The imprint and the privacy policy hold them, no
   placeholder is left, the headers of the file server are there, and Chromium loads the site
   without a policy violation. The CV shows skill levels and comes from the API on an origin of
   its own. The privacy policy shows rented hosting, server logs, Cloudflare and mail.
2. The same values with optional ones empty. Their lines are gone from the pages, and the CV page
   shows the skills without a level. The API is below /api on the origin of the site. The optional
   privacy blocks are absent.
3. The site disables the CV API and makes no service request.
4. A required value missing. The server refuses to start.

It stops everything afterwards and runs next to `task up`.

Usage:
    python scripts/image_run.py "<compose command>"
"""

from __future__ import annotations

import json
import os
import re
import shlex
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field

TIMEOUT_SECONDS = 120.0
INTERVAL_SECONDS = 2.0
REFUSAL_SECONDS = 60

Fetch = Callable[[str], tuple[int, dict[str, str], str]]

# The test values of the operator. They are made up. The image gets them as OPERATOR_* variables
# through compose.yaml.
OPERATOR: dict[str, str] = {
    "OPERATOR_NAME": "Testperson Beispiel",
    "OPERATOR_STREET": "Teststrasse 42",
    "OPERATOR_POSTAL_CODE": "10115",
    "OPERATOR_CITY": "Testburg",
    "OPERATOR_EMAIL": "kontakt@example.test",
    "OPERATOR_COUNTRY": "Germany",
    "OPERATOR_PHONE": "+49 30 1234567",
    "OPERATOR_REPRESENTATIVE": "Vertretung Beispiel",
    "OPERATOR_REGISTER": "Testregister HRA 123",
    "OPERATOR_VAT_ID": "DE123456789",
    "OPERATOR_CONTENT_RESPONSIBLE": "Inhalt Beispiel",
    "OPERATOR_DATA_PROTECTION": "datenschutz@example.test",
}
# The optional values that the second run empties, with the text of the line that must go.
EMPTIED: dict[str, tuple[str, str]] = {
    "OPERATOR_PHONE": ("Telefon:", "Phone:"),
    "OPERATOR_REPRESENTATIVE": ("Vertreten durch:", "Represented by:"),
    "OPERATOR_REGISTER": ("Registereintrag", "Register entry"),
    "OPERATOR_VAT_ID": ("Umsatzsteuer-ID", "VAT ID"),
    "OPERATOR_CONTENT_RESPONSIBLE": ("Inhaltlich verantwortlich:", "Content responsible:"),
    "OPERATOR_DATA_PROTECTION": ("Kontakt für Datenschutzfragen:", "Data protection contact:"),
}
# The line of these values is in the privacy policy only. The others are in the imprint.
PRIVACY_ONLY = ("OPERATOR_DATA_PROTECTION",)
SETTINGS = {
    "IMPRINT_URL": "https://legal.example.test/imprint",
    "PRIVACY_URL": "https://legal.example.test/privacy",
    "REPOSITORY_URL": "https://git.example.test/org/site",
}
# The setting of the CV page per run: on with every value, empty (the default) with optional values
# empty.
SHOW_SKILL_LEVELS = "true"
PRIVACY = {
    "PRIVACY_SELF_HOSTING": "",
    "PRIVACY_HETZNER_HOSTING": "true",
    "PRIVACY_CLOUDFLARE": "true",
    "PRIVACY_HETZNER_MAIL": "true",
}
HEADERS = (
    ("Content-Security-Policy", "script-src 'self'"),
    ("Content-Security-Policy", "frame-ancestors 'none'"),
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "same-origin"),
    ("Cross-Origin-Opener-Policy", "same-origin"),
)
# What an answer of the site has to show: (path, status, a part of the body).
PAGES = (
    ("/healthz", 200, '"ok"'),
    ("/", 200, "ui-locale"),
    ("/cv", 200, "ui-locale"),
    ("/imprint", 200, "ui-locale"),
    ("/privacy", 200, "ui-locale"),
    ("/de-DE", 200, "Simon Ostendorf"),
    ("/en-US", 200, "Simon Ostendorf"),
    ("/robots.txt", 200, "Sitemap:"),
    ("/sitemap.xml", 200, "<urlset"),
    ("/no-such-page", 404, ""),
)


def compose_command(compose: str, project: str) -> list[str]:
    """Returns the Compose command with the project and the profile of the check."""
    return [*shlex.split(compose), "--project-name", project, "--profile", "app"]


def free_port() -> int:
    """Asks the system for a port nothing listens on."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def wait_until(
    check: Callable[[], bool],
    timeout: float,
    interval: float,
    clock: Callable[[], float] = time.monotonic,
    sleep: Callable[[float], None] = time.sleep,
) -> bool:
    """Calls check until it returns True or the timeout passed."""
    deadline = clock() + timeout
    while True:
        if check():
            return True
        if clock() >= deadline:
            return False
        sleep(interval)


def environment(
    values: Mapping[str, str], emptied: tuple[str, ...] = (), port: int = 0
) -> dict[str, str]:
    """The variables of one run: the operator values, the settings and the port.

    The second run also turns off the optional privacy blocks and skill levels.
    """
    env = {**values, **SETTINGS, "SHOW_SKILL_LEVELS": "" if emptied else SHOW_SKILL_LEVELS}
    env.update({name: "" if emptied else value for name, value in PRIVACY.items()})
    for name in emptied:
        env[name] = ""
    if port:
        env["SITE_PORT"] = str(port)
    return env


def api_origin(own_host: bool, site_port: int, api_port: int) -> dict[str, str]:
    """The settings of the API on an origin of its own, or empty ones for the origin of the site.

    Another port is another origin for a browser, so the check needs no second host name.
    """
    return {
        "API_PORT": str(api_port),
        "CV_API_URL": f"http://localhost:{api_port}" if own_host else "",
        "PAGE_ORIGIN": f"http://localhost:{site_port}" if own_host else "",
    }


def site_problems(fetch: Fetch) -> list[str]:
    """Calls the pages of the site and returns what is wrong with the answers."""
    problems: list[str] = []
    for path, status, part in PAGES:
        try:
            got, headers, body = fetch(path)
        except OSError as error:
            problems.append(f"{path}: {error}")
            continue
        if got != status:
            problems.append(f"{path}: status {got}, want {status}")
        if part not in body:
            problems.append(f"{path}: the body lacks {part}")
        if "__ss_" in body:
            problems.append(f"{path}: a placeholder is left in the body")
        lowered = {key.lower(): value for key, value in headers.items()}
        for name, wanted in HEADERS:
            if wanted not in lowered.get(name.lower(), ""):
                problems.append(f"{path}: the header {name} lacks {wanted}")
        csp = lowered.get("content-security-policy", "")
        if "unsafe-inline" in csp or "unsafe-eval" in csp:
            problems.append(f"{path}: the policy allows unsafe code")
    return problems


REQUIRED = (
    "OPERATOR_NAME",
    "OPERATOR_STREET",
    "OPERATOR_POSTAL_CODE",
    "OPERATOR_CITY",
    "OPERATOR_EMAIL",
)


def expected_in(path: str, values: Mapping[str, str], emptied: tuple[str, ...]) -> dict[str, str]:
    """The values a legal page has to hold. The imprint holds all of them except the line of the
    data protection contact. The privacy policy names the controller: the address, the contact and
    the data protection contact. The German pages have no country, as in the old text."""
    wanted = {name: value for name, value in values.items() if name not in emptied}
    if "/imprint" in path:
        if "de-DE" in path:
            wanted.pop("OPERATOR_COUNTRY", None)
        for name in PRIVACY_ONLY:
            wanted.pop(name, None)
        return wanted
    if "de-DE" in path:
        wanted.pop("OPERATOR_COUNTRY", None)
    keep = (*REQUIRED, "OPERATOR_COUNTRY", "OPERATOR_PHONE", *PRIVACY_ONLY)
    return {name: value for name, value in wanted.items() if name in keep}


def privacy_problems(path: str, body: str, enabled: bool) -> list[str]:
    """Check section ids because the overview and the CV also mention the server logs."""
    problems = []
    for section in ("hosting", "hosting-rented", "cloudflare", "server-logs"):
        present = f'id="{section}"' in body
        if present != (enabled and section != "hosting"):
            problems.append(f"{path}: {section} is {'unexpected' if present else 'missing'}")
    # The mail paragraph has no id. Only look for the provider inside the contact section.
    contact = re.search(r'<section id="contact-by-email"[^>]*>(.*?)</section>', body, re.DOTALL)
    if not contact:
        problems.append(f"{path}: contact-by-email is missing")
    elif ("Hetzner" in contact[1]) != enabled:
        problems.append(f"{path}: the mail paragraph is {'missing' if enabled else 'unexpected'}")
    return problems


def legal_problems(
    fetch: Fetch, values: Mapping[str, str], emptied: tuple[str, ...] = ()
) -> list[str]:
    """Reads the imprint and the privacy policy in both languages and compares them with the values.

    A value that is set is in the page. A value that is emptied has no line: the words of its line
    are not in the imprint, and no placeholder is left anywhere.
    """
    problems: list[str] = []
    for path in ("/de-DE/imprint", "/en-US/imprint", "/de-DE/privacy", "/en-US/privacy"):
        try:
            status, _headers, body = fetch(path)
        except OSError as error:
            problems.append(f"{path}: {error}")
            continue
        if status != 200:
            problems.append(f"{path}: status {status}")
        if "__ss_" in body:
            problems.append(f"{path}: a placeholder is left in the body")
        if path.endswith("/privacy"):
            problems.extend(privacy_problems(path, body, enabled=not emptied))
        for name, value in expected_in(path, values, emptied).items():
            if value not in body:
                problems.append(f"{path}: the body lacks {name} = {value}")
        for name in emptied:
            if (name in PRIVACY_ONLY) == ("/privacy" in path):
                german, english = EMPTIED[name]
                words = german if "de-DE" in path else english
                if words in body:
                    problems.append(f"{path}: the line of {name} is still there: {words}")
    return problems


@dataclass
class Steps:
    """What a run does against a container engine. Tests replace them with fakes."""

    up: Callable[[dict[str, str]], int]
    ready: Callable[[], bool]
    legal: Callable[[tuple[str, ...]], list[str]]
    browser: Callable[[tuple[str, ...]], bool]
    refuses: Callable[[dict[str, str]], bool]
    logs: Callable[[], object]
    down: Callable[[], object]
    problems: list[str] = field(default_factory=list)


def check_image(steps: Steps, sleep: Callable[[float], None] = time.sleep) -> int:
    """Runs the four runs and returns the exit code."""
    emptied = tuple(EMPTIED)
    try:
        for label, values, gone, api, own_host in (
            ("with every value", OPERATOR, (), "true", "true"),
            ("with optional values empty", OPERATOR, emptied, "true", ""),
            ("without the CV service", OPERATOR, emptied, "", ""),
        ):
            env = environment(values, gone)
            env["CV_API"] = api
            env["API_OWN_HOST"] = own_host
            if steps.up(env) != 0:
                print(f"image_run: the image did not start {label}", file=sys.stderr)
                return 1
            if not wait_until(steps.ready, TIMEOUT_SECONDS, INTERVAL_SECONDS, sleep=sleep):
                print(f"image_run: the site was not ready {label}", file=sys.stderr)
                steps.logs()
                return 1
            problems = steps.legal(gone)
            for problem in problems:
                print(f"image_run: {label}: {problem}", file=sys.stderr)
            if problems:
                return 1
            if not steps.browser(gone):
                print("image_run: the browser check failed", file=sys.stderr)
                steps.logs()
                return 1
            steps.down()
        missing = {**OPERATOR, "OPERATOR_NAME": ""}
        if not steps.refuses(environment(missing)):
            print("image_run: the image started without a required operator value", file=sys.stderr)
            return 1
    finally:
        steps.logs()
        steps.down()
    print("image_run: the image holds the operator values and refuses to start without them")
    return 0


def real_steps(compose: str) -> Steps:
    """The steps against a real container engine, on a free port."""
    base = compose_command(compose, f"simon-ostendorf-image-run-{os.getpid()}")
    port = free_port()
    api_port = free_port()
    origins = api_origin(False, port, api_port)

    def process_env(values: Mapping[str, str]) -> dict[str, str]:
        return {**os.environ, **environment(values, (), port), **values}

    def fetch(path: str) -> tuple[int, dict[str, str], str]:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=3) as response:  # noqa: S310
                return response.status, dict(response.headers), response.read().decode()
        except urllib.error.HTTPError as error:
            return error.code, dict(error.headers), error.read().decode()

    enabled = False
    variants: set[bytes] = set()

    def up(env: dict[str, str]) -> int:
        nonlocal enabled, origins
        enabled = bool(env["CV_API"])
        origins = api_origin(bool(env["API_OWN_HOST"]), port, api_port)
        return subprocess.run(
            [*base, "up", "--build", "--detach"],
            check=False,
            env={**os.environ, **env, **origins, "SITE_PORT": str(port)},
        ).returncode

    def ready() -> bool:
        problems = site_problems(fetch)
        for problem in problems:
            print(f"image_run: {problem}", file=sys.stderr)
        if enabled and not problems:
            return fetch("/api/v1/cv?lang=en")[0] == 200
        return not problems

    def outage_problems() -> list[str]:
        """Stops cvd. The API keeps its last good answer, and the browser check runs without cvd."""
        stop = [*base, "stop", "cvd"]
        if subprocess.run(stop, check=False, env=os.environ).returncode != 0:
            return ["cvd did not stop"]
        try:
            status = fetch("/api/v1/cv?lang=en")[0]
        except OSError as error:
            return [f"the API is gone without cvd: {error}"]
        return [] if status == 200 else [f"the API answers {status} without cvd"]

    def legal(emptied: tuple[str, ...]) -> list[str]:
        problems = legal_problems(fetch, OPERATOR, emptied)
        if enabled:
            data = json.loads(fetch("/api/v1/cv?lang=en")[2])
            if not data["skills"] or any(
                ("level" in skill) == bool(emptied) for skill in data["skills"]
            ):
                problems.append("wrong skill levels in JSON")
            url = f"http://127.0.0.1:{port}/api/v1/cv.pdf?lang=en"
            with urllib.request.urlopen(url, timeout=10) as response:  # noqa: S310
                pdf = response.read()
                if (
                    response.headers.get_content_type() != "application/pdf"
                    or not pdf.startswith(b"%PDF-")
                    or pdf in variants
                ):
                    problems.append("missing PDF or identical skill variants")
                variants.add(pdf)
            problems.extend(outage_problems())
        return problems

    def browser(emptied: tuple[str, ...]) -> bool:
        command = [
            "pnpm", "--filter", "@simon-ostendorf/site", "exec",
            "node", "scripts/image-csp.ts", f"http://localhost:{port}",
        ]  # fmt: skip
        # The words of the lines that are gone. After the language switch the browser check must
        # not see them, and it must not see a label without its value.
        gone = [words for name in emptied for words in EMPTIED[name]]
        env = {
            **process_env(OPERATOR),
            **environment(OPERATOR, emptied, port),
            **origins,
            "CV_API": "true" if enabled else "",
            "GONE_LABELS": json.dumps(gone),
        }
        return subprocess.run(command, check=False, env=env).returncode == 0

    def refuses(env: dict[str, str]) -> bool:
        """True when a run of the image without a required value ends with an error."""
        try:
            result = subprocess.run(
                [*base, "run", "--rm", "--no-deps", "--service-ports", "site"],
                check=False,
                capture_output=True,
                env={**os.environ, **env, "SITE_PORT": str(free_port())},
                timeout=REFUSAL_SECONDS,
            )
        except subprocess.TimeoutExpired:
            return False
        return result.returncode != 0

    return Steps(
        up=up,
        ready=ready,
        legal=legal,
        browser=browser,
        refuses=refuses,
        logs=lambda: subprocess.run([*base, "logs"], check=False, env=os.environ),
        down=lambda: subprocess.run([*base, "down", "--volumes"], check=False, env=os.environ),
    )


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print("usage: image_run.py <compose command>", file=sys.stderr)
        return 2
    return check_image(real_steps(argv[1]))


if __name__ == "__main__":
    sys.exit(main(sys.argv))
