# SPDX-License-Identifier: Apache-2.0
"""Tests of scripts/image_run.py. The container engine is replaced by fakes."""

from __future__ import annotations

import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import image_run  # noqa: E402

UNSAFE = "script-src 'self' 'unsafe-inline'; frame-ancestors 'none'"
HEADERS = {
    "Content-Security-Policy": "script-src 'self'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
}


def imprint(language: str, emptied: tuple[str, ...] = ()) -> str:
    """A page like the one the file server writes: the values in, the emptied lines out."""
    values = {name: value for name, value in image_run.OPERATOR.items() if name not in emptied}
    words = 0 if language == "de-DE" else 1
    lines = [values[name] for name in image_run.REQUIRED]
    if language == "en-US" and "OPERATOR_COUNTRY" in values:
        lines.append(values["OPERATOR_COUNTRY"])
    for name in image_run.EMPTIED:
        if name in values and name not in image_run.PRIVACY_ONLY:
            lines.append(f"{image_run.EMPTIED[name][words]} {values[name]}")
    return " ".join(lines)


def privacy(language: str, emptied: tuple[str, ...] = ()) -> str:
    values = {name: value for name, value in image_run.OPERATOR.items() if name not in emptied}
    words = 0 if language == "de-DE" else 1
    names = [*image_run.REQUIRED, "OPERATOR_PHONE"]
    if language == "en-US":
        names.append("OPERATOR_COUNTRY")
    lines = [values[name] for name in names if name in values]
    for name in image_run.PRIVACY_ONLY:
        if name in values:
            lines.append(f"{image_run.EMPTIED[name][words]} {values[name]}")
    if not emptied:
        lines.extend(
            f'<section id="{name}"></section>'
            for name in ("hosting-rented", "cloudflare", "server-logs")
        )
    mail = "" if emptied else "<p>Hetzner</p>"
    lines.append(f'<section id="contact-by-email">{mail}</section>')
    return " ".join(lines)


def fake_fetch(emptied: tuple[str, ...] = (), placeholder: bool = False):
    def fetch(path: str):
        if path.endswith("/imprint") and path != "/imprint":
            body = imprint(path[1:6], emptied)
        elif path.endswith("/privacy") and path != "/privacy":
            body = privacy(path[1:6], emptied)
        else:
            body = "ui-locale Simon Ostendorf Sitemap: <urlset"
        if path == "/healthz":
            body = '"ok"'
        if placeholder:
            body += " https://__ss_operator_name__.invalid"
        return (404 if path == "/no-such-page" else 200), HEADERS, body

    return fetch


class LegalProblemsTest(unittest.TestCase):
    def test_a_page_with_every_value_has_no_problem(self) -> None:
        self.assertEqual(image_run.legal_problems(fake_fetch(), image_run.OPERATOR), [])

    def test_privacy_blocks_are_checked_in_both_languages(self) -> None:
        emptied = tuple(image_run.EMPTIED)
        for enabled in (True, False):
            gone = () if enabled else emptied
            problems = image_run.legal_problems(
                fake_fetch(emptied if enabled else ()), image_run.OPERATOR, gone
            )
            for locale in ("de-DE", "en-US"):
                for block in ("hosting-rented", "cloudflare", "server-logs", "mail paragraph"):
                    self.assertTrue(
                        any(f"/{locale}/privacy" in p and block in p for p in problems),
                        (locale, block),
                    )

    def test_mail_is_independent_of_the_hosting_text(self) -> None:
        body = privacy("en-US").replace("<p>Hetzner</p>", "") + "Hetzner"
        self.assertEqual(
            image_run.privacy_problems("/privacy", body, enabled=True),
            ["/privacy: the mail paragraph is missing"],
        )

    def test_a_missing_value_is_named(self) -> None:
        def fetch(path: str):
            status, headers, body = fake_fetch()(path)
            return status, headers, body.replace("Teststrasse 42", "")

        problems = image_run.legal_problems(fetch, image_run.OPERATOR)
        self.assertTrue(any("OPERATOR_STREET" in problem for problem in problems))

    def test_an_emptied_optional_value_has_no_line(self) -> None:
        emptied = tuple(image_run.EMPTIED)
        self.assertEqual(
            image_run.legal_problems(fake_fetch(emptied), image_run.OPERATOR, emptied), []
        )

    def test_the_data_protection_line_is_looked_for_in_the_privacy_policy(self) -> None:
        emptied = ("OPERATOR_DATA_PROTECTION",)

        def fetch(path: str):
            status, headers, body = fake_fetch()(path)
            return status, headers, body

        problems = image_run.legal_problems(fetch, image_run.OPERATOR, emptied)
        self.assertTrue(any("/privacy" in p and "OPERATOR_DATA_PROTECTION" in p for p in problems))
        self.assertFalse(any("/imprint" in p for p in problems))

    def test_a_line_that_stays_after_it_was_emptied_is_reported(self) -> None:
        emptied = ("OPERATOR_PHONE",)
        problems = image_run.legal_problems(fake_fetch(), image_run.OPERATOR, emptied)
        self.assertTrue(
            any("OPERATOR_PHONE" in problem and "still there" in problem for problem in problems)
        )

    def test_a_placeholder_that_is_left_is_reported(self) -> None:
        problems = image_run.legal_problems(fake_fetch(placeholder=True), image_run.OPERATOR)
        self.assertTrue(any("placeholder" in problem for problem in problems))

    def test_the_german_imprint_has_no_country_line(self) -> None:
        wanted = image_run.expected_in("/de-DE/imprint", image_run.OPERATOR, ())
        self.assertNotIn("OPERATOR_COUNTRY", wanted)
        self.assertIn(
            "OPERATOR_COUNTRY", image_run.expected_in("/en-US/imprint", image_run.OPERATOR, ())
        )


