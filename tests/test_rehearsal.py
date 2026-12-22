"""Exercise the release checks against the exact archives used by CI consumers."""

import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from scripts.rehearse import candidate, rehearse, version_key


class Rehearsal(unittest.TestCase):
    def setUp(self):
        self.root = Path(os.environ["REHEARSAL_INPUTS"])
        self.revision = os.environ["GITHUB_SHA"]
        self.run = os.environ["GITHUB_RUN_ID"]
        self.attempt = os.environ["GITHUB_RUN_ATTEMPT"]
        self.registry = {}
        for owner in ("core", "react", "python"):
            record = json.loads(Path(f"coverage/{owner}.json").read_bytes())
            name = record["info"]["name"] if owner == "python" else record["name"]
            self.registry[name] = record
        self.tags = Path("coverage/tags.txt").read_text().splitlines()

    def check(self, attempt):
        return rehearse(self.root, self.revision, self.run, attempt, self.registry, self.tags)

    def test_candidate_receipt(self):
        receipt = self.check(self.attempt)
        self.assertIs(receipt["publish"], False)
        self.assertEqual(len(receipt["packages"]), 3)
        self.assertEqual(sum(len(p["files"]) for p in receipt["packages"]), 4)
        for pkg in receipt["packages"]:
            registry = self.registry[pkg["name"]]
            args = (pkg, {pkg["name"]: pkg["files"]}, pkg["previous"], registry)
            with self.assertRaisesRegex(ValueError, "Existing release tag"):
                candidate(*args, [pkg["tag"]])
            with self.assertRaisesRegex(ValueError, "baseline mismatch"):
                candidate(*args[:2], dict(pkg["previous"], integrity="bad", files={}), registry, [])
            key = "versions" if "versions" in registry else "releases"
            advanced = {**registry, key: {**registry[key], "999.0.0": {}}}
            with self.assertRaisesRegex(ValueError, "Refresh the reviewed release baseline"):
                candidate(*args[:3], advanced, [])
        Path("coverage/rehearsal.json").write_text(json.dumps(receipt, indent=2) + "\n")

    def test_prereleases_keep_stable_baselines(self):
        for pkg in self.check(self.attempt)["packages"]:
            registry = self.registry[pkg["name"]]
            args = ({pkg["name"]: pkg["files"]}, pkg["previous"], registry, [])
            if pkg["name"].startswith("@signalsafe/"):
                for channel in ("alpha", "beta", "next", "rc"):
                    preview = dict(pkg, version=f"999.0.0-{channel}.1")
                    self.assertEqual(candidate(preview, *args)["status"], "unpublished")
                regression = dict(pkg, version=pkg["previous"]["version"] + "-beta.1")
                with self.assertRaisesRegex(ValueError, "Version regression"):
                    candidate(regression, *args)
                invalid_suffixes = ("alpha.01", "alpha.1\uff12")
            else:
                invalid_suffixes = ("alpha.1",)
            for suffix in invalid_suffixes:
                invalid = dict(pkg, version="999.0.0-" + suffix)
                with self.assertRaisesRegex(ValueError, "Invalid npm prerelease"):
                    candidate(invalid, *args)

    def test_ascii_release_identifiers(self):
        with self.assertRaisesRegex(ValueError, "Invalid run identity"):
            self.check("1\uff12")
        with self.assertRaisesRegex(ValueError, "Expected stable version"):
            version_key("1.0.\uff12")

    def test_stale_attempt_and_revision(self):
        with self.assertRaisesRegex(ValueError, "stale artifacts"):
            self.check(str(int(self.attempt) + 1))
        with self.assertRaisesRegex(ValueError, "Stale producer"):
            rehearse(self.root, "f" * 40, self.run, self.attempt, self.registry, self.tags)

    def test_candidate_corruption(self):
        with tempfile.TemporaryDirectory() as temporary:
            self.root = shutil.copytree(self.root, Path(temporary) / "copies")
            for ext in ("*.tgz", "*.whl", "*.tar.gz"):
                for archive in self.root.glob("*/" + ext):
                    with self.subTest(archive=archive.name):
                        original = archive.read_bytes()
                        archive.write_bytes(original + b"changed")
                        with self.assertRaisesRegex(ValueError, "integrity mismatch"):
                            self.check(self.attempt)
                        archive.write_bytes(original)
