"""Run with python -m unittest discover -s tests from the repo root."""
import re
import subprocess
import unittest
from pathlib import Path


def render(*args):
    return subprocess.run(
        ["helm", "template", "demo", "charts/kuberl", *args],
        text=True, capture_output=True
    )


class DemoContract(unittest.TestCase):
    def test_modes(self):
        for mode in (None, "observe", "fixed", "adaptive"):
            with self.subTest(mode=mode):
                result = render("--set", "mode=" + mode) if mode else render()
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn('resourceNames: [demo-api]', result.stdout)
                expected = '["get", "patch"]' if mode in ("fixed", "adaptive") else '["get"]'
                self.assertEqual(re.findall(r"verbs: (.+)", result.stdout), [expected])

    def test_future_objectives_cannot_be_silently_ignored(self):
        result = render("--set", "objectives.latency.p95=300ms")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("objectives", result.stderr)

    def test_local_links(self):
        for doc in Path(".").rglob("*.md"):
            if ".local" in doc.parts:
                continue
            for link in re.findall(r"\]\(([^)]+)\)", doc.read_text(encoding="utf-8")):
                if "://" not in link:
                    path = doc.parent / link.split("#")[0]
                    self.assertTrue(path.exists(), f"{doc}: {link}")
