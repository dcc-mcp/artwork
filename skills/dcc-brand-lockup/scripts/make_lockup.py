"""Copy a verified Studio handoff without running an artwork generator."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import re
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def studio_art(host: str, theme: str, variant: str) -> bytes:
    assets = ROOT / "assets"
    folder = "brand/buddy" if host == "dcc-buddy" else f"adapters/{host}"
    source = f"{folder}/{variant}-{theme}.svg"
    manifest = json.loads((assets / "studio.json").read_bytes())
    expected = manifest["sha256"].get(source)
    if not expected:
        raise ValueError(f"no matching Studio handoff for {host} ({variant}, {theme})")
    data = (assets / source).read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Studio SHA-256 mismatch for {source}")
    return data


def approved_raster(source: Path, slug: str) -> bytes:
    media = {".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png"}.get(source.suffix.lower())
    if not media:
        raise ValueError("--approved-raster must be a PNG or JPEG")
    data = source.read_bytes()
    if not data.startswith(b"\x89PNG\r\n\x1a\n" if media == "png" else b"\xff\xd8\xff"):
        raise ValueError("unrecognized approved raster")
    encoded = base64.b64encode(data).decode("ascii")
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        'width="1200" height="560" viewBox="0 0 1200 560" role="img">'
        f'<title>DCC Buddy · {slug}</title><rect width="1200" height="560" fill="#FFFFFF"/>'
        f'<image data-approved-raster="true" xlink:href="data:image/{media};base64,{encoded}" '
        'x="48" y="4" width="1104" height="552" preserveAspectRatio="xMidYMid meet"/></svg>\n'
    ).encode()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--type", required=True, help="dcc-buddy, maya or blender")
    parser.add_argument("--variant", choices=("lockup", "compact", "workflow", "icon"),
                        default="lockup")
    parser.add_argument("--theme", choices=("light", "dark"), default="light")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--require-host", action="store_true",
                        help="Explicit legacy host request when a preserved renderer is present")
    parser.add_argument("--approved-raster", type=Path, help="Explicit archival PNG or JPEG")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.type):
        parser.error("--type must be lower-case hyphen-case")

    if args.variant != "lockup" and (args.require_host or args.approved_raster is not None):
        parser.error("legacy switches apply only to lockups")
    if args.type == "dcc-buddy" and args.require_host and args.approved_raster is None:
        parser.error("--require-host expects an adapter")
    legacy = ROOT / "scripts/legacy_lockup.py"
    if (args.require_host or args.approved_raster is not None) and legacy.is_file():
        print("Explicit legacy request. Preserved renderer may use archived marks.", file=sys.stderr)
        runpy.run_path(str(legacy), run_name="__main__")
        return 0

    try:
        if args.approved_raster is not None:
            data = approved_raster(args.approved_raster, args.type)
        else:
            data = studio_art(args.type, args.theme, args.variant)
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_bytes(data)
    except (OSError, KeyError, ValueError) as error:
        parser.error(str(error))
    print(args.out)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
