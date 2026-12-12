"""Rebuild the final Rain Post in a fresh workspace outside Artwork."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
ART = HERE.parents[1]
SCENE = ART / "studio/wardrobe/rain/scene"
VIEWS = ("figure", "parts", "scene", "daydream")


def read(path):
    return json.loads(path.read_bytes())


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def validate(result):
    inspection = read(result / "inspection.json")
    handoff = read(result / "handoff.json")
    parent = read(SCENE / "proof/after/inspection.json")
    if handoff["native_nonmanifold_or_inconsistent_edges"]:
        raise ValueError("Unexpected edge issue")
    for pose in ("coffee", "daydream"):
        if inspection[pose]["graph_components"] != [285]:
            raise ValueError(f"Detached parts in {pose}")
    for name in ("RainPost", "Courier"):
        item = inspection[name]
        for key in ("meshes", "triangles", "controls", "morph_count"):
            if item[key] != parent[name][key]:
                raise ValueError(f"{name}: unexpected {key}")
        if not item["matching_nodes"]:
            raise ValueError(f"{name}: missing nodes")
        for pose in ("Coffee", "Daydream"):
            state = handoff[name][pose]
            if (not all(state["interfaces"].values()) or state["eye_caps_touching_face"]
                    or state["back_strap_hits_cape"] or state["max_local_bound_change_mm"] >= .001):
                raise ValueError(f"{name}: check {pose} assembly")
        expected = parent["files"][name + ".glb"]
        print(name, "matches archived bytes:", handoff[name]["sha256"] == expected)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New directory outside the checkout")
    parser.add_argument("--blender", default="blender")
    parser.add_argument("--movies", action="store_true", help="Also render four new 180-frame orbits")
    args = parser.parse_args()
    dest = args.output.resolve()
    if dest.is_relative_to(ART) or dest.exists():
        parser.error("Choose a new directory outside Artwork")
    recipe = HERE / "recipe"
    expected = read(SCENE / "provenance.json")["rounds"]["after"]["source"]
    actual = {p.name: hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
              for p in recipe.glob("*.py")}
    if actual != expected:
        raise ValueError("Recipe differs from reviewed source")
    work = dest / "RainPost"
    proof = work / "proof/after"
    proof.mkdir(parents=True)
    env = dict(os.environ, PYTHONDONTWRITEBYTECODE="1")
    for var in ("BLENDER_USER_RESOURCES", "BLENDER_USER_CONFIG", "BLENDER_USER_SCRIPTS",
                "BLENDER_USER_EXTENSIONS", "BLENDER_USER_DATAFILES", "TEMP", "TMP", "TMPDIR"):
        path = dest / "local" / var
        path.mkdir(parents=True)
        env[var] = str(path)
    cli = [args.blender, "--background", "--factory-startup", "--disable-autoexec",
           "--offline-mode", "--python-exit-code", "1", "-t", "10"]
    version = subprocess.check_output(cli + ["--version"], cwd=work, env=env)
    if not version.startswith(b"Blender 5.1.1 "):
        raise ValueError("Blender 5.1.1 required")
    source = work / "source"
    source.mkdir()
    for name in actual:
        shutil.copyfile(recipe / name, source / name)

    def run(script, *args):
        subprocess.run([*cli, "--python", source / script, "--", *args],
                       cwd=work, env=env, check=True)

    run("build.py", "model")
    run("inspect_model.py", "after")
    run("handoff.py")
    validate(proof)
    if args.movies:
        run("shoot.py", "after", *VIEWS)
        for view in VIEWS:
            movie = proof / (view + ".mp4")
            if sha(movie) != read(movie.with_suffix(".json"))["video"]:
                raise ValueError(view)
            samples = proof / view
            samples.mkdir()
            subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", movie,
                            "-vf", r"select=not(mod(n\,15))", "-fps_mode", "passthrough",
                            "-pix_fmt", "rgb24", "-start_number", "0", samples / "%02d.png"], check=True)
            if len(list(samples.glob("*.png"))) != 12:
                raise ValueError(view)
        print("Inspect 00 through 11 (0 to 330 degrees). New renders require a new review.")


if __name__ == "__main__":
    main()
