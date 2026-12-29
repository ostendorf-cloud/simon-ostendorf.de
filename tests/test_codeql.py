# SPDX-License-Identifier: Apache-2.0
"""Check that CodeQL can trace the Go build."""

import unittest
from pathlib import Path


class CodeQLTests(unittest.TestCase):
    def test_go_is_installed_before_codeql_wraps_it(self) -> None:
        workflow = Path(__file__).resolve().parents[1] / ".github/workflows/codeql.yaml"
        job = workflow.read_text(encoding="utf-8").split("  analyze-go:\n")[1].split("\n\n")[0]
        init = job.index("uses: github/codeql-action/init@")
        build = job.index("run: go build ./...")
        self.assertLess(job.index("uses: jdx/mise-action@"), init)
        self.assertLess(init, build)
        self.assertLess(build, job.index("uses: github/codeql-action/analyze@"))
