"""Offline checks for the two archived GLBs and the ten encoded turntables."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[2]
SCENE = ROOT / "studio/wardrobe/rain/scene"
RECIPE = Path(__file__).resolve().parent / "recipe"


def require(ok, context):
    if not ok:
        raise ValueError(context)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def check_glb(name, inspection, handoff):
    filename = name + ".glb"
    raw = (SCENE / filename).read_bytes()
    require(sha(raw) == inspection["files"][filename] == handoff[name]["sha256"], filename)
    magic, version, length, size, chunk = struct.unpack_from("<4sIII4s", raw)
    require((magic, version, length, chunk) == (b"glTF", 2, len(raw), b"JSON"), filename)
    data = json.loads(raw[20:20 + size])
    require(len(data["buffers"]) == 1 and "uri" not in data["buffers"][0]
            and not data.get("images") and not data.get("animations"), filename)
    meshes = data["meshes"]
    expected = inspection[name]
    triangles = sum(data["accessors"][part["indices"]]["count"] // 3
                    for mesh in meshes for part in mesh["primitives"])
    require((len(meshes), triangles) == (expected["meshes"], expected["triangles"]), name)
    controls = sorted(n["name"] for n in data["nodes"] if n.get("name", "").startswith("CTRL."))
    require(controls == expected["controls"], f"{name} controls")
    eyes = {f"{part}.{side}" for part in ("Tea rim", "Iris", "Pupil", "Pearl", "Spark")
            for side in ("L", "R")}
    keys = [m for m in meshes if any(p.get("targets") for p in m["primitives"])]
    require(len(keys) == 10 and {m["name"] for m in keys} == eyes, f"{name} eye set")
    for mesh in keys:
        require(mesh["weights"] == [0] and mesh["extras"]["targetNames"] == ["Daydream"],
                mesh["name"])
    print(filename, len(meshes), "meshes,", triangles, "triangles, Coffee + Daydream")


def check_movie(phase, view, clip, output):
    folder = SCENE / "proof" / phase
    movie = folder / (view + ".mp4")
    require(sha(movie.read_bytes()) == clip["video"], movie)
    require(sha(movie.with_suffix(".webp").read_bytes()) == clip["sheet"], view)
    fields = "codec_name,width,height,avg_frame_rate,nb_read_frames,duration,pix_fmt"
    probe = subprocess.check_output(["ffprobe", "-v", "error", "-count_frames",
                                     "-show_entries", "stream=" + fields, "-of", "json", movie])
    stream, = json.loads(probe)["streams"]
    require(stream["codec_name"] == "h264" and stream["pix_fmt"] == "yuv420p"
            and int(stream["nb_read_frames"]) == clip["frames"] == 180
            and stream["avg_frame_rate"] == "60/1" and float(stream["duration"]) == 3
            and stream["width"] == stream["height"] == clip["width_px"], movie)
    decode = ["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", movie, "-an"]
    report = subprocess.check_output(decode + ["-f", "framemd5", "-"])
    frames = [line.rsplit(b",", 1)[1].strip() for line in report.splitlines() if line.startswith(b"0,")]
    require(len(frames) == len(set(frames)) == 180 and
            sha(b"\n".join(frames) + b"\n") == clip["framemd5_sha256"], movie)
    require(len(clip["frames30"]) == 12, view)
    samples = None
    if output:
        samples = output / phase / view
        samples.mkdir(parents=True)
        subprocess.run(decode + ["-vf", r"select=not(mod(n\,15))", "-fps_mode", "passthrough",
                       "-pix_fmt", "rgb24", "-start_number", "0", samples / "%02d.png"], check=True)
    for i, row in enumerate(clip["frames30"]):
        require((row["deg"], row["n"]) == (30*i, 15*i), view)
        if samples:
            png = samples / f"{i:02}.png"
            require(sha(png.read_bytes()) == row["png"], f"{png}: use the reference FFmpeg 8.1.1")
        if phase == "after" and i in (3, 9):
            require(sha((folder / view / f"{30*i:03}.png").read_bytes()) == row["png"], view)
    print(phase, view, "180 frames")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--extract", type=Path, help="New directory outside Artwork for 120 PNGs")
    output = parser.parse_args().extract
    if output:
        output = output.resolve()
        if output.exists() or output.is_relative_to(ROOT):
            parser.error("Choose a new directory outside Artwork")
        output.mkdir(parents=True)
    record = read(SCENE / "provenance.json")
    for name, expected in record["previews"].items():
        require(Path(name).name == name and sha((SCENE / name).read_bytes()) == expected, name)
    for ref in ("limited.png", "turn.png"):
        path = SCENE.parent / ref
        if path.is_file():
            require(sha(path.read_bytes()) == record["references"][path.relative_to(ROOT).as_posix()], ref)
        else:
            print("Artwork reference not included in this copy:", ref)
    inspection = read(SCENE / "proof/after/inspection.json")
    handoff = read(SCENE / "proof/after/handoff.json")
    final = record["rounds"]["after"]
    require(final["models"] == inspection["files"]
            and handoff["source_sha256"] == final["models"]["RainPost.blend"], "master")
    require({p.name: sha(p.read_bytes().replace(b"\r\n", b"\n")) for p in RECIPE.glob("*.py")}
            == final["source"], "recipe")
    for name in ("RainPost", "Courier"):
        check_glb(name, inspection, handoff)
    for phase in ("before", "second", "after"):
        clips = record["rounds"][phase]["clips"]
        views = ["figure", "parts", "scene"] + (["daydream"] if phase == "after" else [])
        require(set(clips) == set(views), phase)
        for view in views:
            check_movie(phase, view, clips[view], output)


if __name__ == "__main__":
    main()
