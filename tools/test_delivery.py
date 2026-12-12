"""Offline delivery checks. Optionally set DCC_BUDDY_SHOWCASE and
DCC_BUDDY_SANITIZED to check the exact local 08 inputs without launching Blender.
"""

from __future__ import annotations

import io
import json
import os
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from zipfile import ZipFile

if __package__:
    from . import delivery as kits
    from . import sanitize_theatre as theatre
else:
    import delivery as kits
    import sanitize_theatre as theatre


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.assets = {"studio/art/hero.png": b"one", "studio/art/page.md": b"[Image](hero.png)"}
        for p, data in self.assets.items():
            self.put(p, data)
        self.ledger = self.put("review.sha256", kits.checksums(self.assets))

    def put(self, name, data):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return path

    def test_standalone_inventory_never_walks_the_checkout(self):
        for rel in ("secret.png", ".godot/cache.png", "file.blend1", ".env", "__pycache__/x.pyc"):
            self.put("studio/art/" + rel, b"unreviewed")
        with patch.object(kits, "git", side_effect=AssertionError("Unexpected Git dependency")):
            sources = kits.Sources(self.root, self.ledger)
            self.assertEqual(sources.select(["studio/art/"]), self.assets)
            with self.assertRaisesRegex(ValueError, "not tracked"):
                sources.get("studio/art/secret.png")

    def test_only_the_reviewed_houdini_model_is_admitted(self):
        model = "studio/production/houdini/models/voxy_classic_model.bgeo.sc"
        other = "studio/production/houdini/models/unchecked.bgeo.sc"
        for name in (model, other):
            self.put(name, b"geometry")
        manifest = kits.checksums({model: b"geometry", other: b"geometry"})
        sources = kits.Sources(self.root, self.put("review.sha256", manifest))
        self.assertEqual(sources.select([model]), {model: b"geometry"})
        with self.assertRaisesRegex(ValueError, "Unexpected Studio member"):
            sources.select([other])
        self.put(model, b"changed")
        with self.assertRaisesRegex(ValueError, "mismatch"):
            sources.select([model])

    def test_git_supplements_the_studio_ledger_without_importing_untracked_neighbors(self):
        self.put("studio.sha256", kits.checksums({"art/hero.png": b"one"}))
        self.put("studio/art/other.png", b"other")
        entries = (
            b"100644 123 0\tstudio/art/page.md\0"
            b"120000 456 0\tstudio/art/linked.png\0"
            b"100644 789 2\tstudio/art/conflicted.png\0"
        )
        with patch.object(kits, "git", side_effect=[os.fsencode(self.root), entries]):
            sources = kits.Sources(self.root)
        self.assertEqual(sources.select(["studio/art/"]), self.assets)
        self.put("studio/art/hero.png", b"different")
        with self.assertRaisesRegex(ValueError, "ledger mismatch"):
            sources.get("studio/art/hero.png")

    def test_changed_or_missing_sources_are_rejected(self):
        sources = kits.Sources(self.root, self.ledger)
        self.put("studio/art/hero.png", b"changed")
        with self.assertRaisesRegex(ValueError, "ledger mismatch"):
            sources.select(["studio/art/"])
        (self.root / "studio/art/page.md").unlink()
        with self.assertRaises(FileNotFoundError):
            sources.get("studio/art/page.md")

    def test_ledger_rejects_aliases_unsafe_paths_and_bad_digests(self):
        for rel in (
            "../escape.png",
            "/abs.png",
            "d:/bad.png",
            r"two\paths",
            "a//b",
            "a/./b",
            "a/../b",
            "a/file:stream",
            "aux.txt",
            "name.",
        ):
            with self.subTest(path=rel), self.assertRaises(ValueError):
                kits.read_ledger(kits.checksums({rel: b"x"}))
        for bad in (
            b"",
            b"xx *broken",
            kits.checksums({"A": b"x", "a": b"y"}),
            kits.checksums(self.assets) * 2,
        ):
            with self.assertRaises(ValueError):
                kits.read_ledger(bad)

    def test_even_listed_caches_and_temp_files_fail_closed(self):
        for p in (".godot/state.png", "test.blend1", "temp/report.png", "cache.pyc", "logo.tmp.png"):
            name = "studio/art/" + p
            self.put(name, b"test")
            self.ledger.write_bytes(kits.checksums({name: b"test"}))
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, "Unexpected Studio"):
                kits.Sources(self.root, self.ledger).select(["studio/art/"])

    def test_symlink_is_never_followed(self):
        target = self.root / "studio/art/hero.png"
        link = self.root / "studio/art/link.png"
        try:
            link.symlink_to(target)
        except OSError as error:
            self.skipTest(str(error))
        with self.assertRaises(ValueError):
            kits.checked_bytes(self.root, "studio/art/link.png")

    def test_links_preserve_relative_images_directories_and_remote_urls(self):
        items = {
            "studio/a/guide.md": (
                b"![Photo](../b/item%201.png) [Files](../b/) [Web](https://example.org) "
                b"[Source](../../tools/build.py) [Heading](#notes)"
            ),
            "studio/b/item 1.png": b"pixel",
        }
        changed = kits.portable_docs(items, source_docs={"studio/a/guide.md"})
        self.assertEqual(changed, ["studio/a/guide.md"])
        text = items["studio/a/guide.md"]
        self.assertIn(b"full Artwork source `tools/build.py`", text)
        self.assertIn(b"![Photo](../b/item%201.png)", text)
        self.assertIn(b"[Files](../b/)", text)
        self.assertIn(b"[Web](https://example.org)", text)
        self.assertEqual(kits.portable_docs(items, source_docs=set()), [])
        with self.assertRaisesRegex(ValueError, "Unresolved"):
            kits.portable_docs(
                {"studio/a/guide.md": b"[missing](absent.png)"}, source_docs={"studio/a/guide.md"}
            )
        for link in ("absent.png", "../outside.md", "%2e%2e/escape", "file:///local"):
            with self.subTest(link=link), self.assertRaises(ValueError):
                kits.portable_docs({"README.md": f"[file]({link})".encode()}, source_docs=set())

    def test_every_member_except_the_ledger_is_hashed_deterministically(self):
        first = {"NOTICES.md": b"review only", **self.assets}
        for name, order in [("A", first.items()), ("B", reversed(first.items()))]:
            dest = self.root / name / "kit.zip"
            dest.parent.mkdir()
            with redirect_stdout(io.StringIO()):
                kits.archive(
                    dest, dict(order), source_docs=set(), source="Test", start="[Read](studio/art/page.md)"
                )
            with ZipFile(dest) as z:
                members = {n: z.read(n) for n in z.namelist()}
                self.assertEqual(
                    members["SHA256SUMS"],
                    kits.checksums({k: v for k, v in members.items() if k != "SHA256SUMS"}),
                )
                self.assertIn(b"[Notices](NOTICES.md)", members["KIT.md"])
                self.assertEqual(kits.portable_docs(members, source_docs=set()), [])
        self.assertEqual((self.root / "A/kit.zip").read_bytes(), (self.root / "B/kit.zip").read_bytes())

    def test_missing_notices_cannot_create_a_kit(self):
        with self.assertRaisesRegex(ValueError, "notices"):
            kits.archive(self.root / "bad.zip", self.assets.copy(), source_docs=set(), source="", start="")

    def test_private_text_and_blender_fields_are_rejected(self):
        path = "D:" + "/Users/" + "example-name/Documents"
        for blob in (path.encode(), path.encode("utf-16le"), b"/home/test/project"):
            self.assertGreater(theatre.private_counts(blob)["private_paths"], 0)
        self.assertEqual(theatre.private_counts(b"EXAMPLE-NAME", b"example-name")["owner_identifiers"], 1)
        for name, blob in [
            ("raw.blend", b"BLENDER" + path.encode()),
            ("compressed.blend", b"opaque"),
            ("note.md", path.encode()),
        ]:
            with self.subTest(name=name), self.assertRaises(ValueError):
                kits.archive(
                    self.root / (name + ".zip"),
                    {"NOTICES.md": b"review", name: blob},
                    source_docs=set(),
                    source="",
                    start="",
                )

    def test_wrong_master_and_unverified_receipt_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Unknown master"):
            theatre.scrub(b"unrelated")
        with self.assertRaises(ValueError):
            theatre.validate_clean(b"BLENDER", theatre.expected_receipt())
        with patch.object(theatre, "CLEAN_SHA", kits.digest(b"BLENDER")), self.assertRaises(ValueError):
            theatre.validate_clean(b"BLENDER", {**theatre.expected_receipt(), "reopened": False})

    def test_failed_delivery_leaves_previous_archive_and_reserved_numbers_intact(self):
        output = self.root / "kits"
        files = ("01-WeChat.zip", "09-Maya.zip", "10-Film.zip", kits.ALL)
        for name in files:
            self.put("kits/" + name, b"previous")
        sources = kits.Sources(self.root, self.ledger)
        with self.assertRaises(ValueError):
            kits.build(sources, output)
        self.assertEqual(
            {f.name: f.read_bytes() for f in output.iterdir()}, dict.fromkeys(files, b"previous")
        )

    @unittest.skipUnless(
        os.getenv("DCC_BUDDY_SHOWCASE") and os.getenv("DCC_BUDDY_SANITIZED"),
        "Local Showcase and reopened copy not supplied",
    )
    def test_pinned_theatre_and_reopened_copy(self):
        project = Path(os.environ["DCC_BUDDY_SHOWCASE"])
        sanitized = Path(os.environ["DCC_BUDDY_SANITIZED"])
        members, _ = kits.theatre_files(project, sanitized)
        wanted = {row["path"] for row in json.loads(members["manifest.json"])["files"]}
        self.assertEqual(
            set(members),
            wanted
            | {
                "manifest.json",
                "LICENSE",
                "build/theatre.blend",
                "build/theatre.sanitization.json",
            },
        )
        # The ignored local .blend can belong to a different project revision.
        manifest = kits.digest(members["manifest.json"])
        self.assertIn(manifest, (kits.R4_CASE_MANIFEST, kits.CASE_MANIFEST))
        expected = (
            theatre.R4_CLEAN_SHA
            if manifest == kits.R4_CASE_MANIFEST
            else theatre.CLEAN_SHA
        )
        self.assertEqual(kits.digest(members["build/theatre.blend"]), expected)
        self.assertTrue(all(".godot" not in Path(name).parts for name in members))
        self.assertEqual(kits.portable_docs(members, source_docs=set()), [])
        with patch.object(kits, "git", wraps=kits.git) as local:
            local.side_effect = [b"0" * 40, b""]
            with self.assertRaisesRegex(ValueError, "Missing tracked"):
                kits.theatre_files(project, sanitized)


if __name__ == "__main__":
    unittest.main()
