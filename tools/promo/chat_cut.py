"""Conform the approved R4 cut with a fresh two-dimensional chat scene. Python 3.12."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
BASE = {
    "zh": "001ebc42dfe0372565e541b36a395bbb1af64f5624575809a4a7a7c3c3a247b9",
    "en": "62ad830dcac4de1128921c8ac12dec3e6e2cdb4e1f1af8dbc8e4e599eb5325d7",
}
CEL = {
    "idle": "59c1901c713873dec9c748b2bc5c2bbe307b0a5ceb983c68e82798f23f44d281",
    "thinking": "cd1d10bb29854719c4d3ac864541c6b8b9d467bc86afa498902c934b1dfff454",
    "searching": "4a72c4383abce06d1d6dc9cf3a866af85a72266763d3b6ec9d3357cfd43b1d69",
    "mcp": "4d0645ce47cde339cdef9bd9103370c00fb3cdb5b265445a9b920eccd1d5074e",
}


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def stream(path, count):
    report = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-of", "json", "-show_data_hash", "sha256",
        "-show_entries", "stream=nb_frames,avg_frame_rate,start_pts,time_base,extradata_hash", path])
    video, = json.loads(report)["streams"]
    if (int(video["nb_frames"]), video["avg_frame_rate"], video["time_base"], video["start_pts"]) != (
            count, "60/1", "1/15360", 0):
        raise ValueError(f"Timing mismatch: {path.name}")
    return video["extradata_hash"]


def run(*args, cwd):
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-nostdin", "-n", *args], check=True, cwd=cwd)


def conform(source, dest, lang):
    tag = "DCC-Buddy-60s-" + ("zh-CN" if lang == "zh" else "en")
    original = source / (tag + ".mp4")
    if digest(original) != BASE[lang]:
        raise ValueError("Only the approved pre-chat R4 cut has these splice points")
    fingerprint = stream(original, 3600)
    shot = dest / ("chat-" + lang)
    inventory = json.loads((shot / "inventory.json").read_bytes())
    if (inventory["lang"], inventory["mode"], inventory["conversation"]) != (lang, "chat", CEL):
        raise ValueError("Unexpected chat inputs")
    work = dest / ("master-" + lang)
    work.mkdir()
    # Split at the first IDRs at or after the two cuts. Normalize the first edit list.
    run("-i", original, "-map", "0:v:0", "-c:v", "copy", "-f", "segment",
        "-segment_frames", "600,1084", "-reset_timestamps", "1", "part-%d.mp4", cwd=work)
    run("-i", "part-0.mp4", "-c:v", "copy", "head.mp4", cwd=work)
    # Frames 1080–1083 are the original moving wipe, predicted from the old chat GOP.
    run("-ss", "18", "-i", original, "-an", "-frames:v", "4", "-vf", "setsar=0",
        "-c:v", "libx264", "-preset", "fast", "-threads", "7", "-crf", "14",
        "-x264-params", "qpmin=0:qpmax=0", "-pix_fmt", "yuv420p", "-color_primaries", "bt709",
        "-color_trc", "bt709", "-colorspace", "bt709", "wipe.mp4", cwd=work)
    shutil.copyfile(shot / "picture.mp4", work / "chat.mp4")
    parts = [("head.mp4", 600), ("chat.mp4", 480), ("wipe.mp4", 4), ("part-2.mp4", 2516)]
    for filename, count in parts:
        if stream(work / filename, count) != fingerprint:
            raise ValueError(f"AVC settings differ: {filename}")
    (work / "timeline.ffconcat").write_text("ffconcat version 1.0\n" +
        "".join(f"file {name}\nduration {n / 60:.9f}\n" for name, n in parts), encoding="ascii", newline="\n")
    run("-f", "concat", "-auto_convert", "0", "-i", "timeline.ffconcat", "-c:v", "copy",
        "-movflags", "+faststart", "picture.mp4", cwd=work)
    stream(work / "picture.mp4", 3600)
    shutil.copyfile(source / (tag + ".srt"), work / (lang + ".srt"))
    subprocess.run(["node", HERE / "master.mjs", work, dest / "film", lang, "--approved-film", source],
                   check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    source, dest = args.source.resolve(), args.output.resolve()
    if dest.exists() or dest.is_relative_to(source):
        parser.error("Use a fresh work directory outside the approved film directory")
    for lang in BASE:
        tag = "zh-CN" if lang == "zh" else "en"
        if digest(source / f"DCC-Buddy-60s-{tag}.mp4") != BASE[lang]:
            parser.error("Source SHA-256 mismatch")
    (dest / "film").mkdir(parents=True)
    for lang in BASE:
        subprocess.run(["node", HERE / "film.mjs", ".", dest / ("chat-" + lang), lang, "chat"], check=True)
        conform(source, dest, lang)


if __name__ == "__main__":
    main()
