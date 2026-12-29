# SPDX-License-Identifier: Apache-2.0
"""Tests of the chart install check, with every command replaced."""

import sys
import unittest
from collections.abc import Sequence
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import chart_install  # noqa: E402


class Recorder:
    """Records commands. A capture answers with what the step looks for."""

    def __init__(self, failing: str | None = None, phase: str = "Succeeded") -> None:
        self.commands: list[list[str]] = []
        self.written: dict[str, str] = {}
        self.pauses: list[float] = []
        self.failing = failing
        self.phase = phase

    def __call__(self, command: Sequence[str]) -> int:
        self.commands.append(list(command))
        if self.failing and self.failing in command:
            return 1
        return 0

    def capture(self, command: Sequence[str]) -> tuple[int, str]:
        self.commands.append(list(command))
        if "--raw" in command:
            # An answer that holds the text every address is checked for.
            return 0, " ".join(text for _, text in chart_install.ADDRESSES)
        if "cat" in command:
            return 0, "server: https://127.0.0.1:6443"
        return 0, self.phase

    def write(self, path: str, text: str) -> None:
        self.written[path] = text

    def go(self, engine: str = "docker") -> int:
        return chart_install.run_install(
            engine, "c1", "/tmp/x", 40000, self, self.capture, self.write, self.pauses.append
        )

    def flat(self) -> list[str]:
        return [" ".join(c) for c in self.commands]


class EngineTest(unittest.TestCase):
    def test_the_engine_is_the_first_word(self) -> None:
        self.assertEqual(chart_install.engine_of("podman compose"), "podman")
        self.assertEqual(chart_install.engine_of("docker compose"), "docker")

    def test_docker_saves_only_the_platform_of_the_cluster(self) -> None:
        command = chart_install.save_command("docker", "i", "a.tar", "x86_64")
        self.assertEqual(command[-3:], ["--platform", "linux/amd64", "i"])
        self.assertNotIn("--platform", chart_install.save_command("podman", "i", "a.tar", "x86_64"))


class InstallArgumentsTest(unittest.TestCase):
    def test_the_chart_points_at_the_local_image_and_the_operator(self) -> None:
        text = " ".join(chart_install.install_arguments())
        self.assertIn("imageRepository=localhost/simon-ostendorf-site", text)
        self.assertIn("imagePullPolicy=Never", text)
        self.assertIn("networkPolicyEnabled=true", text)
        self.assertIn("operator.name=Testperson Beispiel", text)

    def test_the_values_are_strings_so_a_postal_code_stays_text(self) -> None:
        arguments = chart_install.install_arguments()
        self.assertIn("--set-string", arguments)
        self.assertIn("operator.postalCode=10115", arguments)
        self.assertNotIn("operator.postalCode=10115", arguments[: arguments.index("--set-string")])

    def test_the_switches_are_booleans_for_the_schema(self) -> None:
        arguments = chart_install.install_arguments()
        for switch in ("networkPolicyEnabled=true", "ingressEnabled=true"):
            self.assertEqual(arguments[arguments.index(switch) - 1], "--set")

    def test_the_cluster_starts_without_the_parts_the_check_does_not_need(self) -> None:
        command = chart_install.cluster_command("docker", "c1", 40000)
        self.assertIn("--privileged", command)
        for flag in ("--disable=traefik", "--disable=servicelb", "--disable=metrics-server"):
            self.assertIn(flag, command)


class RunInstallTest(unittest.TestCase):
    def test_a_good_run_installs_upgrades_three_times_and_deletes_the_cluster(self) -> None:
        recorder = Recorder()
        self.assertEqual(recorder.go(), 0)
        flat = recorder.flat()
        self.assertEqual(sum(1 for line in flat if line.startswith("helm install")), 1)
        self.assertEqual(sum(1 for line in flat if line.startswith("helm upgrade")), 3)
        self.assertEqual(sum(1 for line in flat if line.startswith("helm test")), 3)
        self.assertTrue(
            any(
                "api.enabled=true" in command and "api.cvdTokenSecretName=reader" in command
                for command in flat
            )
        )
        self.assertTrue(any("tag simon-ostendorf-api:local" in command for command in flat))
        self.assertTrue(flat[-1].startswith("docker rm --force --volumes c1"))

    def test_each_image_has_its_own_archive(self) -> None:
        recorder = Recorder()
        self.assertEqual(recorder.go("podman"), 0)
        saved = [c[c.index("--output") + 1] for c in recorder.commands if c[1] == "save"]
        copied = [c[2] for c in recorder.commands if c[1] == "cp"]
        imported = [c[-1] for c in recorder.commands if "import" in c]
        self.assertEqual(len(saved), 2)
        self.assertEqual(len(set(saved)), 2)
        self.assertEqual(copied, saved)
        self.assertEqual(imported, [f"/tmp/{Path(path).name}" for path in saved])

    def test_the_install_without_operator_values_is_refused_first(self) -> None:
        recorder = Recorder()
        recorder.go()
        flat = recorder.flat()
        refusal = next(i for i, line in enumerate(flat) if "helm template" in line)
        install = next(i for i, line in enumerate(flat) if line.startswith("helm install"))
        self.assertLess(refusal, install)

    def test_a_pass_that_did_not_happen_fails_the_run(self) -> None:
        self.assertEqual(Recorder(phase="Failed").go(), 1)

    def test_a_failing_command_prints_a_diagnosis_and_deletes_the_cluster(self) -> None:
        recorder = Recorder(failing="install")
        self.assertEqual(recorder.go(), 1)
        flat = recorder.flat()
        self.assertTrue(any("describe pods" in line for line in flat))
        self.assertTrue(flat[-1].startswith("docker rm --force --volumes c1"))

    def test_the_kubeconfig_names_the_published_port(self) -> None:
        recorder = Recorder()
        recorder.go()
        (text,) = recorder.written.values()
        self.assertIn("https://127.0.0.1:40000", text)

    def test_the_phone_line_is_looked_for_after_the_value_is_emptied(self) -> None:
        recorder = Recorder()
        recorder.go()
        flat = recorder.flat()
        emptied = next(i for i, line in enumerate(flat) if "operator.phone=" in line)
        looked = next(i for i, line in enumerate(flat) if "grep -q 'Telefon:'" in line)
        self.assertLess(emptied, looked)


if __name__ == "__main__":
    unittest.main()
