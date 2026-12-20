# SPDX-License-Identifier: LicenseRef-Proprietary
"""The site as the image builds it, for the search engine check.

Builds the site with the placeholders that the Containerfile sets and keeps the result in
`.task/seo-site`. The placeholders are read from the Containerfile, so the check never tests a build
that differs from the image. `fill` writes the values of a layout into a page the way the file
server does at start.

Usage:
    python scripts/seo_site.py build
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / ".task" / "seo-site"
APP = ROOT / "apps" / "site"

BASE_TOKEN = "/__ss_base__"
ORIGIN_TOKEN = "https://__ss_origin__.invalid"
VALUE_TOKEN = re.compile(r"https://__ss_([a-z_]+)__\.invalid")


def build_environment(containerfile: Path) -> dict[str, str]:
    """The ENV values the build stage of the image sets for the site build.

    The runtime stage sets the variables of static-server (STATIC_SERVER_*), which are not
    build settings and are left out.
    """
    text = containerfile.read_text(encoding="utf-8")
    joined = re.sub(r"\\\n\s*", " ", text)
    values: dict[str, str] = {}
    for line in joined.splitlines():
        match = re.match(r"ENV\s+(.*)", line.strip())
        if not match:
            continue
        for pair in match.group(1).split():
            key, _, value = pair.partition("=")
            if key and not key.startswith("STATIC_SERVER_"):
                values[key] = value
    return values


def fill(text: str, origin: str, base: str) -> str:
    """Writes an origin, a base path and a value for every other variable into a page, as the
    file server does."""
    text = text.replace(BASE_TOKEN + BASE_TOKEN, BASE_TOKEN)
    text = text.replace(ORIGIN_TOKEN, origin)
    text = text.replace(BASE_TOKEN, base)
    return VALUE_TOKEN.sub(lambda m: f"https://{m.group(1).replace('_', '-')}.example", text)


def build() -> int:
    """Builds the site and copies its static files to SITE_DIR."""
    env = {**os.environ, **build_environment(ROOT / "build" / "site" / "Containerfile")}
    shutil.rmtree(APP / ".output", ignore_errors=True)
    command = ["pnpm", "--filter", "@simon-ostendorf/site", "exec", "nuxt", "generate"]
    if subprocess.run(command, check=False, env=env, cwd=ROOT).returncode != 0:  # noqa: S603
        print("seo_site: the build failed", file=sys.stderr)
        return 1
    shutil.rmtree(SITE_DIR, ignore_errors=True)
    shutil.copytree(APP / ".output" / "public", SITE_DIR)
    return 0


def main(argv: list[str]) -> int:
    if len(argv) != 2 or argv[1] != "build":
        print("usage: seo_site.py build", file=sys.stderr)
        return 2
    return build()


if __name__ == "__main__":
    sys.exit(main(sys.argv))
