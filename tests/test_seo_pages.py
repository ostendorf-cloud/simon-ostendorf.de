# SPDX-License-Identifier: LicenseRef-Proprietary
"""Tests of the search engine check, on small sites that are written to a temporary folder."""

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import seo_pages  # noqa: E402
import seo_site  # noqa: E402

ORIGIN = "https://site.example"


def page(locale: str, path: str, title: str = "Title", h1: int = 1, noindex: bool = False) -> str:
    url = f"{ORIGIN}/{locale}{path}"
    alternates = "".join(
        f'<link rel="alternate" hreflang="{code}" href="{ORIGIN}/{code}{path}">'
        for code in seo_pages.LOCALES
    )
    alternates += f'<link rel="alternate" hreflang="x-default" href="{ORIGIN}/de-DE{path}">'
    robots = '<meta name="robots" content="noindex">' if noindex else ""
    meta = "".join(
        f'<meta property="{key}" content="x">'
        for key in ("og:title", "og:description", "og:url", "og:locale")
    )
    return (
        f"<html><head><title>{title}</title>"
        f'<meta name="description" content="d"><link rel="canonical" href="{url}">'
        f'{alternates}{meta}<meta name="twitter:card" content="summary">{robots}</head>'
        f"<body>{'<h1>h</h1>' * h1}</body></html>"
    )


def root_page(name: str) -> str:
    rest = name.removesuffix("index.html").strip("/")
    links = "".join(
        f'<a href="/{locale}{"/" + rest if rest else ""}">{locale}</a>'
        for locale in seo_pages.LOCALES
    )
    return f'<html><head><meta name="robots" content="noindex"></head><body>{links}</body></html>'


def write_site(site: Path, mutate: dict[str, str] | None = None) -> None:
    files: dict[str, str] = {}
    urls = []
    for locale in seo_pages.LOCALES:
        for path in seo_pages.PAGE_PATHS:
            title = {"": "Home", "/cv": "CV", "/imprint": "Imprint", "/privacy": "Privacy"}[path]
            files[f"{locale}{path}/index.html"] = page(locale, path, title)
            urls.append(f"{ORIGIN}/{locale}{path}")
    for name in seo_pages.ROOT_PAGES:
        files[name] = root_page(name)
    files["sitemap.xml"] = (
        "<urlset>" + "".join(f"<url><loc>{u}</loc></url>" for u in urls) + "</urlset>"
    )
    files["robots.txt"] = f"User-agent: *\nSitemap: {ORIGIN}/sitemap.xml\n"
    files.update(mutate or {})
    for name, text in files.items():
        file = site / name
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_text(text, encoding="utf-8")


class CheckLayoutTest(unittest.TestCase):
    def problems(self, mutate: dict[str, str] | None = None) -> list[str]:
        with tempfile.TemporaryDirectory() as directory:
            site = Path(directory)
            write_site(site, mutate)
            return seo_pages.check_layout(site, ORIGIN, "")

    def test_a_good_site_has_no_problem(self) -> None:
        self.assertEqual(self.problems(), [])

    def test_two_h1_elements_are_found(self) -> None:
        problems = self.problems(
            {"de-DE/imprint/index.html": page("de-DE", "/imprint", "Imprint", h1=2)}
        )
        self.assertTrue(any("2 h1" in p for p in problems))

    def test_the_same_title_twice_in_one_language_is_found(self) -> None:
        problems = self.problems({"de-DE/imprint/index.html": page("de-DE", "/imprint", "Home")})
        self.assertTrue(any("title used twice" in p for p in problems))

    def test_the_same_title_in_two_languages_is_allowed(self) -> None:
        self.assertEqual(self.problems(), [])

    def test_a_noindex_on_an_indexable_page_is_found(self) -> None:
        text = page("en-US", "/privacy", "Privacy", noindex=True)
        problems = self.problems({"en-US/privacy/index.html": text})
        self.assertTrue(any("says noindex" in p for p in problems))

    def test_a_canonical_of_another_page_is_found(self) -> None:
        text = page("en-US", "/privacy", "Privacy").replace("/en-US/privacy", "/en-US/imprint", 1)
        problems = self.problems({"en-US/privacy/index.html": text})
        self.assertTrue(any("canonical" in p for p in problems))

    def test_a_page_missing_from_the_sitemap_is_found(self) -> None:
        text = f"<urlset><url><loc>{ORIGIN}/de-DE</loc></url></urlset>"
        self.assertTrue(any("sitemap" in p for p in self.problems({"sitemap.xml": text})))

    def test_robots_without_the_sitemap_is_found(self) -> None:
        problems = self.problems({"robots.txt": "User-agent: *\n"})
        self.assertIn("robots.txt does not name the sitemap", problems)

    def test_a_root_page_without_noindex_is_found(self) -> None:
        problems = self.problems(
            {"imprint/index.html": root_page("imprint/index.html").replace("noindex", "all")}
        )
        self.assertTrue(any("without noindex" in p for p in problems))

    def test_a_root_page_without_a_language_link_is_found(self) -> None:
        text = '<html><head><meta name="robots" content="noindex"></head><body></body></html>'
        problems = self.problems({"privacy/index.html": text})
        self.assertTrue(any("no link to /en-US/privacy" in p for p in problems))

    def test_a_missing_page_is_found(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            site = Path(directory)
            write_site(site)
            (site / "en-US" / "imprint" / "index.html").unlink()
            problems = seo_pages.check_layout(site, ORIGIN, "")
        self.assertTrue(any("is missing" in p for p in problems))

    def test_the_base_path_is_part_of_every_address(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            site = Path(directory)
            write_site(site)
            self.assertNotEqual(seo_pages.check_layout(site, ORIGIN, "/site"), [])


class FillTest(unittest.TestCase):
    def test_the_origin_and_the_base_are_written_in(self) -> None:
        text = f"{seo_site.ORIGIN_TOKEN}{seo_site.BASE_TOKEN}/de-DE"
        self.assertEqual(seo_site.fill(text, ORIGIN, "/s"), f"{ORIGIN}/s/de-DE")

    def test_an_empty_base_leaves_no_double_slash(self) -> None:
        text = f"{seo_site.ORIGIN_TOKEN}{seo_site.BASE_TOKEN}/de-DE"
        self.assertEqual(seo_site.fill(text, ORIGIN, ""), f"{ORIGIN}/de-DE")

    def test_another_value_gets_a_sample_address(self) -> None:
        self.assertEqual(
            seo_site.fill("https://__ss_imprint_url__.invalid", ORIGIN, ""),
            "https://imprint-url.example",
        )


class BuildEnvironmentTest(unittest.TestCase):
    def test_the_build_settings_of_the_containerfile_are_read(self) -> None:
        values = seo_site.build_environment(ROOT / "build" / "site" / "Containerfile")
        self.assertEqual(values["SIMON_OSTENDORF_SITE_BASE"], "/__ss_base__")
        self.assertTrue(all(not key.startswith("STATIC_SERVER_") for key in values))


if __name__ == "__main__":
    unittest.main()
