"""Render and verify the original DCC Buddy score. Only stdlib and local executables."""
from __future__ import annotations

import argparse
import array
import csv
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

SOURCE = Path(__file__).resolve().parent
DEST = SOURCE.parents[2] / "output" / "kits" / "Film" / "audio"
RATE, SECONDS = 48_000, 60
FRAMES = RATE * SECONDS
MASTER = "DCC-Buddy-60s.wav"
EFFECTS = "DCC-Buddy-Foley-60s.wav"
PARTS = ["01-Keys-and-hook", "02-Strings-and-synths", "03-Bass", "04-Drums",
         "05-Swells-and-chimes"]
SECTIONS = [0, 4, 10, 18, 30, 40, 48, 54, 60]
GAIN_DB, CEILING_DB = 2.94, -1.90


def require(condition: bool, message: str) -> None:
    if not condition:
        raise RuntimeError(message)


def run(*args: object, work: Path | None = None, log: bool = False) -> bytes:
    env = os.environ.copy()
    if work:
        env.update(TMP=str(work), TEMP=str(work), TMPDIR=str(work))
    command = [str(x) for x in args]
    result = subprocess.run(command, cwd=work, env=env, capture_output=True, check=False)
    if result.returncode:
        raise RuntimeError(command[0] + " failed\n" + result.stderr.decode(errors="replace")[-3000:])
    return result.stderr if log else result.stdout


def ff(*args: object, log: bool = False) -> bytes:
    return run("ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-v",
               "info" if log else "error", "-threads", "1", "-filter_threads", "1",
               "-filter_complex_threads", "1", *args, log=log)


def mix_inputs(paths: list[Path]) -> list[str]:
    args = [word for path in paths for word in ("-i", str(path))]
    if len(paths) == 1:
        return args
    # Mix decoded integers in double precision, with neither scaling nor normalisation.
    buses = "".join(f"[{i}:a]aformat=sample_fmts=dbl[b{i}];" for i in range(len(paths)))
    buses += "".join(f"[b{i}]" for i in range(len(paths)))
    buses += f"amix=inputs={len(paths)}:normalize=0:duration=first"
    return args + ["-filter_complex", buses]


def measure(paths: list[Path]) -> dict[str, float]:
    # Read the INPUT fields of loudnorm. Its processed output is discarded.
    args = mix_inputs(paths)
    analyzer = "loudnorm=I=-14:TP=-1.4:LRA=8:print_format=json"
    if len(paths) == 1:
        args += ["-af", analyzer]
    else:
        args[-1] += "," + analyzer
    log = ff(*args, "-f", "null", "-", log=True).decode(errors="replace")
    values = json.loads(log[log.rindex("{"):log.rindex("}") + 1])
    return {"integrated_lufs": float(values["input_i"]), "true_peak_dbtp": float(values["input_tp"]),
            "range_lu": float(values["input_lra"])}


