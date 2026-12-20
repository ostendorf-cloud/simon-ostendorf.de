# SPDX-License-Identifier: LicenseRef-Proprietary
"""Tests of the privacy report check."""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import check_privacy  # noqa: E402

GOOD = """\
# a comment
hosting:
  provider: Own hardware
  country: DE
logs:
  fields: [time, path]
  retention_days: 30
forms: []
third_parties:
  - name: Example Maps
    purpose: Map # trailing comment
    data: [ip_address]
    country: US
    legal_basis: consent
    origin: https://maps.example
storage:
  - key: theme
    purpose: Remember the color mode
    duration: 1 year
    necessary: true
"""


class ParseTest(unittest.TestCase):
    def test_the_example_parses_into_maps_lists_and_scalars(self) -> None:
        data = check_privacy.parse(GOOD)
        self.assertEqual(data["hosting"], {"provider": "Own hardware", "country": "DE"})
        self.assertEqual(data["logs"], {"fields": ["time", "path"], "retention_days": 30})
        self.assertEqual(data["forms"], [])
        third = data["third_parties"]
        assert isinstance(third, list)
        self.assertEqual(third[0]["purpose"], "Map")  # type: ignore[index]
        self.assertEqual(data["storage"][0]["necessary"], True)  # type: ignore[index]

    def test_a_hash_inside_quotes_is_text(self) -> None:
        data = check_privacy.parse('a: "x # y"\n')
        self.assertEqual(data["a"], "x # y")

    def test_a_list_of_scalars_parses(self) -> None:
        data = check_privacy.parse(
            "csp:\n  connect:\n    - https://a.example\n    - https://b.example\n"
        )
        self.assertEqual(data["csp"], {"connect": ["https://a.example", "https://b.example"]})

    def test_a_line_that_is_not_a_pair_is_an_error(self) -> None:
        with self.assertRaises(check_privacy.YamlError):
            check_privacy.parse("just text\n")

    def test_the_real_files_parse(self) -> None:
        check_privacy.load(check_privacy.PRIVACY)
        check_privacy.load(check_privacy.MANIFEST)


class SchemaTest(unittest.TestCase):
    def test_a_good_file_has_no_problem(self) -> None:
        self.assertEqual(check_privacy.schema_problems(check_privacy.parse(GOOD)), [])

    def test_a_missing_section_is_found(self) -> None:
        data = check_privacy.parse(GOOD.replace("forms: []\n", ""))
        self.assertTrue(any("`forms` is missing" in p for p in check_privacy.schema_problems(data)))

    def test_a_missing_key_of_a_section_is_found(self) -> None:
        data = check_privacy.parse(GOOD.replace("  retention_days: 30\n", ""))
        problems = check_privacy.schema_problems(data)
        self.assertEqual(problems, ["privacy.yaml: `logs.retention_days` is missing"])

    def test_a_missing_key_of_an_entry_is_found(self) -> None:
        data = check_privacy.parse(GOOD.replace("    necessary: true\n", ""))
        problems = check_privacy.schema_problems(data)
        self.assertEqual(problems, ["privacy.yaml: `storage` entry 1 has no `necessary`"])


class OriginTest(unittest.TestCase):
    def test_the_origins_of_the_policy_are_read_without_data_and_blob(self) -> None:
        manifest = check_privacy.parse(
            "csp:\n  connect:\n    - https://api.example\n  img:\n    - data:\n    - https://img.example\n"
        )
        self.assertEqual(
            check_privacy.csp_origins(manifest), ["https://api.example", "https://img.example"]
        )

    def test_a_site_without_a_policy_source_has_none(self) -> None:
        self.assertEqual(
            check_privacy.csp_origins(check_privacy.parse("csp:\n  style_attributes: true\n")), []
        )

    def test_an_origin_without_an_entry_is_found(self) -> None:
        problems = check_privacy.origin_problems(
            check_privacy.parse(GOOD), ["https://other.example"]
        )
        self.assertEqual(len(problems), 2)
        self.assertIn("https://other.example", problems[0])

    def test_an_entry_for_an_origin_the_policy_has_is_fine(self) -> None:
        data = check_privacy.parse(GOOD)
        self.assertEqual(check_privacy.origin_problems(data, ["https://maps.example"]), [])

    def test_the_real_policy_has_no_origin(self) -> None:
        manifest = check_privacy.load(check_privacy.MANIFEST)
        self.assertEqual(check_privacy.csp_origins(manifest), [])


class StorageTest(unittest.TestCase):
    def test_a_stored_key_without_an_entry_is_found(self) -> None:
        problems = check_privacy.storage_problems(
            check_privacy.parse(GOOD), {"theme": "a.ts", "other": "b.ts"}
        )
        self.assertEqual(len(problems), 1)
        self.assertIn("'other'", problems[0])

    def test_an_entry_without_code_is_found(self) -> None:
        problems = check_privacy.storage_problems(check_privacy.parse(GOOD), {})
        self.assertEqual(len(problems), 1)
        self.assertIn("'theme'", problems[0])

    def test_the_patterns_find_the_keys_of_the_code(self) -> None:
        code = (
            "window.localStorage.setItem('a-key', v)\n"
            "const localeStorageKey = 'b-key'\n"
            "const c = useCookie('c-key')\n"
            "document.cookie = `d-key=1`\n"
            'sessionStorage.getItem("e-key")\n'
        )
        found = set()
        for pattern in (
            check_privacy.STORAGE_CALL,
            check_privacy.STORAGE_KEY,
            check_privacy.COOKIE,
            check_privacy.DOCUMENT_COOKIE,
        ):
            found |= set(pattern.findall(code))
        self.assertEqual(found, {"a-key", "b-key", "c-key", "d-key", "e-key"})

    def test_the_keys_of_the_site_are_the_two_it_lists(self) -> None:
        found = check_privacy.written_keys(check_privacy.source_files())
        self.assertEqual(set(found), {"ui-color-mode", "simon-ostendorf-locale"})

    def test_the_text_of_the_other_sites_is_not_read_as_code(self) -> None:
        files = check_privacy.source_files()
        self.assertFalse(any("components/privacy" in str(path) for path in files))


class RealFilesTest(unittest.TestCase):
    def test_the_repository_passes(self) -> None:
        self.assertEqual(check_privacy.problems(), [])


if __name__ == "__main__":
    unittest.main()
