#!/usr/bin/env python3
"""Prepare one DCC Buddy adapter README and local SVGs. Python 3.10+, standard library.

    python tools/adapters/rollout.py --repo-root ../dcc-mcp-nuke --type nuke
    python ../dcc-mcp-core/scripts/generate_adapter_pointer.py render --adapter dcc-mcp-nuke |
        python tools/adapters/rollout.py --repo-root ../dcc-mcp-nuke --type nuke --pointer -

Default: show a plan. Repeat with --write to change working files only. Supply
--pointer FILE (or - for stdin) for Core's generated block. Without it the
block is left to Core. No network, Git writes, package edits or pin updates.
Review product-specific docs, translations and packaging separately.
"""

from __future__ import annotations

import argparse
import difflib
import hashlib
import html
import json
import os
import re
import stat
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory

ART = Path(__file__).resolve().parents[2] / "studio" / "adapters"
START = "<!-- dcc-mcp-coverage-pointer:start -->"
END = "<!-- dcc-mcp-coverage-pointer:end -->"
AGENT_END = "<!-- dcc-mcp-agent-quickstart:end -->"
BANNER = re.compile(
    r'<p align="center">[ \t]*\n(?:[ \t]*<source [^>\n]*>\s*|[ \t]*<picture>\s*)*'
    r'[ \t]*<img src="(?P<src>docs/assets/[-\w.]+\.svg)"[^>\n]*>\s*(?:</picture>\s*)?</p>'
)
PROTECTED = re.compile(
    rf"{re.escape(START)}.*?{re.escape(END)}"
    r"|^[ \t]*(?P<fence>`{3,}|~{3,})[^\n]*\n.*?(?:^[ \t]*(?P=fence)[ \t]*$|\Z)"
    r"|<!--.*?-->|<[^>\n]+>|`+[^`\n]*`+|https?://[^\s)]+|\]\([^\n)]*\)|^(?:    |\t)[^\n]*$",
    re.MULTILINE | re.DOTALL,
)
DISPLAY_NAME = re.compile(r"(?<![\w./#@-])DCC(?:[ -]MCP| Body)(?![\w/-])")


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def git(root: Path, *args: str) -> str:
    # No index refresh, external filesystem monitor, hooks, fetches or writes.
    result = subprocess.run(
        ["git", "--no-optional-locks", "-c", "core.fsmonitor=false", "-C", str(root), *args],
        capture_output=True,
        check=False,
        encoding="utf-8",
        errors="replace",
        timeout=30,
        env={**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_TERMINAL_PROMPT": "0"},
    )
    if result.returncode:
        raise ValueError(f"cannot verify the checkout with git {args[0]}")
    return result.stdout.rstrip("\r\n")


def clean_checkout(root: Path) -> str:
    if any(os.getenv(key) for key in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR")):
        raise ValueError("unset Git repository overrides before selecting a checkout")
    if not root.is_dir() or Path(git(root, "rev-parse", "--show-toplevel")).resolve() != root:
        raise ValueError("--repo-root must be the checkout root")
    if git(root, "status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignore-submodules=none"):
        raise ValueError("checkout must be clean, including staged and untracked files")
    remote = git(root, "config", "--get", "remote.origin.url")
    match = re.fullmatch(
        r"(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)dcc-mcp/([-\w.]+?)(?:\.git)?/?",
        remote,
        re.IGNORECASE,
    )
    if not match:
        raise ValueError("expected an official dcc-mcp GitHub origin")
    return match[1].lower()


def verified(path: Path, expected: str) -> bytes:
    data = path.read_bytes()
    if sha(data) != expected:
        raise ValueError(f"SHA-256 mismatch for {path.name}")
    return data


def read_target(root: Path, rel: str) -> bytes | None:
    path = root / rel
    if path.resolve() != path or path.is_symlink() or not path.is_relative_to(root):
        raise ValueError(f"unsafe target {rel}")
    tracked = git(root, "ls-files", "-v", "--", rel)
    if not path.exists() and not tracked:
        return None
    if tracked != f"H {rel}" or not path.is_file() or path.stat().st_nlink != 1:
        raise ValueError(f"expected an ordinary tracked file at {rel}")
    return path.read_bytes()


def rename_prose(text: str) -> str:
    """Leave code, link targets, markup and Core's generated block byte-for-byte intact."""
    parts = []
    start = 0
    for match in PROTECTED.finditer(text):
        parts.extend((DISPLAY_NAME.sub("DCC Buddy", text[start : match.start()]), match[0]))
        start = match.end()
    parts.append(DISPLAY_NAME.sub("DCC Buddy", text[start:]))
    return "".join(parts)


def with_pointer(text: str, supplied: str | None, package: str) -> str:
    if text.count(START) != text.count(END) or text.count(START) > 1 or text.find(START) > text.find(END):
        raise ValueError("invalid coverage markers")
    if supplied is None:
        return text
    block = supplied.strip().replace("\r\n", "\n")
    if not (
        block.startswith(START)
        and block.endswith(END)
        and block.count(START) == block.count(END) == 1
        and f"**{package}**" in block
        and "## Part of the DCC Buddy host matrix" in block
    ):
        raise ValueError("expected one DCC Buddy pointer rendered by Core for this adapter")
    if START in text:
        head, tail = text.split(START)
        old, tail = tail.split(END)
        if re.findall(r"https?://[^\s)]+", old) != re.findall(r"https?://[^\s)]+", block):
            raise ValueError("existing coverage links differ; review the pins separately")
        return head + block + tail
    pos = text.index(AGENT_END) + len(AGENT_END) if AGENT_END in text else text.find("\n## ")
    if pos < 0:
        pos = len(text)
    return text[:pos].rstrip() + "\n\n" + block + "\n\n" + text[pos:].lstrip("\n")


def update_readme(
    original: bytes, package: str, title: str, paths: dict[str, str], pointer: str | None
) -> bytes:
    newline = "\r\n" if b"\r\n" in original else "\n"
    text = original.decode().replace("\r\n", "\n")
    if "\r" in text or text.replace("\n", newline).encode() != original:
        raise ValueError("mixed README line endings")
    heading, _, tail = text.partition("\n")
    if rename_prose(heading).lower() not in {f"# {package}".lower(), f"# {title}".lower()}:
        raise ValueError("custom README heading; review the layout separately")
    top = tail.split("\n## ", 1)[0]
    banners = list(BANNER.finditer(top))
    if len(banners) > 1 or (banners and banners[0]["src"] != paths["lockup-light"]):
        raise ValueError("ambiguous or custom README banner")
    if not banners and re.search(
        r"<(?:picture|img)\b|^!\[[^\]]*]\([^)]*\.svg", top, re.IGNORECASE | re.MULTILINE
    ):
        raise ValueError("unrecognized README artwork; keep existing links intact")
    banner = ['<p align="center">', "  <picture>"]
    if "compact-light" in paths:
        banner += [
            f'    <source media="(max-width: 540px) and (prefers-color-scheme: dark)" srcset="{paths["compact-dark"]}">',
            f'    <source media="(max-width: 540px)" srcset="{paths["compact-light"]}">',
        ]
    banner += [
        f'    <source media="(prefers-color-scheme: dark)" srcset="{paths["lockup-dark"]}">',
        f'    <img src="{paths["lockup-light"]}" alt="{html.escape(title)}" width="600">',
        "  </picture>",
        "</p>",
    ]
    markup = "\n".join(banner)
    if banners:
        current = banners[0]
        links = re.findall(r'(?:srcset|src)="([^"]+)"', current[0])
        if any(link not in paths.values() for link in links):
            raise ValueError("custom artwork sources; review the pins separately")
        tail = tail[: current.start()] + markup + tail[current.end() :]
    else:
        tail = "\n" + markup + "\n\n" + tail.lstrip("\n")
    text = rename_prose(f"# {title}\n" + tail)
    return with_pointer(text, pointer, package).replace("\n", newline).encode()


@dataclass(frozen=True)
class Change:
    path: str
    original: bytes | None
    updated: bytes


def plan(root: Path, key: str, pointer: str | None) -> list[Change]:
    origin = clean_checkout(root)
    manifest = json.loads((ART / "manifest.json").read_bytes())
    catalog = json.loads(verified(ART / "catalog.json", manifest["inputs"]["adapters/catalog.json"]))
    row = next((row for row in catalog["dcc_types"] if row["dcc_type"] == key), None)
    if row is None or manifest["catalogRevision"] != catalog["catalog"]["source_revision"]:
        raise ValueError("unknown catalog type or mismatched catalog revision")
    # A secondary route (e.g. epic under unreal) must not brand the launcher as the engine.
    subject = manifest["subjects"][key]
    slug = subject["id"].replace("_", "-")
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
        raise ValueError("invalid host slug")
    candidates = row["adapters"]
    if len(candidates) > 1:
        candidates = [a for a in candidates if a["name"].lower() == "dcc-mcp-" + slug]
    if len(candidates) != 1 or candidates[0]["url"].lower() != f"https://github.com/dcc-mcp/{origin}":
        raise ValueError("catalog type does not match the adapter origin")
    package = candidates[0]["name"]
    if manifest["product"] != "DCC Buddy":
        raise ValueError("expected a DCC Buddy manifest")
    title = f"{manifest['product']} for {subject['name']}"
    readme = read_target(root, "README.md")
    if readme is None:
        raise ValueError("missing README.md")
    prefix = f"docs/assets/dcc-buddy-{slug}"
    legacy = f"docs/assets/{origin}.svg"
    paths = {
        "lockup-light": legacy if (root / legacy).exists() else prefix + ".svg",
        "lockup-dark": prefix + "-dark.svg",
        "icon-light": prefix + "-icon.svg",
        "icon-dark": prefix + "-icon-dark.svg",
    }
    if f"{key}/compact-light.svg" in manifest["sha256"]:
        paths.update({"compact-light": prefix + "-compact.svg", "compact-dark": prefix + "-compact-dark.svg"})
    changes = []
    for kind, rel in paths.items():
        src = f"{key}/{kind}.svg"
        content = verified(ART / src, manifest["sha256"][src])
        existing = read_target(root, rel)
        if existing != content:
            changes.append(Change(rel, existing, content))
    updated = update_readme(readme, package, title, paths, pointer)
    if updated != readme:
        changes.append(Change("README.md", readme, updated))
    return changes


def apply(root: Path, changes: list[Change]) -> None:
    # Preflight every file before the first write. Publish README last.
    clean_checkout(root)
    for change in changes:
        if read_target(root, change.path) != change.original:
            raise ValueError(f"target changed during review: {change.path}")
    for change in changes:
        path = root / change.path
        path.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=path.parent) as staging:
            temp = Path(staging) / path.name
            temp.write_bytes(change.updated)
            temp.chmod(stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644)
            os.replace(temp, path)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter, allow_abbrev=False
    )
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--type", required=True, help="Exact dcc-types key, e.g. nuke or 3dsmax")
    parser.add_argument("--pointer", help="Optional Core render output filename, or - for stdin")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Preview changes (default)")
    mode.add_argument("--write", action="store_true", help="Write only the listed working files")
    args = parser.parse_args(argv)
    try:
        root = args.repo_root.resolve(strict=True)
        pointer = None
        if args.pointer:
            pointer = (
                sys.stdin.read()
                if args.pointer == "-"
                else Path(args.pointer).read_text(encoding="utf-8-sig")
            )
        changes = plan(root, args.type, pointer)
        print("WRITE" if args.write else "DRY RUN", args.type, len(changes), "changed files")
        for change in changes:
            print(change.path, sha(change.updated))
            if change.path == "README.md":
                print(
                    "".join(
                        difflib.unified_diff(
                            change.original.decode().splitlines(True),
                            change.updated.decode().splitlines(True),
                            fromfile="a/README.md",
                            tofile="b/README.md",
                            n=1,
                        )
                    )
                )
        if pointer is None:
            print("Core coverage block preserved. Use --pointer to include the generated copy.")
        if args.write and changes:
            apply(root, changes)
        return 0
    except (OSError, ValueError, KeyError, subprocess.TimeoutExpired) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    raise SystemExit(main())