class SiteProblemsTest(unittest.TestCase):
    def test_the_pages_of_the_site_pass(self) -> None:
        self.assertEqual(image_run.site_problems(fake_fetch()), [])

    def test_a_missing_header_is_reported(self) -> None:
        def fetch(path: str):
            status, headers, body = fake_fetch()(path)
            return status, {k: v for k, v in headers.items() if k != "Referrer-Policy"}, body

        self.assertTrue(
            any("Referrer-Policy" in problem for problem in image_run.site_problems(fetch))
        )

    def test_unsafe_code_in_the_policy_is_reported(self) -> None:
        def fetch(path: str):
            status, headers, body = fake_fetch()(path)
            return (
                status,
                {
                    **headers,
                    "Content-Security-Policy": UNSAFE,
                },
                body,
            )

        self.assertTrue(any("unsafe" in problem for problem in image_run.site_problems(fetch)))


class EnvironmentTest(unittest.TestCase):
    def test_emptied_values_are_set_to_empty_and_the_port_is_named(self) -> None:
        env = image_run.environment(image_run.OPERATOR, ("OPERATOR_PHONE",), 4000)
        self.assertEqual(env["OPERATOR_PHONE"], "")
        self.assertEqual(env["OPERATOR_NAME"], image_run.OPERATOR["OPERATOR_NAME"])
        self.assertEqual(env["SITE_PORT"], "4000")
        self.assertEqual(env["IMPRINT_URL"], image_run.SETTINGS["IMPRINT_URL"])

    def test_the_levels_are_on_with_every_value_and_off_with_emptied_ones(self) -> None:
        self.assertEqual(image_run.environment(image_run.OPERATOR)["SHOW_SKILL_LEVELS"], "true")
        env = image_run.environment(image_run.OPERATOR, tuple(image_run.EMPTIED))
        self.assertEqual(env["SHOW_SKILL_LEVELS"], "")

    def test_compose_passes_all_privacy_settings_in_both_runs(self) -> None:
        text = (Path(__file__).resolve().parent.parent / "compose.yaml").read_text(encoding="utf-8")
        first = image_run.environment(image_run.OPERATOR)
        second = image_run.environment(image_run.OPERATOR, tuple(image_run.EMPTIED))
        for name in (
            "PRIVACY_SELF_HOSTING",
            "PRIVACY_HETZNER_HOSTING",
            "PRIVACY_CLOUDFLARE",
            "PRIVACY_HETZNER_MAIL",
        ):
            self.assertIn(f"STATIC_SERVER_VAR_{name}: ${{{name}-}}", text)
            self.assertEqual(first[name], "" if name == "PRIVACY_SELF_HOSTING" else "true")
            self.assertEqual(second[name], "")

    def test_compose_passes_the_setting_of_the_levels(self) -> None:
        text = (Path(__file__).resolve().parent.parent / "compose.yaml").read_text(encoding="utf-8")
        self.assertIn("${SHOW_SKILL_LEVELS-}", text)

    def test_the_api_has_an_origin_of_its_own_only_when_asked(self) -> None:
        self.assertEqual(
            image_run.api_origin(True, 4000, 4001),
            {
                "API_PORT": "4001",
                "CV_API_URL": "http://localhost:4001",
                "PAGE_ORIGIN": "http://localhost:4000",
            },
        )
        one_host = image_run.api_origin(False, 4000, 4001)
        self.assertEqual((one_host["CV_API_URL"], one_host["PAGE_ORIGIN"]), ("", ""))
        text = (Path(__file__).resolve().parent.parent / "compose.yaml").read_text(encoding="utf-8")
        for name in ("API_PORT", "CV_API_URL", "PAGE_ORIGIN"):
            self.assertIn("${" + name, text)

    def test_every_operator_variable_is_one_of_compose(self) -> None:
        text = (Path(__file__).resolve().parent.parent / "compose.yaml").read_text(encoding="utf-8")
        for name in image_run.OPERATOR:
            self.assertIn("${" + name + "-", text, name)

    def test_the_test_values_are_ascii_text_of_static_server(self) -> None:
        for name, value in image_run.OPERATOR.items():
            self.assertRegex(value, r"^[A-Za-z0-9 \-_.,:@/+()!?#~*]{1,200}$", name)


