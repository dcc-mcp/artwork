"""Verify and package only the two-dimensional preview overlay, without fonts or dependencies."""
import hashlib
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile, ZipInfo, ZIP_STORED

ROOT = Path(__file__).resolve().parents[2]
FILES = (
    "studio/portraits/cel-review.png",
    "studio/portraits/states.mp4",
    "tools/cel/README.md",
    "tools/cel/pack-showcase.py",
    "tools/cel/state-art.mjs",
    "tools/cel/states.mjs",
)


def pack(destination):
    subprocess.run(["node", str(ROOT / "tools/cel/states.mjs"), "verify"], check=True)
    blobs = {name: (ROOT / name).read_bytes() for name in FILES}
    if destination.suffix.lower() != ".zip" or destination.exists():
        raise ValueError("Choose a new .zip filename")
    receipt = destination.with_suffix(".zip.sha256")
    if receipt.exists():
        raise FileExistsError(receipt)
    with ZipFile(destination, "x", compression=ZIP_STORED) as archive:
        for name, data in blobs.items():
            info = ZipInfo(name, (2026, 12, 13, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data)
    with ZipFile(destination) as archive:
        if archive.namelist() != list(FILES) or archive.testzip() is not None:
            raise ValueError("Invalid archive")
        for name, data in blobs.items():
            if archive.read(name) != data:
                raise ValueError(name)
    sha = hashlib.sha256(destination.read_bytes()).hexdigest()
    receipt.write_bytes((sha + " *" + destination.name + "\n").encode("utf-8"))
    print(sha, destination.stat().st_size, destination.name)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tools/cel/pack-showcase.py output.zip")
    pack(Path(sys.argv[1]))