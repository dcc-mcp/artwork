"""Replay the earlier camera on the *current* evaluated performance, offline."""
import argparse
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

import bpy

sys.dont_write_bytecode = True
p = argparse.ArgumentParser()
p.add_argument("motion", type=Path)
p.add_argument("output", type=Path)
p.add_argument("--stage", type=Path, default=Path(__file__).resolve().parents[1] / "promo/stage.py")
p.add_argument("--cpu", action="store_true")
args = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
spec = importlib.util.spec_from_file_location("orbit_studio", args.stage)
stage = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stage)
sc, camera = stage.setup(1920, 18, args.cpu)
pose = stage.import_cast(args.motion, sc)
pose(0)
frames = args.output / "orbit"
frames.mkdir(parents=True, exist_ok=False)
for i in range(120):
    stage.lens(camera, (0, 0, 1.075), 10.6, i * 3, 9, 68)
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 5.2
    sc.render.filepath = str((frames / f"{i:03}.png").resolve())
    bpy.ops.render.render(write_still=True)
    print("REPLAY", i, flush=True)
record = json.loads((args.motion / "scene.json").read_text(encoding="utf8"))
(args.output / "camera.json").write_text(json.dumps({
    "source": record["source"], "sourceSha256": record["sha256"],
    "stageSha256": hashlib.sha256(args.stage.read_bytes()).hexdigest(),
    "blender": bpy.app.version_string, "widthMetres": 5.2, "elevation": 9,
    "samplesPerPixel": 18, "purpose": "Current cast, prior camera reconstruction",
}, indent=2) + "\n", encoding="utf8")
