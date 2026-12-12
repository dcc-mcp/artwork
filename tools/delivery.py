# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow==13.0.0","pypdf>=6"]
# ///
"""Build deterministic review kits offline. No recursive filesystem discovery.

Default: 01–06 plus DCC-Buddy-40-GIF.zip. Add --showcase CHECKOUT --sanitized DIRECTORY to also build
07, 08 and the combined archive. --only-theatre builds 08 independently.
For a Git-free export, --ledger expects a reviewed repository-relative SHA256SUMS
including the selected Studio entries, tools, notices and any extra documents.
The normal checkout uses studio.sha256 (paths relative to studio/) plus Git.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import posixpath
import re
import subprocess
from collections.abc import Callable, Iterable
from hashlib import sha1, sha256
from io import BytesIO, StringIO
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import unquote
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

if __package__:
    from . import sanitize_theatre as theatre
else:
    import sanitize_theatre as theatre

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/kits"
CASE = "docs/showcase/voxy-crane-theatre"
THEATRE = "08-Paper-Theatre.zip"
REEL = "07-360-Review.mp4"
LEGACY_REEL_SHA = "0a229e8d1fd94c3f45808ea27da0bb587915031bcaa17c1cebefa5547b3b576a"
ALL = "DCC-MCP-Studio-All.zip"
MAYA = "09-Maya-Studio.zip"
CAMPAIGN = "10-DCC-Buddy-Film.zip"
# The upstream manifest enumerates every tracked case file except the manifest
# itself. Update these pins only after reviewing a new case and its native master.
CASE_MANIFEST = "7eff800d0b8ae299e98b53f37b07f2ff79357f5def1f894f469c29778b088c1e"
R4_CASE_MANIFEST = "bd4ba91cb973fce02d6fc593e6751652532e00a4e691a4066850e5873556b058"
CASE_LICENSE = "7caceaa6a2c6958f6e3ad82d91d126f68735e565d52799cb128b89d67dfcba9c"
NOTICES = (
    "NOTICES.md",
    "backup/2026-12-12/NOTICES.md",
    "backup/2026-12-12/notices/dcc-mcp-core-LICENSE.txt",
    "backup/2026-12-12/collections/personas/notices/agent-buddy-LICENSE.txt",
    "backup/2026-12-12/collections/platforms/rights/organization/TRADEMARKS.md",
)
KITS = {
    "01-WeChat.zip": (
        "studio/wechat/",
        "studio/proofs/wechat.png",
        "studio/proofs/crew-stickers.png",
        "studio/proofs/code-stickers.png",
    ),
    "02-Factory-P1.zip": ("studio/merch/",),
    "03-Buddy-Ink.zip": (
        "studio/font/",
        "studio/system.json",
        "studio/wechat/pm/meanings.csv",
        "studio/wechat/crew/meanings.csv",
        "studio/wechat/code/meanings.csv",
        *(f"tools/font/{p}.py" for p in ("build", "display", "han", "latin", "proof", "run", "test_font")),
    ),
    "04-Product.zip": (
        "studio/brand/",
        "studio/pets/",
        "studio/ui/",
        "studio/system.json",
        "studio/art/workflows/",
        "studio/proofs/",
        *(
            f"studio/art/{p}"
            for p in (
                "cover.webp",
                "turn.webp",
                "faces.webp",
                "c.webp",
                "introC.webp",
                "sources/l.png",
                "sources/x.png",
            )
        ),
    ),
    "05-Animation.zip": (
        "studio/production/",
        "tools/houdini/",
        "tools/rain/",
        "studio/font/BuddyInkDisplay.ttf",
        "studio/system.json",
        "tools/models/README.md",
        *(
            f"tools/models/{p}.py"
            for p in ("costume", "forms", "heroes", "pm", "portrait", "proof", "turntable", "verify")
        ),
        *(f"studio/art/{p}.webp" for p in ("cover", "gear", "turn", "level", "rig", "fx", "introC", "cel")),
        *(f"studio/art/sources/{p}.png" for p in ("turn", "cast", "pm1")),
    ),
    "06-Cast.zip": ("studio/art/", "studio/pets/", "studio/system.json", "studio/proofs/crew.png"),
}
# The R4 handoff needs the motion, cast and costume sources together.
ADDITIONS = {
    "04-Product.zip": ("studio/adapters/", "studio/portraits/", "studio/specialists/", "studio/wardrobe/"),
    "05-Animation.zip": ("studio/portraits/", "studio/wardrobe/"),
    "06-Cast.zip": ("studio/portraits/", "studio/specialists/", "studio/wardrobe/"),
}
# Keep compound file formats restricted to their reviewed, inventoried locations.
REVIEWED_PATHS = {
    "studio/font/charset.txt",
    "studio/production/houdini/models/voxy_classic_model.bgeo.sc",
}
EXTENSIONS = {
    ".blend",
    ".mb",
    ".mel",
    ".srt",
    ".css",
    ".csv",
    ".gif",
    ".glb",
    ".ico",
    ".jpg",
    ".json",
    ".md",
    ".mp4",
    ".pdf",
    ".png",
    ".stl",
    ".svg",
    ".ts",
    ".ttf",
    ".webp",
    ".woff2",
    ".zip",
}
LINK = re.compile(r"(!?)\[([^\]\n]+)\]\(([^)\n]+)\)")
PENDING = (
    "Review material only. No trademark, font redistribution, publication or "
    "manufacturing rights are granted by this package. Check the applicable "
    "notices and obtain approval for the intended use."
)


def digest(data: bytes) -> str:
    return sha256(data).hexdigest()


def safe_name(name: str) -> str:
    """Require one portable, relative spelling, including on Windows."""
    parts = name.split("/")
    if (
        not name
        or re.search(r'[\x00-\x1f\\:*?"<>|]', name)
        or any(
            not p
            or p.endswith((" ", "."))
            or re.fullmatch(r"(?i)(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?", p)
            for p in parts
        )
    ):
        raise ValueError(f"Unsafe archive path {name!r}")
    return name


def checked_bytes(root: Path, name: str) -> bytes:
    path = root / safe_name(name)
    if path.resolve(strict=True) != path or not path.is_file():
        raise ValueError(f"Linked or non-file source: {name}")
    return path.read_bytes()


def read_ledger(data: bytes, prefix: str = "") -> dict[str, str]:
    result = {}
    folded = set()
    for line in data.decode("utf-8-sig").splitlines():
        row = re.fullmatch(r"([0-9a-f]{64}) [* ](.+)", line)
        if not row:
            raise ValueError("Expected SHA-256 and a relative filename on every ledger line")
        name = safe_name(prefix + row[2])
        if name.casefold() in folded:
            raise ValueError(f"Duplicate ledger path: {name}")
        folded.add(name.casefold())
        result[name] = row[1]
    if not result:
        raise ValueError("Empty source ledger")
    return result


def git(root: Path, *args: str) -> bytes:
    return subprocess.check_output(
        ["git", "-C", root, *args],
        env={**os.environ, "GIT_NO_LAZY_FETCH": "1", "GIT_TERMINAL_PROMPT": "0"},
    )


def tracked(root: Path) -> set[str]:
    if Path(git(root, "rev-parse", "--show-toplevel").decode().strip()).resolve() != root:
        raise ValueError("Expected the Artwork checkout root. For standalone sources use --ledger.")
    rows = git(
        root,
        "ls-files",
        "--stage",
        "-z",
        "--",
        "studio",
        "tools",
        "backup",
        "output/pdf",
        "output/film",
        "NOTICES.md",
        "ROLLOUT.md",
    )
    names = set()
    for entry in rows.rstrip(b"\0").split(b"\0"):
        if not entry:
            continue
        header, name = entry.split(b"\t", 1)
        mode, _, stage = header.split()
        if mode in (b"100644", b"100755") and stage == b"0":
            names.add(name.decode())
    return names


class Sources:
    def __init__(self, root: Path, ledger: Path | None = None):
        self.root = root.resolve(strict=True)
        self.used: dict[str, str] = {}
        if ledger is not None:
            self.hashes = read_ledger(ledger.read_bytes())
            self.names = set(self.hashes)
        else:
            self.hashes = read_ledger(checked_bytes(self.root, "studio.sha256"), "studio/")
            self.names = tracked(self.root) | self.hashes.keys()

    def get(self, name: str) -> bytes:
        if name not in self.names:
            raise ValueError(f"Source not tracked or ledger-listed: {name}")
        data = checked_bytes(self.root, name)
        fingerprint = digest(data)
        if fingerprint != self.hashes.get(name, fingerprint):
            raise ValueError(f"Review ledger mismatch: {name}")
        if self.used.setdefault(name, fingerprint) != fingerprint:
            raise ValueError(f"Source changed during packaging: {name}")
        return data

    def select(self, paths: Iterable[str]) -> dict[str, bytes]:
        items = {}
        for path in paths:
            if path.endswith("/"):
                names = sorted(n for n in self.names if n.startswith(path))
                if not names:
                    raise ValueError(f"No inventoried files under {path}")
            else:
                names = [path]
            for name in names:
                if name.startswith("studio/"):
                    parts = PurePosixPath(name).parts
                    if (
                        any(p.startswith((".", "~")) or p == "__pycache__" for p in parts)
                        or (PurePosixPath(name).suffix not in EXTENSIONS and name not in REVIEWED_PATHS)
                        or re.search(r"(?i)(?:^|[._/-])(?:temp|tmp|bak|draft-copy)(?:[._/-]|$)", name)
                    ):
                        raise ValueError(f"Unexpected Studio member: {name}")
                items[name] = self.get(name)
        return items


ALBUMS = {"code": ("程序员日常", 16), "pm": ("团团催进度", 16), "crew": ("小C和伙伴", 8)}
GIF_KIT = "DCC-Buddy-40-GIF.zip"


def check_images(stickers: dict[str, bytes]) -> list[dict]:
    """Decode composited frames, including GIF disposal, rather than trusting metadata."""
    from PIL import Image

    records = []
    for slug, (title, count) in ALBUMS.items():
        base = f"studio/wechat/{slug}/"
        words = list(csv.DictReader(StringIO(stickers[base + "meanings.csv"].decode("utf-8-sig"))))
        if [r["编号"] for r in words] != [f"{i:02}" for i in range(1, count + 1)]:
            raise ValueError(f"Unexpected {slug} caption order")
        for kind in (("gif", "png") if slug == "pm" else ("gif",)):
            expected = {f"{base}{kind}/{i:02}.{kind}" for i in range(1, count + 1)}
            if {p for p in stickers if p.startswith(f"{base}{kind}/")} != expected:
                raise ValueError(f"Unexpected {slug} {kind} set")
            for row in words:
                number = row["编号"]
                name = f"{base}{kind}/{number}.{kind}"
                blob = stickers[name]
                with Image.open(BytesIO(blob)) as image:
                    if image.format != kind.upper() or image.size != (240, 240) or len(blob) > 500000:
                        raise ValueError(name)
                    if kind == "png":
                        if image.n_frames != 1 or image.convert("RGBA").getpixel((0, 0))[3]:
                            raise ValueError(name)
                        continue
                    counts = (48, 51, 54, 57) if slug == "pm" else (54,)
                    if image.n_frames not in counts or image.info.get("loop") != 0:
                        raise ValueError(name)
                    frames, delays, margin = set(), [], 240
                    for index in range(image.n_frames):
                        image.seek(index)
                        frame = image.convert("RGBA")
                        alpha = frame.getchannel("A")
                        if alpha.getextrema() != (0, 255) or alpha.getpixel((0, 0)):
                            raise ValueError(name)
                        x, y, right, bottom = alpha.getbbox()
                        margin = min(margin, x, y, 240 - right, 240 - bottom)
                        frames.add(digest(frame.tobytes()))
                        delays.append(image.info.get("duration"))
                    cadence = [30, 40, 30] if slug == "code" else [30, 30, 40]
                    if delays != cadence * (image.n_frames // 3) or len(frames) != image.n_frames:
                        raise ValueError(f"Unexpected timing or duplicate frames: {name}")
                    records.append(dict(album=title, id=number, caption=row["画面文案"],
                                        meaning=row["含义词"], gif=f"{slug}/{number}.gif",
                                        sha256=digest(blob), size=len(blob), frames=image.n_frames,
                                        distinctFrames=len(frames), durationMs=sum(delays),
                                        fps=30.0, margin=margin))
        for stem, size in (("icon", (50, 50)), ("cover", (240, 240)), ("banner", (750, 400))):
            with Image.open(BytesIO(stickers[base + stem + ".png"])) as image:
                alpha = image.convert("RGBA").getchannel("A")
                if image.size != size or alpha.getpixel((0, 0)) != (255 if stem == "banner" else 0):
                    raise ValueError(base + stem)
    if {k for k in stickers if k.endswith(".gif")} != {
        "studio/wechat/" + r["gif"].replace("/", "/gif/") for r in records
    }:
        raise ValueError("Unexpected GIF outside the three albums")
    return records


def check_motion(items: dict[str, bytes]) -> None:
    from PIL import Image

    base = "studio/portraits/motion/"
    meta = json.loads(items[base + "manifest.json"])
    states = {"idle", "thinking", "searching", "executing", "waiting",
              "speaking", "success", "failed", "mcp", "cua"}
    if (meta["columns"], meta["rows"], meta["cell"], meta["frames"], meta["fps"],
            meta["durationMs"], meta["layout"], meta["format"]) != (12, 10, 128, 120, 60, 2000, "row-major", "webp"):
        raise ValueError("Unexpected motion grid")
    if (set(meta["actors"]) != {"classic", "fold", "chick"} or
            set(meta["dispatch"]) != {"mcp", "cua"} or set(meta["oneShot"]) != {"success", "failed"}):
        raise ValueError("Unexpected motion contract")
    expected = set()
    for actor, clips in meta["actors"].items():
        if set(clips) != states:
            raise ValueError(actor)
        for state, record in clips.items():
            name = f"{base}{actor}/{state}.webp"
            expected.add(name)
            blob = items[name]
            if (digest(blob), len(blob)) != (record["sha256"], record["bytes"]):
                raise ValueError(name)
            with Image.open(BytesIO(blob)) as sheet:
                if sheet.format != "WEBP" or sheet.size != (1536, 1280) or sheet.mode != "RGBA":
                    raise ValueError(name)
                sheet.load()
    if {p for p in items if p.startswith(base) and p.endswith(".webp")} != expected:
        raise ValueError("Unexpected motion sheet")


def verify(stickers: dict[str, bytes], patterns: dict[str, bytes]) -> list[dict]:
    from pypdf import PdfReader

    records = check_images(stickers)
    for sku in range(1, 11):
        name = f"studio/merch/plush/P{sku:02d}-pattern.pdf"
        box = PdfReader(BytesIO(patterns[name])).pages[0].mediabox
        if any(
            abs(float(size) * 25.4 / 72 - mm) >= 0.01
            for size, mm in zip((box.width, box.height), (420, 297))
        ):
            raise ValueError(f"Expected A3 landscape: {name}")
    check_f03(patterns)
    return records


def check_f03(patterns: dict[str, bytes]) -> None:
    """Require the two engineering samples and their evidence as one set."""
    base = "studio/merch/print/"
    review = "studio/merch/review/f03/"
    proof = json.loads(patterns[review + "provenance.json"])
    if proof["factory_approved"] is not False or not patterns[review + "FACTORY.md"]:
        raise ValueError("Expected unsigned F03 trial instructions")
    if digest(patterns[review + "pair.png"]) != proof["hero"]["sha256"]:
        raise ValueError("Mismatched F03 reference")
    variant = json.loads(patterns[base + "variants/inspection.json"])
    if variant["parent"] != "F03" or variant["sku_count_delta"] != 0:
        raise ValueError("F03-Active is a separate fit check, not a new order line")
    for kind, stem in (("standard", "F03-chick"), ("active", "variants/F03-Active")):
        folder = review + "final/" + kind + "/"
        audit = json.loads(patterns[folder + "audit.json"])
        stl = digest(patterns[base + stem + ".stl"])
        paint = patterns[base + stem + ".paint.json"]
        movie = digest(patterns[folder + "orbit.mp4"])
        if not (stl == json.loads(paint)["stl"] == audit["stl_sha256"]
                and digest(paint) == audit["paint_sha256"]
                and movie == proof["shoots"]["final/" + kind] == audit["mp4_sha256"]):
            raise ValueError(f"Mismatched F03 model or orbit: {kind}")
        if [r["degree"] for r in audit["angles"]] != list(range(0, 360, 30)):
            raise ValueError(f"Incomplete F03 orbit: {kind}")
        for row in audit["angles"]:
            frame = folder + f"{row['degree']:03}.png"
            if digest(patterns[frame]) != row["sha256"]:
                raise ValueError(f"Mismatched F03 review frame: {frame}")



def local_link(doc: str, link: str) -> str | None:
    if link.startswith(("https://", "http://", "mailto:", "#")):
        return None
    path = unquote(link.split("#", 1)[0].split("?", 1)[0])
    if not path or path.startswith("/") or "\\" in path:
        raise ValueError(f"Non-portable link in {doc}: {link}")
    return safe_name(posixpath.normpath(posixpath.join(posixpath.dirname(doc), path)))


def portable_docs(items: dict[str, bytes], *, source_docs: set[str]) -> list[str]:
    """Keep local links offline. Cite known omitted source paths as literal text."""
    targets = set(items)
    for name in items:
        targets.update(p.as_posix() for p in PurePosixPath(name).parents if p.parts)
    changed = []
    for name, data in items.items():
        if not name.endswith(".md"):
            continue

        def rewrite(match, name=name):
            target = local_link(name, match[3])
            if target is None or target in targets:
                return match[0]
            if (
                name not in source_docs
                or not target.startswith(("studio/", "tools/", "backup/", "output/film/"))
                or (name.startswith("studio/") and target.split("/")[:2] == name.split("/")[:2])
            ):
                raise ValueError(f"Unresolved link in {name}: {target}")
            return f"{match[2]} (full Artwork source `{target}`)"

        result = LINK.sub(rewrite, data.decode("utf-8")).encode()
        if result != data:
            changed.append(name)
            items[name] = result
    return sorted(changed)


def checksums(items: dict[str, bytes]) -> bytes:
    return "".join(f"{digest(items[k])} *{k}\n" for k in sorted(items)).encode()


def archive(
    target: Path, items: dict[str, bytes], *, source_docs: set[str], source: str, start: str
) -> None:
    if {"KIT.md", "SHA256SUMS"} & items.keys() or "NOTICES.md" not in items:
        raise ValueError("Missing notices or reserved archive member")
    items["KIT.md"] = b""
    changed = portable_docs(items, source_docs=source_docs)
    guide = (
        f"# {target.stem}\n\n{start}\n\n{source}\n\n"
        f"[Notices](NOTICES.md) · [File hashes](SHA256SUMS)\n\n{PENDING}\n"
    )
    if changed:
        guide += (
            "\nLinks to omitted files are written as repository-relative paths in "
            "the following documents. Use the full Artwork source to consult them.\n\n"
            + "".join(f"- `{p}`\n" for p in changed)
        )
    items["KIT.md"] = guide.encode()
    items["SHA256SUMS"] = checksums(items)
    portable_docs(items, source_docs=set())
    if len({p.casefold() for p in items}) != len(items):
        raise ValueError("Case-insensitive archive name collision")
    with ZipFile(target, "x") as z:
        for name, data in sorted(items.items()):
            safe_name(name)
            if name.endswith(".blend"):
                if not data.startswith(b"BLENDER") or any(theatre.private_counts(data).values()):
                    raise ValueError(f"Unverified or private Blender data in {name}")
            elif name.endswith(
                (".py", ".mjs", ".md", ".json", ".ts", ".css", ".svg", ".gd", ".csv", ".mb", ".mel", ".srt")
            ) and theatre.PRIVATE.search(data):
                raise ValueError(f"Private path in {name}")
            z.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
    with ZipFile(target) as z:
        expected = read_ledger(z.read("SHA256SUMS"))
        if set(z.namelist()) != expected.keys() | {"SHA256SUMS"}:
            raise ValueError("Unexpected archive member")
        for name, fingerprint in expected.items():
            if digest(z.read(name)) != fingerprint:
                raise ValueError(f"ZIP verification failed for {name}")
    print(target.name, len(items), target.stat().st_size, digest(target.read_bytes()))


def theatre_files(checkout: Path, sanitized: Path) -> tuple[dict[str, bytes], str]:
    """Read only the audited, tracked Showcase inventory, never ignored build output."""
    checkout = checkout.resolve(strict=True)
    sanitized = sanitized.resolve(strict=True)
    revision = git(checkout, "rev-parse", "--verify", "HEAD").decode().strip()
    tracked_files = {}
    for row in git(checkout, "ls-tree", "-rz", revision, "--", CASE, "LICENSE").split(b"\0"):
        if row:
            header, name = row.split(b"\t", 1)
            mode, kind, oid = header.split()
            if mode in (b"100644", b"100755") and kind == b"blob":
                tracked_files[name.decode()] = oid

    def member(name: str, expected: str) -> bytes:
        if name not in tracked_files:
            raise ValueError(f"Missing tracked Showcase file: {name}")
        # Use the committed license, independent of checkout line endings.
        # Case files use -text upstream and must also match the working copy.
        if name == "LICENSE":
            data = git(checkout, "cat-file", "blob", tracked_files[name].decode())
        else:
            data = checked_bytes(checkout, name)
            oid = sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
            if oid.encode() != tracked_files[name]:
                raise ValueError(f"Modified Showcase file: {name}")
        if digest(data) != expected:
            raise ValueError(f"Showcase hash mismatch: {name}")
        return data

    return checked_theatre(member, sanitized), revision


def checked_theatre(member: Callable[[str, str], bytes], sanitized: Path) -> dict[str, bytes]:
    """Require a matching pair of reviewed case and reopened editable master."""
    clean = checked_bytes(sanitized, "theatre.blend")
    receipt = checked_bytes(sanitized, "theatre.sanitization.json")
    record = json.loads(receipt)
    original = record.get("original_sha256")
    theatre.validate_clean(clean, record, original)
    r4 = original == theatre.R4_SOURCE_SHA
    expected = R4_CASE_MANIFEST if r4 else CASE_MANIFEST
    manifest = member(CASE + "/manifest.json", expected)
    items = {"manifest.json": manifest, "LICENSE": member("LICENSE", CASE_LICENSE)}
    for row in json.loads(manifest)["files"]:
        name = safe_name(row["path"])
        if name in items or name.startswith("build/") or ".godot" in PurePosixPath(name).parts:
            raise ValueError(f"Invalid Showcase entry: {name}")
        items[name] = member(f"{CASE}/{name}", row["sha256"])
        if len(items[name]) != row["bytes"]:
            raise ValueError(f"Showcase size mismatch: {name}")
    counts = json.loads(items["validation.json"])["blender"]["supplemental_counts"]
    if counts["master_sha256"] != original or any(
        counts[k] != record[k] for k in theatre.COUNTS
    ):
        raise ValueError("Showcase evidence does not describe the audited master")
    items["build/theatre.blend"] = clean
    items["build/theatre.sanitization.json"] = receipt
    return items


def bill(system: dict, inspection: bytes) -> bytes:
    """Rebuild the blank form in memory. Never overwrite a filled source BOM."""
    records = json.loads(inspection)
    out = StringIO(newline="")
    rows = csv.writer(out, lineterminator="\n")
    rows.writerow(
        [
            "款号",
            "角色",
            "首件",
            "工艺",
            "尺寸参考 mm",
            "材料建议",
            "单价",
            "开版费",
            "起订量",
            "交期",
            "样号",
            "实测",
            "签样结论",
        ]
    )
    for p in system["profiles"].values():
        sku = p["sku"]
        info = next(r for r in records if r["file"].startswith("F" + sku + "-"))
        dims = " × ".join(str(v) for v in info["xyz_mm"])
        is_hero = int(sku) <= 2
        for prefix, craft, dim, material in [
            ("M", "整背磁贴", "直径 58", "柔性磁片 0.8 + 印刷哑膜"),
            ("K", "透明挂件", "50 × 58 × 3", "透明亚克力 + 25 圈"),
            (
                "P",
                "绣花公仔" if is_hero else "双片印花抱枕",
                "140 × 122 × 78 净样"
                if sku == "01"
                else "直径 138 × 72 净样"
                if is_hero
                else "直径 138 净样",
                "聚酯短毛绒 + 聚酯填充",
            ),
            ("F", "连体摆件" if int(sku) <= 3 else "浮雕章", dims, "素色树脂"),
        ]:
            rows.writerow([prefix + sku, p["pet"], 1, craft, dim, material] + [""] * 7)
    return out.getvalue().encode("utf-8-sig")


def gif_kit(directory: Path, stickers: dict[str, bytes], records: list[dict],
            notices: dict[str, bytes], source: str) -> None:
    """Retain the existing small, phone-friendly folder structure."""
    items = dict(notices)
    guide = ["# DCC Buddy · 40 张动态表情", "",
             "程序员日常 16 张、团团催进度 16 张、小C和伙伴 8 张。"
             "投稿配图另计。仅供审稿，未投稿或上架。授权与使用范围见 [声明](NOTICES.md)。",
             "", "| 动图 | 专辑 | 文案 |", "| --- | --- | --- |"]
    for slug in ALBUMS:
        base = f"studio/wechat/{slug}/"
        items[f"{slug}/含义词.csv"] = stickers[base + "meanings.csv"]
        for name in ("cover.png", "banner.png", "icon.png"):
            items[f"{slug}/投稿配图/{name}"] = stickers[base + name]
    for row in records:
        name = row["gif"]
        items[name] = stickers["studio/wechat/" + name.replace("/", "/gif/")]
        guide.append(f"| [{row['id']}]({name}) | {row['album']} | {row['caption']} |")
    items["README.md"] = ("\n".join(guide) + "\n").encode()
    items["motion.json"] = (json.dumps(records, indent=2, ensure_ascii=False) + "\n").encode()
    archive(directory / GIF_KIT, items, source_docs=set(notices), source=source,
            start="[40 GIF](README.md) · [Motion and hashes](motion.json)")


def pack_studio(sources: Sources, directory: Path, rebuild_bill: bool) -> str:
    system = json.loads(sources.get("studio/system.json"))
    source = f"Source `dcc-mcp/artwork` · Studio {system['version']} · {system['status']}."
    notices = sources.select(NOTICES)
    stickers = sources.select(KITS["01-WeChat.zip"])
    patterns = sources.select(KITS["02-Factory-P1.zip"])
    records = verify(stickers, patterns)
    gif_kit(directory, stickers, records, notices, source)
    if rebuild_bill:
        blank = bill(system, patterns["studio/merch/print/inspection.json"])
        if blank != patterns["studio/merch/BOM.csv"]:
            raise ValueError("Blank BOM differs from the inventoried source. Review the BOM separately.")
    validated = {"01-WeChat.zip": stickers, "02-Factory-P1.zip": patterns}
    for name, paths in KITS.items():
        items = validated[name] if name in validated else sources.select(paths)
        items.update(sources.select(ADDITIONS.get(name, ())))
        if name == "04-Product.zip":
            check_motion(items)
        if name == "05-Animation.zip":
            items.update(sources.select(("tools/atlas.mjs", "tools/art.mjs",
                                         "tools/promo/story.mjs", "studio/ui/hosts/profiles.json")))
            for module in ("actor", "build", "check", "env", "face", "hair", "hands", "ink",
                           "pets", "preview", "proof", "timing"):
                script = f"tools/cel/{module}.mjs"
                items[script] = sources.get(script)
        items.update(notices)
        guides = [p for p in sorted(items) if p.startswith("studio/") and p.endswith("/README.md")]
        start = " · ".join(f"[{p[7:-10]}]({p})" for p in guides)
        archive(directory / name, items, source_docs=set(items), source=source, start=start)
    return source


def pack_theatre(sources: Sources, directory: Path, checkout: Path, sanitized: Path) -> None:
    items, revision = theatre_files(checkout, sanitized)
    notices = sources.select(NOTICES)
    items.update(notices)
    archive(
        directory / THEATRE,
        items,
        source_docs=set(notices),
        start=(
            "[Scene and recipe](README.md) · [Recorded orbit review](qa/README.md) · "
            "[Editable copy](build/theatre.blend) · [Blender reopen checks](build/theatre.sanitization.json) · "
            "[Showcase license](LICENSE)"
        ),
        source=(
            f"Source `dcc-mcp/showcase` at `{revision}`, `{CASE}`. "
            "The [upstream inventory](manifest.json) and [original validation](validation.json) "
            "apply to the original case. The added Blender file is a sanitized copy of the "
            "locally retained master. Its only change is the cleared file-browser directory. "
            "The reopened copy has separate hashes and counts. No new renders, engine tests "
            "or visual approval are claimed. Artwork notices come from `dcc-mcp/artwork`."
        ),
    )


def maya_kit(sources: Sources, directory: Path, project: Path, source: str) -> None:
    """Only accept the twelve known native documents that passed Maya readback."""
    items = sources.select((*NOTICES, "studio/production/maya/", "studio/art/turn.webp",
                            "studio/portraits/cturn.webp", "studio/art/faces.webp", "studio/portraits/states.mp4"))
    root = "studio/production/maya/"
    records = json.loads(items[root + "verification.json"])
    expected = {f"{person}_{kind}.mb" for person in ("DccBuddy", "XiaoL", "XiaoX", "XiaoC")
                for kind in ("model", "rig", "performance")}
    if set(records) != expected:
        raise ValueError("Expected the reviewed cast, models, rigs and performance takes")
    for name in sorted(expected):
        data = checked_bytes(project.resolve(), "scenes/" + name)
        if digest(data) != records[name]["sha256"] or not data.startswith(b"FOR"):
            raise ValueError(f"Unreviewed Maya scene {name}")
        path = root + "scenes/" + name
        if items.setdefault(path, data) != data:
            raise ValueError(f"Different source and delivered documents for {name}")
    for name in sorted(sources.names):
        if name.startswith("tools/maya/") and name.endswith((".py", ".mjs", ".md")):
            items[name] = sources.get(name)
    # The production index lives in kit 05. Avoid redirecting newer assets to a historical PR.
    ref = root + "README.md"
    items[ref] = items[ref].replace("[剧场与游戏资产](../README.md)".encode(),
                                   "剧场与游戏资产（见 05-Animation.zip 内的 `studio/production/README.md`）".encode())
    archive(directory / MAYA, items, source_docs=set(items), source=source,
            start="[Maya project](studio/production/maya/README.md) · [Rebuild](tools/maya/README.md)")


def film_kit(sources: Sources, directory: Path, audio_root: Path, source: str) -> None:
    items = sources.select((*NOTICES, "output/film/", "tools/promo/music/"))
    audio = audio_root.resolve()
    receipt = checked_bytes(audio, "QA.json")
    qa = json.loads(receipt)
    items["audio/QA.json"] = receipt
    for name in ("LICENSE-NOTES.md", "README.md", "cue-map.csv"):
        items["audio/" + name] = checked_bytes(audio, name)
    items["audio/README.md"] = items["audio/README.md"].replace(
        b"../../../../tools/promo/music/README.md", b"../tools/promo/music/README.md")
    items["audio/LICENSE-NOTES.md"] = items["audio/LICENSE-NOTES.md"].replace(b"../../../../", b"../")
    items["tools/promo/music/README.md"] = items["tools/promo/music/README.md"].replace(
        b"../../../output/kits/Film/audio/", b"../../../audio/")
    allowed = {"DCC-Buddy-60s.wav", "DCC-Buddy-Foley-60s.wav"}
    stems = {s for s in qa["files"] if re.fullmatch(r"stems/0[1-5]-[a-zA-Z0-9-]+\.flac", s)}
    if {s[6:8] for s in stems} != {"01", "02", "03", "04", "05"} or len(stems) != 5 or set(qa["files"]) != allowed | stems:
        raise ValueError("Unexpected soundtrack inventory")
    for file, record in qa["files"].items():
        data = checked_bytes(audio, file)
        if digest(data) != record["sha256"]:
            raise ValueError(f"Audio mismatch in {file}")
        items["audio/" + file] = data
    for locale in ("zh-CN", "en"):
        prefix = "output/film/DCC-Buddy-60s-" + locale
        record = json.loads(items[prefix + ".json"])
        if digest(items[prefix + ".mp4"]) != record["sha256"] or digest(items[prefix + ".srt"]) != record["subtitlesSha256"]:
            raise ValueError("Different film and captions: " + locale)
        for role, file in [("score", "DCC-Buddy-60s.wav"), ("fx", "DCC-Buddy-Foley-60s.wav")]:
            if record["audio"][role + "Sha256"] != qa["files"][file]["sha256"]:
                raise ValueError("Different audio mix")
    archive(directory / CAMPAIGN, items, source_docs=set(items), source=source,
            start="[Chinese film](output/film/DCC-Buddy-60s-zh-CN.mp4) · [English film](output/film/DCC-Buddy-60s-en.mp4) · [Soundtrack](audio/README.md)")


def combine(sources: Sources, directory: Path, source: str, extras: tuple[str, ...] = ()) -> None:
    movie = sources.get("studio/production/review/comparison.mp4")
    (directory / REEL).write_bytes(movie)
    names = [*KITS, REEL, THEATRE, *extras, GIF_KIT]
    items = {name: (directory / name).read_bytes() for name in names}
    with ZipFile(BytesIO(items[THEATRE])) as case:
        if digest(case.read("manifest.json")) != R4_CASE_MANIFEST:
            raise ValueError("R4 needs the dual-ear theatre. Use --only-theatre for a historical case.")
    items.update(sources.select((*NOTICES, "ROLLOUT.md")))
    items["DCC-MCP-Studio.pdf"] = sources.get("output/pdf/DCC-MCP-Studio.pdf")
    orbit = "studio/production/ORBIT.md"
    # In the combined ZIP the two review directories live in separate children.
    items["ORBIT.md"] = (
        sources.get(orbit)
        .replace(b"](review/README.md)", b"](05-Animation.zip) (`studio/production/review/README.md`)")
        .replace(b"](maya/review/README.md)", b"](05-Animation.zip) (`studio/production/maya/review/README.md`)")
        .replace(b"](houdini/review/README.md)", b"](05-Animation.zip) (`studio/production/houdini/review/README.md`)")
        .replace(b"](../merch/review/README.md)", b"](02-Factory-P1.zip) (`studio/merch/review/README.md`)")
    )
    # Original file hashes, before packaging-only Markdown edits. This allowlist
    # can also rebuild the same kits from a standalone copy of the source tree.
    items["ARTWORK-SOURCES.sha256"] = "".join(
        f"{value} *{name}\n" for name, value in sorted(sources.used.items())
    ).encode()
    start = "[Manual](DCC-MCP-Studio.pdf) · [3D review](ORBIT.md) · [Rollout](ROLLOUT.md)\n\n" + "\n".join(
        f"- [{name}]({name})" for name in names
    )
    if digest(movie) == LEGACY_REEL_SHA:
        start += ("\n\n07 为历史对比片。小C双耳、轻盈体型及新版剧场请按 02、08 和随附的 Maya "
                  "资料分别核对，旧片不能替代本轮逐角记录或签样。")
    source += (
        " [Artwork input hashes](ARTWORK-SOURCES.sha256) describe the source tree before "
        "offline link edits. Use that ledger with --ledger on a copy of those originals. "
        "The theatre checkout and sanitized Blender copy are verified separately. "
        "See each archive’s KIT.md for its references. ORBIT.md cites the full source paths."
    )
    archive(directory / ALL, items, source_docs=set(NOTICES), source=source, start=start)


def build(
    sources: Sources,
    output: Path,
    *,
    showcase: Path | None = None,
    sanitized: Path | None = None,
    only_theatre: bool = False,
    rebuild_bill: bool = False,
    full_exports: Path | None = None,
) -> None:
    if (showcase is None) != (sanitized is None) or (only_theatre and showcase is None):
        raise ValueError("Supply both --showcase and --sanitized for Paper Theatre")
    if only_theatre and rebuild_bill:
        raise ValueError("--bill is not applicable to --only-theatre")
    if full_exports and (only_theatre or not showcase):
        raise ValueError("Complete exports require the audited theatre")
    output = output.resolve()
    if any(output.is_relative_to(sources.root / p) for p in ("studio", "backup", "tools")) or any(
        output.is_relative_to(p.resolve()) for p in (showcase, sanitized) if p
    ):
        raise ValueError("Choose an output directory outside the source assets")
    output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output, prefix=".review-") as tmp:
        directory = Path(tmp)
        outputs = []
        if not only_theatre:
            source = pack_studio(sources, directory, rebuild_bill)
            outputs.extend(KITS)
            outputs.append(GIF_KIT)
        if showcase is not None:
            pack_theatre(sources, directory, showcase, sanitized)
            outputs.append(THEATRE)
            if not only_theatre:
                extras = ()
                if full_exports:
                    maya_kit(sources, directory, full_exports / "MayaStudio", source)
                    film_kit(sources, directory, full_exports / "Film/audio", source)
                    extras = (MAYA, CAMPAIGN)
                    outputs.extend(extras)
                combine(sources, directory, source, extras)
                outputs.extend((REEL, ALL))
        for name in outputs:
            if (output / name).is_symlink() or (output / name).is_dir():
                raise ValueError(f"Refusing linked or directory output: {name}")
        for name in outputs:
            (directory / name).replace(output / name)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=OUT, help="Destination for verified kits")
    parser.add_argument("--ledger", type=Path, help="Standalone repository-relative SHA256SUMS")
    parser.add_argument("--showcase", type=Path, help="Existing local dcc-mcp/showcase checkout")
    parser.add_argument("--sanitized", type=Path, help="Directory produced by sanitize_theatre.py")
    parser.add_argument("--only-theatre", action="store_true", help="Build only the 08 review kit")
    parser.add_argument("--bill", action="store_true", help="Regenerate and verify the blank BOM in memory")
    parser.add_argument("--full-exports", type=Path, help="Root of the reviewed local MayaStudio and Film/audio directories")
    options = parser.parse_args()
    try:
        build(
            Sources(ROOT, options.ledger),
            options.output,
            showcase=options.showcase,
            sanitized=options.sanitized,
            only_theatre=options.only_theatre,
            rebuild_bill=options.bill,
            full_exports=options.full_exports,
        )
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Packaging stopped. {error}\n")


if __name__ == "__main__":
    main()
