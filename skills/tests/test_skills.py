"""Offline tests for portable Studio bundles and their checked-in sources."""

from __future__ import annotations

import base64
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT.parent / "studio"
BRAND = ROOT / "dcc-brand-lockup"
PROFILES = {"classic", "fold", "chick"}
SPECIALISTS = {"model", "rig", "skin", "anim", "param", "lookdev", "code"}


def load(path):
    return json.loads(path.read_bytes())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class PortableIdentity(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.bundle = shutil.copytree(BRAND, self.root / "detached skill")
        self.out = self.root / "new folder/result.svg"

    def render(self, *args, ok=True):
        run = subprocess.run(
            [sys.executable, "-B", self.bundle / "scripts/make_lockup.py",
             "--out", self.out, *args],
            cwd=self.root, capture_output=True,
        )
        self.assertEqual(run.returncode == 0, ok, run.stderr)
        return run

    def test_all_host_and_theme_pairs_are_exact_copies(self):
        for host in ("maya", "blender"):
            for theme in ("light", "dark"):
                with self.subTest(host=host, theme=theme):
                    self.render("--type", host, "--theme", theme)
                    source = STUDIO / "adapters" / host / f"lockup-{theme}.svg"
                    self.assertEqual(source.read_bytes(), self.out.read_bytes())
                    doc = ET.parse(self.out)
                    self.assertEqual(doc.findtext("{*}title"), f"DCC Buddy for {host.title()}")
                    self.assertIsNotNone(doc.find(f".//*[@data-workflow='{host}']"))
                    self.assertIsNone(doc.find(".//*[@data-host-icon]"))
                    self.assertIsNone(doc.find(".//{*}image"))
                    master = STUDIO / "brand/buddy" / f"lockup-{theme}.svg"
                    self.assertIn(master.read_bytes().strip(), self.out.read_bytes())

    def test_compact_cards_workflows_icons_and_product_master(self):
        for theme in ("light", "dark"):
            self.render("--type", "dcc-buddy", "--theme", theme)
            master = STUDIO / "brand/buddy" / f"lockup-{theme}.svg"
            self.assertEqual(self.out.read_bytes(), master.read_bytes())
            for host in ("maya", "blender"):
                for variant in ("compact", "workflow", "icon"):
                    self.render("--type", host, "--theme", theme, "--variant", variant)
                    art = STUDIO / "adapters" / host / f"{variant}-{theme}.svg"
                    self.assertEqual(self.out.read_bytes(), art.read_bytes())
        self.render("--type", "dcc-buddy", "--variant", "workflow", ok=False)
        self.render("--type", "maya", "--require-host", "--variant", "icon", ok=False)

    def test_unsupported_slugs_and_missing_assets_preserve_prior_output(self):
        self.render("--type", "maya", "--require-host")
        prior = self.out.read_bytes()
        for host in ("unknown", "maya-rig", "../maya", "Maya", "maya--rig"):
            self.render("--type", host, ok=False)
        self.render("--type", "unknown", "--require-host", ok=False)
        (self.bundle / "assets/adapters/maya/lockup-light.svg").unlink()
        self.render("--type", "maya", ok=False)
        self.assertEqual(prior, self.out.read_bytes())

    def test_digest_mismatch_never_falls_back_to_legacy(self):
        asset = self.bundle / "assets/adapters/maya/lockup-light.svg"
        asset.write_bytes(asset.read_bytes() + b" ")
        (self.bundle / "scripts/legacy_lockup.py").write_text(
            "raise SystemExit(0)", encoding="utf-8"
        )
        run = self.render("--type", "maya", ok=False)
        self.assertIn(b"SHA-256", run.stderr)
        self.assertFalse(self.out.exists())

    def test_archival_request_retains_approved_bytes(self):
        png = STUDIO / "brand/buddy/app-16.png"
        self.render("--type", "maya", "--approved-raster", png)
        image = ET.parse(self.out).find(".//{*}image")
        self.assertEqual(image.get("data-approved-raster"), "true")
        uri = image.get("{http://www.w3.org/1999/xlink}href")
        self.assertEqual(base64.b64decode(uri.split(",")[1]), png.read_bytes())
        self.render("--type", "maya", "--approved-raster", BRAND / "SKILL.md", ok=False)


class StudioInputs(unittest.TestCase):
    def test_pinned_sources_and_embedded_guidance_are_current(self):
        subprocess.run([sys.executable, "-B", ROOT / "prepare.py"], check=True)
        manifest = load(BRAND / "assets/studio.json")
        system = load(STUDIO / "system.json")
        self.assertEqual(manifest["version"], system["version"])
        self.assertEqual(manifest["status"], system["status"])
        for path, expected in manifest["sha256"].items():
            self.assertEqual(digest(STUDIO / path), expected, path)

    def test_bundle_links_do_not_require_a_sibling_or_installed_skill(self):
        for bundle in ROOT.glob("dcc-*"):
            for doc in bundle.rglob("*.md"):
                for link in re.findall(r"\]\(([^)#]+)(?:#[^)]*)?\)", doc.read_text("utf-8")):
                    if "://" in link:
                        continue
                    target = (doc.parent / link).resolve()
                    self.assertTrue(target.is_relative_to(bundle), link)
                    self.assertTrue(target.is_file(), link)

    def test_portrait_stems_and_skin_roles_are_distinct(self):
        system = load(STUDIO / "system.json")
        self.assertEqual(set(system["profiles"]), PROFILES | SPECIALISTS)
        self.assertEqual(set(system["roles"]), SPECIALISTS | {"lead"})
        self.assertEqual(set(system["statusArt"].values()), {"idle", "look", "work", "happy", "warn"})
        for key, profile in system["profiles"].items():
            skin = load(STUDIO / profile["skin"])
            self.assertFalse(skin["sprites"]["flip_with_gaze"])
            if key in SPECIALISTS:
                self.assertEqual(profile["role"], key)
                continue
            portrait = load(STUDIO / "portraits" / f"{key}.json")
            poses = portrait["poses"]
            self.assertEqual(set(poses), {
                "idle", "thinking", "searching", "executing", "waiting",
                "success", "failed", "speaking", "blink"
            })
            self.assertEqual(poses["idle"]["image"], key)
            for state, pose in poses.items():
                stem = key if state == "idle" else f"{key}-{state}"
                self.assertEqual(pose["image"], stem)
                self.assertTrue((STUDIO / "portraits" / f"{stem}.webp").is_file())

    def test_specialist_review_preserves_existing_roles_and_skin_identity(self):
        system = load(STUDIO / "system.json")
        review = load(STUDIO / "specialists/review.json")
        self.assertEqual(review["product"], "DCC Buddy")
        self.assertEqual(review["parentVersion"], system["version"])
        self.assertEqual({p["role"] for p in review["profiles"]}, SPECIALISTS)
        self.assertEqual(len(review["profiles"]), len(SPECIALISTS))
        self.assertEqual(set(review["states"]), set(system["statusArt"].values()))
        for variant in review["profiles"]:
            key = variant["role"]
            parent = STUDIO / variant["parent"]
            candidate = STUDIO / "specialists" / variant["candidate"]
            prior = load(parent)
            skin = load(candidate)
            self.assertEqual(skin["id"], prior["id"])
            self.assertEqual(skin["schema"], prior["schema"])
            self.assertEqual(skin["id"], "dcc-mcp." + system["profiles"][key]["id"])
            self.assertFalse(skin["sprites"]["flip_with_gaze"])
            for state in review["states"]:
                graphic = candidate.parent / skin["sprites"][state]
                self.assertEqual(graphic.parent, candidate.parent)
                self.assertTrue(graphic.is_file(), graphic)

    def test_product_and_semantic_theme_guidance_matches_studio(self):
        system = load(STUDIO / "system.json")
        for key in ("desktop", "buddy"):
            self.assertEqual(system["products"][key], "DCC Buddy")
        self.assertEqual(system["products"]["family"], "DCC-MCP")
        css = (STUDIO / "ui/tokens.css").read_text("utf-8")
        for theme, values in system["theme"].items():
            rules = css.split(f'[data-dcc-theme="{theme}"] {{', 1)[1].split("}", 1)[0]
            for key, color in values.items():
                name = re.sub("[A-Z]", lambda m: "-" + m.group().lower(), key)
                self.assertIn(f"--dcc-{name}: {color}", rules)
        self.assertEqual(system["motion"]["reducedMs"], 0)
        self.assertGreaterEqual(system["layout"]["target"], 44)


if __name__ == "__main__":
    unittest.main()
