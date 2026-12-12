# /// script
# requires-python = ">=3.14"
# dependencies = []
# ///
"""Create a portable copy of the audited Paper Theatre master. No rendering or UI.

Run with Python 3.14 for stdlib Zstandard support. Each Blender worker receives
only scratch files. The first clears one audited default file-browser directory.
The second reloads the actual output in a separate offline background process.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from collections import Counter
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

VERSION = "5.1.1"
SOURCE_SHA = "a7bbeacc67d42710353fe78baebe069f1a0cfba4aad256517977c228c17bae04"
DECODED_SHA = "0cf48b03ca51cd37abecfec76fd4a3dcfbd1ddd5b05a8243811ccddd50036bcf"
CLEAN_SHA = "49a571113ec5befd21f6bef560f7152357b5de9f64137324708c1eaf6f2d1dfe"
COUNTS = {
    "objects": 14,
    "objects_by_type": {"ARMATURE": 4, "CAMERA": 1, "LIGHT": 4, "MESH": 5},
    "vertices": 160188,
    "faces": 163136,
}
# Only valid for the exact decoded digest above. Blender 5.1 BHead (32 bytes),
# SDNA 837 FileSelectParams, title[96], dir[1282]. Never search/replace scene data.
DIRECTORY = 239052 + 32 + 96
DOCUMENTS = re.compile(rb"(?i)[a-z]:[\\/]users[\\/]([^\\/\0]+)[\\/]documents\0")
PRIVATE = re.compile(
    rb"(?i)(?:[a-z]:[\\/](?:users|documents and settings|codex|pycharmprojects)[\\/]"
    rb"|[\\/](?:users|home)[\\/]|%userprofile%|[\\/]appdata[\\/])"
)


def private_counts(raw: bytes, owner: bytes = b"") -> dict:
    """Inspect uncompressed bytes, including UTF-16 paths. Never report path text."""
    narrow = raw.lower()
    flattened = narrow.replace(b"\x00", b"") if b"\x00" in raw else narrow
    return {
        "private_paths": len(PRIVATE.findall(flattened)),
        "owner_identifiers": flattened.count(owner.lower()) if owner else 0,
    }


def scrub(raw: bytes) -> bytes:
    if sha256(raw).hexdigest() != DECODED_SHA:
        raise ValueError("Unknown master. Audit its file-browser field before use.")
    field = DOCUMENTS.match(raw, DIRECTORY)
    if not field or len(field[0]) > 1282:
        raise ValueError("Unexpected FileSelectParams.dir field")
    clean = raw[:DIRECTORY] + bytes(len(field[0])) + raw[field.end() :]
    if sha256(clean).hexdigest() != CLEAN_SHA or any(private_counts(clean, field[1]).values()):
        raise ValueError("Private data or unexpected bytes remain in the sanitized copy")
    return clean


def inspect_scene(path: Path) -> dict:
    import bpy

    if not bpy.app.background or tuple(bpy.app.version) != (5, 1, 1):
        raise ValueError(f"Background Blender {VERSION} is required")
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    if Path(bpy.data.filepath).resolve() != path.resolve() or bpy.data.libraries:
        raise ValueError("Unexpected file or external library")
    scene = bpy.context.scene
    objects = list(scene.objects)
    meshes = [obj.data for obj in objects if obj.type == "MESH"]
    counts = {
        "objects": len(objects),
        "objects_by_type": dict(Counter(obj.type for obj in objects)),
        "vertices": sum(len(mesh.vertices) for mesh in meshes),
        "faces": sum(len(mesh.polygons) for mesh in meshes),
    }
    if counts != COUNTS:
        raise ValueError("Reopened scene differs from the audited Showcase inventory")
    return counts


def worker(args: list[str]) -> None:
    source, receipt = map(Path, args[:2])
    raw = source.read_bytes()
    if len(args) == 3:
        clean = scrub(raw)
        inventory = inspect_scene(source)
        with Path(args[2]).open("xb") as stream:
            stream.write(clean)
    else:
        if sha256(raw).hexdigest() != CLEAN_SHA:
            raise ValueError("Reopen the sanitized bytes only")
        inventory = inspect_scene(source)
    receipt.write_text(json.dumps(inventory), encoding="utf-8")


def run_worker(blender: Path, directory: Path, source: Path, dest: Path | None = None) -> dict:
    receipt = directory / (source.stem + ".counts.json")
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
    for key in (
        "BLENDER_USER_RESOURCES",
        "BLENDER_USER_CONFIG",
        "BLENDER_USER_SCRIPTS",
        "BLENDER_USER_EXTENSIONS",
        "BLENDER_USER_DATAFILES",
        "TMP",
        "TEMP",
        "TMPDIR",
    ):
        env[key] = str(directory / key)
        Path(env[key]).mkdir(exist_ok=True)
    command = [
        blender,
        "-b",
        "--factory-startup",
        "--disable-autoexec",
        "--offline-mode",
        "--threads",
        "2",
        "--python-exit-code",
        "1",
        "--python",
        Path(__file__).resolve(),
        "--",
        source,
        receipt,
    ]
    if dest is not None:
        command.append(dest)
    subprocess.run(command, cwd=directory, env=env, timeout=180, check=True)
    return json.loads(receipt.read_bytes())


def expected_receipt() -> dict:
    return {
        "blender": VERSION,
        "background": True,
        "original_sha256": SOURCE_SHA,
        "decoded_sha256": DECODED_SHA,
        "sanitized_sha256": CLEAN_SHA,
        "change": "Zeroed only the default FileSelectParams.dir string. No scene edits.",
        "private_paths": 0,
        "owner_identifiers": 0,
        "reopened": True,
        **COUNTS,
    }


def validate_clean(data: bytes, receipt: dict) -> None:
    if (
        sha256(data).hexdigest() != CLEAN_SHA
        or receipt != expected_receipt()
        or not data.startswith(b"BLENDER")
        or any(private_counts(data).values())
    ):
        raise ValueError("Sanitized theatre master or Blender reopen receipt failed verification")


def sanitize(source: Path, output: Path, blender: Path) -> None:
    from compression import zstd

    compressed = source.read_bytes()
    if sha256(compressed).hexdigest() != SOURCE_SHA:
        raise ValueError("Input master differs from the original reviewed Showcase hash")
    if output.exists() or output.is_symlink():
        raise FileExistsError("Choose a new output directory outside the source tree")
    if output.resolve().is_relative_to(source.resolve().parent):
        raise ValueError("Do not write inside the source master directory")
    output.parent.mkdir(parents=True, exist_ok=True)
    raw = zstd.decompress(compressed)
    with TemporaryDirectory(prefix="theatre-", dir=output.parent) as tmp:
        directory = Path(tmp).resolve()
        original = directory / "input.blend"
        original.write_bytes(raw)
        result = directory / "verified"
        result.mkdir()
        clean = result / "theatre.blend"
        before = run_worker(blender, directory, original, clean)
        after = run_worker(blender, directory, clean)
        if before != after or after != COUNTS or clean.read_bytes() != scrub(raw):
            raise ValueError("The reopened copy does not match the source inventory")
        if sha256(source.read_bytes()).hexdigest() != SOURCE_SHA:
            raise ValueError("Source changed during the audit")
        receipt = expected_receipt()
        validate_clean(clean.read_bytes(), receipt)
        (result / "theatre.sanitization.json").write_bytes(
            (json.dumps(receipt, indent=2, sort_keys=True) + "\n").encode()
        )
        result.rename(output)
    print(json.dumps(receipt, indent=2))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="Original build/theatre.blend")
    parser.add_argument("--output", type=Path, required=True, help="Fresh scratch directory")
    parser.add_argument("--blender", type=Path, required=True, help="Blender 5.1.1 executable")
    args = parser.parse_args()
    sanitize(args.source, args.output, args.blender.resolve(strict=True))


if __name__ == "__main__":
    if "bpy" in sys.modules and "--" in sys.argv:
        worker(sys.argv[sys.argv.index("--") + 1 :])
    else:
        main()
