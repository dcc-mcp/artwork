"""Compare or explicitly refresh portable Studio skill inputs. No installation."""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
STUDIO = ROOT.parent / "studio"
BUNDLES = ("dcc-brand-lockup", "dcc-admin-ui-assets", "dcc-showcase-visuals", "dcc-swarm-showcase")
HOSTS = ("maya", "blender")
THEMES = ("light", "dark")
CANVAS = {
    "lockup": "0 0 1200 560",
    "compact": "0 0 640 464",
    "workflow": "0 0 560 460",
    "icon": "0 0 32 32",
}
SVG = "{http://www.w3.org/2000/svg}"


def validate_art(data: bytes, master: bytes, host: str, brief: dict, variant: str) -> None:
    """Compare host, workflow and companion geometry with the local Studio inputs."""
    doc = ET.fromstring(data)
    name, caption = brief["name"], brief["caption"]
    if doc.tag != SVG + "svg" or doc.get("viewBox") != CANVAS[variant]:
        raise ValueError(f"{host}: unexpected {variant} canvas")
    title = f"DCC Buddy for {name}"
    if variant in {"lockup", "compact"}:
        if master.strip() not in data:
            raise ValueError(f"{host}: missing or mismatched DCC Buddy master")
        if doc.findtext(SVG + "desc") != f"{caption}. {brief['scene']}":
            raise ValueError(f"{host}: workflow description differs from the source brief")
        if doc.find(f".//*[@aria-label='for {name}']") is None:
            raise ValueError(f"{host}: host name missing")
    else:
        title += f" — {caption}"
    if doc.findtext(SVG + "title") != title:
        raise ValueError(f"{host}: incorrect {variant} title")
    if variant != "icon" and doc.find(f".//*[@data-workflow='{host}']") is None:
        raise ValueError(f"{host}: workflow illustration missing")

    for node in doc.iter():
        if (node.tag in {SVG + "image", SVG + "script", SVG + "foreignObject"}
                or "data-host-icon" in node.attrib or any(k.endswith("href") for k in node.attrib)):
            raise ValueError(f"{host}: unsupported embedded asset or external reference")


def outputs() -> dict[Path, bytes]:
    profiles = (STUDIO / "ui/hosts/profiles.json").read_bytes()
    guide = (ROOT / "studio.md").read_bytes()
    files = {}
    files[ROOT / "dcc-admin-ui-assets/references/host-profiles.json"] = profiles
    metadata = json.loads((STUDIO / "system.json").read_bytes())
    registry = (STUDIO / "adapters/manifest.json").read_bytes()
    upstream = json.loads(registry)
    if upstream["product"] != "DCC Buddy" or upstream["parent"] != metadata["version"]:
        raise ValueError("Adapter release does not match Studio")
    for path in ("adapters/catalog.json", "adapters/hosts.json", "system.json",
                 "ui/hosts/profiles.json", "font/BuddyInkDisplay.ttf"):
        if hashlib.sha256((STUDIO / path).read_bytes()).hexdigest() != upstream["inputs"][path]:
            raise ValueError(f"{path}: input differs from the adapter manifest")
    if json.loads(profiles)["version"] != metadata["version"]:
        raise ValueError("Host profiles do not match Studio")
    guide_info = (
        f"\n## Pinned inputs\n\nStudio {metadata['version']} · {metadata['status']}\n\n"
        f"Host profiles SHA-256 `{hashlib.sha256(profiles).hexdigest()}`\n"
    )
    for skill in BUNDLES:
        files[ROOT / skill / "references/studio.md"] = guide + guide_info.encode()
    hosts = json.loads((STUDIO / "adapters/hosts.json").read_bytes())
    catalog = json.loads((STUDIO / "adapters/catalog.json").read_bytes())
    if metadata["products"]["buddy"] != "DCC Buddy":
        raise ValueError("Unexpected Studio product name")
    if not set(HOSTS) <= {entry["dcc_type"] for entry in catalog["dcc_types"]}:
        raise ValueError("Adapter is missing from the Studio catalog")
    assets = ROOT / "dcc-brand-lockup/assets"
    sources = {}
    for theme in THEMES:
        parent = f"brand/buddy/lockup-{theme}.svg"
        master = (STUDIO / parent).read_bytes()
        sources[parent] = hashlib.sha256(master).hexdigest()
        if sources[parent] != upstream["inputs"][parent]:
            raise ValueError(f"{parent}: master differs from the adapter manifest")
        files[assets / parent] = master
        for host in HOSTS:
            for variant in CANVAS:
                source = f"adapters/{host}/{variant}-{theme}.svg"
                data = (STUDIO / source).read_bytes()
                validate_art(data, master, host, hosts[host], variant)
                sources[source] = hashlib.sha256(data).hexdigest()
                if sources[source] != upstream["sha256"][source.removeprefix("adapters/")]:
                    raise ValueError(f"{source}: unexpected adapter digest")
                files[assets / source] = data

    provenance = {
        "repository": "dcc-mcp/artwork",
        "root": "studio",
        "version": metadata["version"],
        "status": metadata["status"],
        "adapterManifest": "adapters/manifest.json",
        "adapterManifestSha256": hashlib.sha256(registry).hexdigest(),
        "catalogRevision": upstream["catalogRevision"],
        "use": "DCC Buddy wordmark and Maya/Blender lockups, workflows and icons in both themes",
        "changes": "Byte copies of Studio SVGs. No color changes.",
        "proof": "skills/tests/render.test.mjs checks SVG rendering at target widths, including 16 px icons.",
        "review": "Pending visual approval at the intended minimum size.",
        "sha256": sources,
    }
    files[assets / "studio.json"] = (json.dumps(provenance, indent=2) + "\n").encode()
    return files


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Refresh only the portable bundle files")
    args = parser.parse_args()
    changed = []
    for path, data in outputs().items():
        if path.is_file() and path.read_bytes() == data:
            continue
        changed.append(path)
        print(path.relative_to(ROOT))
        if args.write:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    return int(bool(changed) and not args.write)


if __name__ == "__main__":
    raise SystemExit(main())
