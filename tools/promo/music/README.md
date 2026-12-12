# Keyframe Flight · DCC Buddy

This directory contains the original score, instruments, timeline and mastering code for the [60-second delivery](../../../output/film/DCC-Buddy-60s-zh-CN.mp4). It requires no recordings, plugins, downloaded packages, soundfonts or cloud services.

## Render locally

Use Python 3.10 or later, a C++17 compiler, FFmpeg and FFprobe on the local PATH. The reference print used Python 3.12, LLVM-MinGW Clang 23.1.6 and FFmpeg 8.1.1 on Windows. Set `CXX` to the compiler executable if needed. The Windows build uses a static MinGW toolchain.

Run from the repository root.

```sh
python tools/promo/music/render.py --verify-only
python tools/promo/music/render.py
```

The first command reads the delivery without changing it. The second compiles, synthesizes, masters, encodes, verifies and replaces the seven audio files and `QA.json`. Scratch files live in a temporary subdirectory of the delivery and are removed on completion. The hand-authored cue sheet and notes are preserved. Different compilers, math libraries or FLAC encoders can change the hashes of a rebuild.

## Edit the arrangement

- [composition.hpp](composition.hpp) contains the 30-bar harmonic chart, statement and return of the logo cell, written lead phrases, piano and string parts. Bars start at 1. Quarter offsets within each bar start at 0.
- [rhythm.hpp](rhythm.hpp) scores bass and drums on a sixteenth-note grid. It separates the optional Foley bus from tuned transitions and musical impacts.
- [voices.hpp](voices.hpp), [percussion.hpp](percussion.hpp) and [detail.hpp](detail.hpp) synthesize the instruments. The picked-string delay includes a fractional tuning correction. The bow desks have independent entrances and vibrato. The kit uses pitched membranes, filtered noise and inharmonic metal modes.
- [dsp.hpp](dsp.hpp) contains the oscillators, seeded variation, filters, stereo delay and room networks. [score.cpp](score.cpp) handles the mix, compression, look-ahead peak control, DC removal and PCM24 quantization. Each instrument bus carries its own effects. The summed integer samples become the master. Foley has a separate print.
- [render.py](render.py) checks the format and length of every stream, reads the input loudness and true peak from FFmpeg, checks mono compatibility and the final silence, and decodes and sums all five music stems for a byte-level comparison with the master.

At 48 kHz, a quarter note takes 24,000 frames, a sixteenth takes 6,000 and a bar takes 96,000. Timing variations are applied within phrases. Section boundaries remain fixed. The [cue map](../../../output/film/cue-map.csv) lists the exclusive out points for all eight sections. Review the [origin notes](../../../output/film/LICENSE-NOTES.md) with the delivery.