def probe(path: Path) -> dict:
    data = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-of", "json", path))
    require(len(data["streams"]) == 1, f"unexpected streams in {path.name}")
    s = data["streams"][0]
    bits = int(s.get("bits_per_raw_sample", s["bits_per_sample"]))
    require(s["codec_name"] == ("flac" if path.suffix == ".flac" else "pcm_s24le"),
            f"unexpected encoding in {path.name}")
    require(s["channels"] == 2 and int(s["sample_rate"]) == RATE and bits == 24,
            f"invalid format in {path.name}")
    require(s["time_base"] == "1/48000" and int(s["duration_ts"]) == FRAMES,
            f"invalid duration in {path.name}")
    return {"codec": s["codec_name"], "samples_per_channel": int(s["duration_ts"]),
            "bytes": path.stat().st_size, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def db2(energy: float) -> float:
    return round(10.0 * math.log10(max(energy, 1e-15)), 2)


def verify_cues(path: Path) -> None:
    with path.open("r", encoding="utf-8-sig", newline="") as handle:
        cues = list(csv.DictReader(handle))
    require(len(cues) == len(SECTIONS)-1, "cue map must cover eight sections")
    for row, a, b in zip(cues, SECTIONS, SECTIONS[1:]):
        require(None not in row and all(row.values()), "incomplete cue")
        require(float(row["in_seconds"]) == a and float(row["out_seconds"]) == b,
                "edit boundary mismatch")
        require(int(row["first_sample"]) == a*RATE and int(row["out_sample_exclusive"]) == b*RATE,
                "sample boundary mismatch")
        require(int(row["first_bar"]) == a//2+1 and int(row["last_bar"]) == b//2,
                "bar boundary mismatch")


def waveform(path: Path) -> dict:
    # Decode to signed 32-bit interleaved frames to inspect stereo and edit boundaries.
    samples = array.array("i")
    samples.frombytes(ff("-i", path, "-f", "s32le", "-c:a", "pcm_s32le", "-"))
    if sys.byteorder == "big":
        samples.byteswap()
    require(len(samples) == FRAMES*2, "short decoder output")
    total_l = total_r = total_lr = dc_l = dc_r = maximum = 0.0
    bars, sections = [], []
    corr = []
    for b in range(30):
        l2 = r2 = lr = 0.0
        for i in range(b*4*RATE, (b+1)*4*RATE, 2):
            l, r = samples[i]/2147483648.0, samples[i+1]/2147483648.0
            l2 += l*l
            r2 += r*r
            lr += l*r
            dc_l += l
            dc_r += r
            maximum = max(maximum, abs(l), abs(r))
        total_l += l2
        total_r += r2
        total_lr += lr
        corr.append(round(lr/math.sqrt(l2*r2), 4))
        bars.append((l2+r2)/(RATE*4))
    for a, b in zip(SECTIONS, SECTIONS[1:]):
        energy = sum(bars[a//2:b//2]) / ((b-a)//2)
        sections.append({"in_sec": a, "out_sec": b, "stereo_rms_dbfs": db2(energy)})
    last = next(i for i in range(FRAMES-1, 0, -1) if samples[2*i] or samples[2*i+1])
    require(not any(samples[2*int(59.8*RATE):]), "non-silent final 200 ms")
    require(59.64 < last/RATE < 59.8, "unexpected fade end")
    require(maximum < 1.0 and min(corr) > 0.0, "clip or anti-phase bar")
    rms = (total_l+total_r)/(2*FRAMES)
    peak = db2(maximum*maximum)
    require(max(abs(dc_l), abs(dc_r))/FRAMES < .0001, "excess DC")
    return {"sample_peak_dbfs": peak, "rms_dbfs": db2(rms), "crest_db": round(peak-db2(rms), 2),
            "left_right_correlation": round(total_lr/math.sqrt(total_l*total_r), 4),
            "minimum_bar_correlation": min(corr),
            "mono_fold_change_db": db2((total_l+total_r+2*total_lr)/(2*(total_l+total_r))),
            "side_to_mid_db": db2((total_l+total_r-2*total_lr)/(total_l+total_r+2*total_lr)),
            "dc_offset_max": round(max(abs(dc_l), abs(dc_r))/FRAMES, 10),
            "last_nonzero_sample_sec": round(last/RATE, 6), "silent_tail_frames": FRAMES-1-last,
            "sections": sections}


def verify(folder: Path) -> dict:
    master, fx = folder/MASTER, folder/EFFECTS
    stems = [folder/"stems"/(name+".flac") for name in PARTS]
    report = {"title": "Keyframe Flight", "product": "DCC Buddy", "bpm": 120, "meter": "4/4",
              "bars": 30, "duration_seconds": 60.0, "sample_rate": RATE, "bit_depth": 24,
              "channels": 2, "measurement": "FFmpeg loudnorm input, EBU R128, 192 kHz true peak",
              "files": {p.relative_to(folder).as_posix(): probe(p) for p in [master, fx, *stems]}}
    music = measure([master])
    combined = measure([master, fx])
    require(-14.3 <= music["integrated_lufs"] <= -13.7, "music outside loudness window")
    require(max(music["true_peak_dbtp"], combined["true_peak_dbtp"]) <= -1.05,
            "insufficient true-peak headroom")
    with wave.open(str(master), "rb") as w:
        raw = w.readframes(w.getnframes())
    summed = ff(*mix_inputs(stems), "-c:a", "pcm_s24le", "-f", "s24le", "-")
    require(raw == summed, "decoded stem sum does not null")
    report.update(music=music, music_plus_foley_unity=combined, foley=measure([fx]),
                  stem_sum_exact=True, waveform=waveform(master))
    return report


def render(work: Path) -> None:
    compiler = os.environ.get("CXX") or shutil.which("clang++") or shutil.which("g++")
    require(bool(compiler), "C++17 compiler missing")
    exe = work/("score.exe" if os.name == "nt" else "score")
    static = ["-static"] if os.name == "nt" else []
    run(compiler, "-std=c++17", "-O3", "-ffp-contract=off", "-Wall", "-Wextra",
        *static, SOURCE/"score.cpp", "-o", exe, work=work)
    run(exe, "synth", work=work)
    print(run(exe, "print", GAIN_DB, CEILING_DB, work=work).decode().strip(), flush=True)
    (work/"stems").mkdir()
    for name in PARTS:
        ff("-i", work/(name+".wav"), "-map_metadata", "-1", "-c:a", "flac",
           "-compression_level", "8", "-sample_fmt", "s32", "-bits_per_raw_sample", "24",
           "-metadata", "title=Keyframe Flight / "+name, work/"stems"/(name+".flac"))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true", help="check published audio and hashes")
    options = parser.parse_args()
    if options.verify_only:
        qa = verify(DEST)
        verify_cues(DEST/"cue-map.csv")
        baseline = json.loads((DEST/"QA.json").read_text(encoding="utf-8"))
        require(baseline["files"] == qa["files"], "audio differs from QA hashes")
    else:
        DEST.mkdir(parents=True, exist_ok=True)
        if (DEST/"cue-map.csv").exists():
            verify_cues(DEST/"cue-map.csv")
        with tempfile.TemporaryDirectory(dir=DEST, prefix=".score-") as tmp:
            work = Path(tmp)
            render(work)
            qa = verify(work)
            (DEST/"stems").mkdir(exist_ok=True)
            for file in qa["files"]:
                os.replace(work/file, DEST/file)
            (DEST/"QA.json").write_text(json.dumps(qa, indent=2)+"\n", encoding="utf-8")
    print(json.dumps({k: v for k, v in qa.items() if k != "files"}, indent=2))


if __name__ == "__main__":
    main()
