"""Offline rollout contracts. No real Git operations or adapter checkouts."""

import contextlib
import io
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import rollout

POINTER = f"""{rollout.START}
## Part of the DCC Buddy host matrix

**dcc-mcp-nuke** — Foundry Nuke adapter for DCC Buddy.

[Core](https://github.com/dcc-mcp/dcc-mcp-core/blob/abc123/catalog.yml)
{rollout.END}"""
OLD = POINTER.replace("DCC Buddy", "DCC-MCP")
BANNER = """<p align="center">
  <img src="docs/assets/dcc-mcp-nuke.svg" alt="DCC-MCP · NUKE" width="600">
</p>"""
COMMANDS = """```powershell
dccmcp list
codex plugin add dcc-mcp@dcc-mcp
echo "DCC-MCP Agent Skill"
```
"""
README = f"""# dcc-mcp-nuke

{BANNER}

Install the official DCC-MCP Agent Skill.

{COMMANDS}
{OLD}

## Details

DCC-MCP tools use `DCC_MCP_URL` and `dcc-mcp-nuke`.
[Download](https://example.org/DCC-MCP/releases/abc123)
"""


class RolloutTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.readme = self.root / "README.md"
        self.legacy = self.root / "docs/assets/dcc-mcp-nuke.svg"
        self.legacy.parent.mkdir(parents=True)
        self.legacy.write_bytes(b"existing")
        self.readme.write_bytes(README.replace("\n", "\r\n").encode())
        self.origin = "git@github.com:dcc-mcp/dcc-mcp-nuke.git"
        self.status = ""
        self.args = ["--repo-root", str(self.root), "--type", "nuke"]
        git = patch.object(rollout, "git", side_effect=self.fake_git)
        git.start()
        self.addCleanup(git.stop)
        env = patch.dict(
            os.environ, {k: "" for k in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR")}
        )
        env.start()
        self.addCleanup(env.stop)

    def fake_git(self, root, command, *args):
        if command == "rev-parse":
            self.assertEqual(args, ("--show-toplevel",))
            return str(self.root)
        if command == "status":
            self.assertIn("--untracked-files=all", args)
            return self.status
        if command == "config":
            self.assertEqual(args, ("--get", "remote.origin.url"))
            return self.origin
        if command == "ls-files":
            return "H " + args[-1] if (root / args[-1]).exists() else ""
        self.fail("unexpected Git operation " + command)

    def invoke(self, args):
        output = io.StringIO()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            self.assertEqual(rollout.main(args), 0)
        return output.getvalue()

    def snapshot(self):
        return {p.relative_to(self.root): p.read_bytes() for p in self.root.rglob("*") if p.is_file()}

    def test_preview_is_the_default_and_root_is_required(self):
        before = self.snapshot()
        for extra in [[], ["--dry-run"]]:
            output = self.invoke(self.args + extra)
            self.assertIn("DRY RUN", output)
            self.assertIn("DCC Buddy for Nuke", output)
            self.assertEqual(before, self.snapshot())
        with self.assertRaises(SystemExit):
            self.invoke(["--type", "nuke"])

    def test_write_preserves_existing_ids_pins_code_and_crlf_and_is_idempotent(self):
        with patch("sys.stdin", io.StringIO(POINTER)):
            self.invoke(self.args + ["--pointer", "-", "--write"])
        raw = self.readme.read_bytes()
        self.assertNotIn(b"\n", raw.replace(b"\r\n", b""))
        text = self.readme.read_text(encoding="utf-8")
        for value in (
            COMMANDS,
            POINTER,
            "DCC Buddy tools use `DCC_MCP_URL` and `dcc-mcp-nuke`.",
            "https://example.org/DCC-MCP/releases/abc123",
            "DCC Buddy Agent Skill.",
            'src="docs/assets/dcc-mcp-nuke.svg"',
            'srcset="docs/assets/dcc-buddy-nuke-dark.svg"',
        ):
            self.assertIn(value, text)
        self.assertEqual(text.count("<picture>"), 1)
        self.assertEqual(self.legacy.read_bytes(), (rollout.ART / "nuke/lockup-light.svg").read_bytes())
        self.assertEqual(rollout.plan(self.root, "nuke", POINTER), [])

    def test_without_pointer_keeps_the_existing_block(self):
        self.invoke(self.args + ["--write"])
        self.assertIn(OLD, self.readme.read_text(encoding="utf-8"))

    def test_dirty_nested_and_wrong_repositories_are_refused(self):
        before = self.snapshot()
        for status in (" M README.md", "A  index", "?? untracked"):
            self.status = status
            with self.assertRaisesRegex(ValueError, "clean"):
                rollout.plan(self.root, "nuke", None)
        self.status = ""
        with self.assertRaisesRegex(ValueError, "root"):
            rollout.plan(self.legacy.parent, "nuke", None)
        for remote in (
            "https://github.com/elsewhere/dcc-mcp-nuke.git",
            "https://github.com/dcc-mcp/dcc-mcp-maya.git",
        ):
            self.origin = remote
            with self.assertRaisesRegex(ValueError, "origin"):
                rollout.plan(self.root, "nuke", None)
        self.assertEqual(before, self.snapshot())

    def test_aliases_and_multi_adapter_routes(self):
        self.origin = "https://github.com/dcc-mcp/dcc-mcp-roblox-studio.git"
        self.readme.write_bytes(b"# dcc-mcp-roblox-studio\n\n## Usage\n")
        plan = rollout.plan(self.root, "roblox", None)
        self.assertEqual(plan, rollout.plan(self.root, "roblox-studio", None))
        self.assertIn(b"for Roblox Studio", plan[-1].updated)
        self.origin = "https://github.com/dcc-mcp/dcc-mcp-epic.git"
        with self.assertRaisesRegex(ValueError, "origin"):
            rollout.plan(self.root, "unreal", None)

    def test_bad_pointer_and_changed_pins_block_every_write(self):
        before = self.snapshot()
        for changed in (
            POINTER.replace("dcc-mcp-nuke", "dcc-mcp-maya"),
            POINTER + POINTER,
            POINTER.replace("abc123", "main"),
            "",
        ):
            with patch("sys.stdin", io.StringIO(changed)), self.assertRaises(SystemExit):
                self.invoke(self.args + ["--pointer", "-", "--write"])
        self.assertEqual(before, self.snapshot())

    def test_bad_hash_is_detected_before_writing(self):
        before = self.snapshot()
        read = Path.read_bytes

        def tamper(path):
            return b"modified" if path == rollout.ART / "nuke/icon-dark.svg" else read(path)

        with patch.object(Path, "read_bytes", tamper), self.assertRaisesRegex(ValueError, "SHA-256"):
            rollout.plan(self.root, "nuke", None)
        self.assertEqual(before, self.snapshot())

    def test_preview_reaches_every_catalog_key_and_preserves_package_spelling(self):
        catalog = json.loads((rollout.ART / "catalog.json").read_bytes())
        for row in catalog["dcc_types"]:
            key = row["dcc_type"]
            with self.subTest(key=key):
                adapter = next(a for a in row["adapters"] if key != "unreal" or a["name"] == "dcc-mcp-unreal")
                self.origin = adapter["url"] + ".git"
                self.readme.write_text(f"# {adapter['name']}\n\n`{adapter['name']}`\n", encoding="utf-8")
                before = self.snapshot()
                changes = rollout.plan(self.root, key, None)
                self.assertEqual(changes[-1].path, "README.md")
                self.assertIn(f"`{adapter['name']}`".encode(), changes[-1].updated)
                self.assertEqual(before, self.snapshot())

    def test_prose_changes_leave_examples_links_and_http_body_alone(self):
        literal = (
            "`run DCC-MCP now` DCC_MCP_PATH dcc-mcp-cli per-DCC MCP HTTP body\n"
            "[guide](docs/DCC-MCP/reference)\n"
            "~~~sh\necho DCC-MCP\n~~~\n"
            "    echo DCC-MCP\n"
        )
        self.assertEqual(rollout.rename_prose(literal + "Use DCC-MCP."), literal + "Use DCC Buddy.")

    def test_dirty_after_planning_prevents_writes(self):
        changes = rollout.plan(self.root, "nuke", None)
        self.readme.write_bytes(b"concurrent work\n")
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "changed"):
            rollout.apply(self.root, changes)
        self.assertEqual(before, self.snapshot())

    def test_linked_asset_is_never_overwritten(self):
        os.link(self.legacy, self.root / "other")
        with self.assertRaisesRegex(ValueError, "ordinary tracked file"):
            rollout.plan(self.root, "nuke", None)

    def test_unrecognized_banner_is_preserved(self):
        self.readme.write_bytes(
            README.replace("docs/assets/dcc-mcp-nuke.svg", "https://example.org/abc123/banner.svg").encode()
        )
        before = self.snapshot()
        with self.assertRaises(SystemExit):
            self.invoke(self.args + ["--write"])
        self.assertEqual(before, self.snapshot())


if __name__ == "__main__":
    unittest.main()