class Fake:
    """A container engine that records the calls."""

    def __init__(
        self, ready: bool = True, legal: list[str] | None = None, refuses: bool = True
    ) -> None:
        self.calls: list[str] = []
        self.is_ready = ready
        self.legal_problems = legal or []
        self.does_refuse = refuses

    def steps(self) -> image_run.Steps:
        return image_run.Steps(
            up=lambda env: self.record("up", env) or 0,
            ready=lambda: self.is_ready,
            legal=lambda emptied: self.record("legal", emptied) or self.legal_problems,
            browser=lambda gone: self.record("browser") or True,
            refuses=lambda env: self.record("refuses", env) or self.does_refuse,
            logs=lambda: self.record("logs"),
            down=lambda: self.record("down"),
        )

    def record(self, name: str, detail: object = None) -> None:
        self.calls.append(name if detail is None else f"{name} {detail!r}"[:60])


class CheckImageTest(unittest.TestCase):
    def test_cv_versions_match(self) -> None:
        root = Path(__file__).resolve().parents[1]
        version = re.search(
            r"github.com/ostendorf-cloud/cv v([\w.-]+)", (root / "go.mod").read_text()
        )
        assert version
        self.assertIn(
            f"ghcr.io/ostendorf-cloud/cv-api:{version[1]}@sha256:",
            (root / "compose.yaml").read_text(),
        )

    def test_the_api_stays_reachable_when_cvd_stops(self) -> None:
        root = Path(__file__).resolve().parents[1]
        compose = (root / "compose.yaml").read_text(encoding="utf-8")
        cvd = compose.split("\n  cvd:\n")[1].split("\n  api:\n")[0]
        self.assertIn("network_mode: service:api", cvd)
        self.assertEqual(compose.count("network_mode:"), 1)
        caddyfile = (root / "build/compose/Caddyfile").read_text(encoding="utf-8")
        self.assertIn("reverse_proxy api:8080", caddyfile)
        dev = (root / "build/compose/dev.yaml").read_text(encoding="utf-8")
        self.assertIn("  api:\n    ports:", dev)

    def run_check(self, fake: Fake) -> int:
        return image_run.check_image(fake.steps(), sleep=lambda _seconds: None)

    def test_a_good_image_passes_all_four_runs(self) -> None:
        fake = Fake()
        self.assertEqual(self.run_check(fake), 0)
        self.assertEqual(sum(call.startswith("up") for call in fake.calls), 3)
        self.assertEqual(sum(call.startswith("refuses") for call in fake.calls), 1)
        self.assertEqual(sum(call == "browser" for call in fake.calls), 3)

    def test_the_runs_cover_both_places_of_the_api(self) -> None:
        seen: list[tuple[str, str]] = []
        steps = Fake().steps()
        steps.up = lambda env: seen.append((env["CV_API"], env["API_OWN_HOST"])) or 0
        image_run.check_image(steps, sleep=lambda _seconds: None)
        self.assertEqual(seen, [("true", "true"), ("true", ""), ("", "")])

    def test_an_image_that_starts_without_a_required_value_fails(self) -> None:
        self.assertEqual(self.run_check(Fake(refuses=False)), 1)

    def test_a_line_that_is_not_removed_fails(self) -> None:
        self.assertEqual(self.run_check(Fake(legal=["/de-DE/imprint: the line is still there"])), 1)

    def test_the_run_stops_the_containers_even_when_it_fails(self) -> None:
        fake = Fake(legal=["problem"])
        self.run_check(fake)
        self.assertEqual(fake.calls[-1], "down")

    def test_the_refused_run_has_no_name(self) -> None:
        seen: list[dict[str, str]] = []
        fake = Fake()
        steps = fake.steps()
        steps.refuses = lambda env: seen.append(env) or True
        image_run.check_image(steps, sleep=lambda _seconds: None)
        self.assertEqual(seen[0]["OPERATOR_NAME"], "")


class WaitTest(unittest.TestCase):
    def test_wait_gives_up_after_the_timeout(self) -> None:
        now = [0.0]

        def clock() -> float:
            return now[0]

        def sleep(seconds: float) -> None:
            now[0] += seconds

        self.assertFalse(image_run.wait_until(lambda: False, 5, 1, clock, sleep))
        self.assertTrue(image_run.wait_until(lambda: now[0] >= 2, 5, 1, clock, sleep))

    def test_the_compose_command_names_the_project_and_the_profile(self) -> None:
        self.assertEqual(
            image_run.compose_command("podman compose", "p"),
            ["podman", "compose", "--project-name", "p", "--profile", "app"],
        )


if __name__ == "__main__":
    unittest.main()
