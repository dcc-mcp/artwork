# DCC Buddy character production

## Open an existing scene

Start with [the Maya project](../../studio/production/maya/README.md). For new work, reference the three-character rig or any single-character rig in a fresh scene. Keep the master files unchanged. The standalone examples use Maya 2026 with NumPy, the Maya API and Hardware 2.0. They need no third-party rig plug-in. Use a fresh directory per build. Keep the Maya preferences for the batch process separate from the artist's profile.

## Rebuild the documents

Use the Maya distribution's own `mayapy`. Commands are relative to the Artwork root. The main production and individual builds have different output directories. The latter writes subfolders L, X and C. Copy the three files from each subfolder and the three from cast into a project directory named scenes, alongside a sibling workspace.mel and images folder. The [readback checker](verify.py) expects that structure and checks all twelve documents.

```text
mayapy tools/maya/build.py out/cast
mayapy tools/maya/build.py out/single --session single
mayapy tools/maya/verify.py out/MayaStudio
```

The order is mesh, joint placement, blend shapes, normalized skin, direct joint tests, FK and IK, driver controls, test poses, rest reset, layers, keys and playback. The rig master has zero animation curves. Performance starts at frame 1 and ends at frame 144. Review deform joints separately from the auxiliary IK chains. Render and validate exported documents before promoting them.

## Record, inspect and repair

Use a fresh isolated Maya window with the project selected. Verify its native PID and HWND with the project DCC-CUA route. Report the provider, version and target binding before the first observation or input. Start the recording only after the exact-window image confirms it is the intended document and no modal is present. Keep the raw window recording and timing sidecar private.

The [live production](dcc_buddy/live.py) requires an empty, unsaved Maya scene in centimetres and a new output folder. The DCC-MCP Maya scripting tool can import the package from tools/maya, call `live.start(pathlib.Path(output))` once, and then `live.advance(index)` for each chapter 0 through 12. Check the returned chapter, scene basename, geometry, skin and controller counts after each step. Do not replay a command with unknown completion. Never reset an artist's document. Stop the exact-window capture and review every cut, title and crop. The StageCut builder [native.mjs](native.mjs) is calibrated to this recording's dimensions and checks the one-window proof. Use new crops and re-check privacy before processing different footage.

For the separate scripted lesson and technical reel, generate a new plate set. The default recording holds stills between construction events. Convert the linear frames to sRGB, then encode the recorded timestamps with StageCut.

```text
mayapy tools/maya/build.py out/take --session record
node tools/maya/plates.mjs out/take display
stagecut encode-capture out/take/plates.json -o out/edit/session.mp4 --fps 30 --json
ffmpeg -i out/edit/session.mp4 -vf scale=1536:864,pad=1920:1080:192:96:0x0D1728 -an -c:v libx264 -crf 14 -pix_fmt yuv420p out/edit/matte.mp4
```

Copy evidence.json and plates.json into out/edit. `node tools/maya/lesson.mjs out/edit` writes separate screenplays and subtitles for production and technical. Use `stagecut validate`, inspect representative `stagecut frame` output and use `stagecut render` to produce the video. Captured viewport footage, script-rendered plates and the [product film](../promo/README.md) have different purposes. No cursor or click is manufactured by any of these scripts.

## Orbit proof

Run [review.py](review.py) on the saved baseline and revised files for each of figures, props and ensemble. For the released Maya review, each turn uses 180 frames in six seconds. The tool encodes H.264, verifies the movie with FFprobe, decodes one frame per 30 degrees and records hashes. Inspect all 12 angles, especially the two profile views at source resolution. Preserve baseline files privately. The checked review and camera differences are in [the angle log](../../studio/production/maya/review/README.md).

```text
mayapy tools/maya/review.py out/cast/DccBuddy_rig.mb out/proof-figures --take figures --frames 180 --resolution 1920x1080
mayapy tools/maya/review.py out/cast/DccBuddy_rig.mb out/proof-props --take props --frames 180 --resolution 1920x1080
mayapy tools/maya/review.py out/cast/DccBuddy_rig.mb out/proof-ensemble --take ensemble --frames 180 --resolution 1920x1080
```

## Motion atlases

`avatar.py` samples the actual controls of the three separate neutral rigs. `dispatch.py` in tools/promo renders the two work actions of the original paper-theatre armatures. Use the reviewed Blender master from the Paper Theatre kit. Then assemble with Sharp and inspect the decoded output. The test run writes only a sample grid and must use a separate destination. The atlas and its ABI are documented in [conversation motion](../../studio/portraits/README.md).

```text
mayapy tools/maya/avatar.py out/MayaStudio/scenes out/humans --size 384
blender --background --factory-startup --disable-autoexec theatre.blend --python-exit-code 1 --python tools/promo/dispatch.py -- out/pets-60 --size 384 --samples 18
node tools/atlas.mjs out build
node tools/atlas.mjs out verify
node tools/promo/portraits.mjs
```

The working copies of the sequential PNGs, raw WGC footage, logs, preferences, model caches and build directories are private scratch. Only the reviewed product assets, scrubbed recordings and compact evidence belong in Studio.
