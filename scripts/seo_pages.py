# SPDX-License-Identifier: LicenseRef-Proprietary
"""Checks the built pages of the site for search engines.

Reads the site that `seo_site.py build` made, with the values of a layout written in as the file
server does:

- every indexable page has one h1, a title unique within its language, a description, one absolute
  canonical link that names the page itself, an alternate link for every language and one for
  x-default, and the Open Graph and Twitter card data;
- the sitemap lists exactly the indexable pages, in every language, and each of them exists;
- robots.txt names the sitemap;
- the root pages (/, /cv, /imprint and /privacy) say noindex and link to every language.

It runs for two layouts: the site at the root of a host, and below a path.

Usage:
    python scripts/seo_pages.py
"""

from __future__ import annotations

import re
import sys
from collections import Counter
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

from seo_site import SITE_DIR, fill

LAYOUTS = {
    "host": ("https://site.example", ""),
    "path": ("https://site.example", "/site"),
}
LOCALES = ("de-DE", "en-US")
PAGE_PATHS = ("", "/cv", "/imprint", "/privacy")
ROOT_PAGES = ("index.html", "cv/index.html", "imprint/index.html", "privacy/index.html")


@dataclass
class Page:
    """What a search engine reads of one HTML page."""

    path: str
    title: str = ""
    h1: int = 0
    meta: dict[str, list[str]] = field(default_factory=dict)
    canonicals: list[str] = field(default_factory=list)
    alternates: dict[str, str] = field(default_factory=dict)
    links: list[str] = field(default_factory=list)

    @property
    def noindex(self) -> bool:
        return any("noindex" in value for value in self.meta.get("robots", []))


class _Reader(HTMLParser):
    def __init__(self, page: Page) -> None:
        super().__init__()
        self.page = page
        self.in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = {key: value or "" for key, value in attrs}
        if tag == "title":
            self.in_title = True
        elif tag == "h1":
            self.page.h1 += 1
        elif tag == "meta":
            key = values.get("name") or values.get("property")
            if key:
                self.page.meta.setdefault(key, []).append(values.get("content", ""))
        elif tag == "link":
            rel = values.get("rel", "")
            if rel == "canonical":
                self.page.canonicals.append(values.get("href", ""))
            elif rel == "alternate" and "hreflang" in values:
                self.page.alternates[values["hreflang"]] = values.get("href", "")
        elif tag == "a" and "href" in values:
            self.page.links.append(values["href"])

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.page.title += data


def read_page(path: str, html: str) -> Page:
    page = Page(path)
    _Reader(page).feed(html)
    return page


def page_url(origin: str, base: str, locale: str, path: str) -> str:
    return f"{origin}{base}/{locale}{path}"


def indexable_problems(page: Page, url: str, origin: str, base: str, path: str) -> list[str]:
    """What is wrong with one indexable page, empty when all is well."""
    where = page.path
    problems: list[str] = []
    if page.h1 != 1:
        problems.append(f"{where}: {page.h1} h1 elements, want 1")
    if not page.title.strip():
        problems.append(f"{where}: no title")
    if not any(value.strip() for value in page.meta.get("description", [])):
        problems.append(f"{where}: no description")
    if page.canonicals != [url]:
        problems.append(f"{where}: canonical links {page.canonicals}, want [{url!r}]")
    wanted = {
        **{locale: page_url(origin, base, locale, path) for locale in LOCALES},
        "x-default": page_url(origin, base, LOCALES[0], path),
    }
    if page.alternates != wanted:
        problems.append(f"{where}: alternate links {page.alternates}, want {wanted}")
    for key in ("og:title", "og:description", "og:url", "og:locale", "twitter:card"):
        if not page.meta.get(key):
            problems.append(f"{where}: no {key}")
    if page.noindex:
        problems.append(f"{where}: an indexable page says noindex")
    return problems


def sitemap_urls(text: str) -> list[str]:
    return re.findall(r"<loc>([^<]+)</loc>", text)


def check_layout(site: Path, origin: str, base: str) -> list[str]:
    """Checks the site in one layout."""
    problems: list[str] = []
    expected: list[str] = []
    for locale in LOCALES:
        titles: Counter[str] = Counter()
        for path in PAGE_PATHS:
            file = site / locale / path.lstrip("/") / "index.html"
            if not file.is_file():
                problems.append(f"{file.relative_to(site)} is missing")
                continue
            url = page_url(origin, base, locale, path)
            page = read_page(
                f"/{locale}{path}", fill(file.read_text(encoding="utf-8"), origin, base)
            )
            problems += indexable_problems(page, url, origin, base, path)
            titles[page.title.strip()] += 1
            expected.append(url)
        problems += [
            f"/{locale}: title used twice: {title!r}"
            for title, count in titles.items()
            if count > 1
        ]

    sitemap = site / "sitemap.xml"
    listed = (
        sitemap_urls(fill(sitemap.read_text(encoding="utf-8"), origin, base))
        if sitemap.is_file()
        else []
    )
    if sorted(listed) != sorted(expected):
        problems.append(f"the sitemap lists {sorted(listed)}, want {sorted(expected)}")
    robots = site / "robots.txt"
    if not robots.is_file() or f"Sitemap: {origin}{base}/sitemap.xml" not in fill(
        robots.read_text(encoding="utf-8"), origin, base
    ):
        problems.append("robots.txt does not name the sitemap")

    for name in ROOT_PAGES:
        file = site / name
        if not file.is_file():
            problems.append(f"{name} is missing")
            continue
        page = read_page(f"/{name}", fill(file.read_text(encoding="utf-8"), origin, base))
        if not page.noindex:
            problems.append(f"/{name}: a root page without noindex")
        rest = name.removesuffix("index.html").strip("/")
        for locale in LOCALES:
            target = f"{base}/{locale}" + (f"/{rest}" if rest else "")
            if target not in page.links:
                problems.append(f"/{name}: no link to {target}")
    return problems


def main() -> int:
    if not SITE_DIR.is_dir():
        print("seo_pages: no build, run `python scripts/seo_site.py build` first", file=sys.stderr)
        return 1
    failed = False
    for name, (origin, base) in LAYOUTS.items():
        for problem in check_layout(SITE_DIR, origin, base):
            print(f"seo_pages: [{name}] {problem}", file=sys.stderr)
            failed = True
    if failed:
        return 1
    print("seo_pages: every indexable page, the sitemap and robots.txt are fine in both layouts")
    return 0


if __name__ == "__main__":
    sys.exit(main())
