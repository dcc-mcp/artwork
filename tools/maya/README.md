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

## Earlier production lessons

The window capture, production lesson and technical reel show the previous headphone design. They are preserved as historical evidence. Do not replace their original footage or timing receipts when updating the rig.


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

## Current rig and orbit verification

Xiao C is a boy. Set `XiaoC_Master_CTRL.bodyFit` (Training fit) to 0 for his round default and 1 for the active silhouette. The Tunic target precedes skinning. Its core band narrows by 15% on X and 10% on Z. The 19 face targets are counted separately. The two raised ear arcs face forward and share the headphone transform. To build only his three documents, use `build.py out/single --session single --actor C` with a fresh output directory.

All paths below are relative to the package root. Use independent batch processes with isolated Maya preferences and temporary directories. Keep all intermediate plates and NumPy caches outside the delivery. In a source checkout use the reviewed twelve-file project for the first two commands. In kit 09, substitute `studio/production/maya` for `out/MayaStudio`. Use a copy for verify.py, which writes the twelve readback records. The checked five source scenes remain a subset of that inventory.

```sh
mayapy tools/maya/verify.py out/MayaStudio --check-only
mayapy tools/maya/check_fit.py out/MayaStudio out/body-fit.json
mayapy tools/maya/bake.py out/MayaStudio/scenes/DccBuddy_performance.mb out/motion
blender --background --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tools/maya/check_grip.py -- out/motion out/contacts.json
```

The Maya readback opens both solo and cast files, measures the same neutral vertices at five weights and checks a reset. For the two performance files it also compares 11 frames. The Blender audit checks triangulated contacts on every integer frame of the default performance. Distances from recorder vertices to the hand alone are not a surface intersection test.

## Reproduce the review in a separate working copy

The Maya scripts need the bundled Maya 2026 Python runtime with NumPy. Use Node with sharp and @resvg/resvg-js, FFmpeg and FFprobe. For the studio renders also include the two existing files `tools/promo/stage.py` and `tools/promo/orbit.mjs`. Blender 5.1.1 uses OptiX by default. Add --cpu if required. The historical recordings and the current source scenes have different hashes. Retain the reviewed review/ tree in out/previous before any promotion. For fresh builds compare geometry again and issue new receipts.

```sh
mayapy tools/maya/review.py out/MayaStudio/scenes/DccBuddy_rig.mb out/trio-r2 --take figures --frames 180 --resolution 1920x1080
mayapy tools/maya/review.py out/MayaStudio/scenes/DccBuddy_rig.mb out/props-r2 --take props --frames 180 --resolution 1920x1080
mayapy tools/maya/review.py out/MayaStudio/scenes/DccBuddy_rig.mb out/ensemble-r2 --take ensemble --frames 180 --resolution 1920x1080
mayapy tools/maya/review.py out/MayaStudio/scenes/XiaoC_rig.mb out/regular-r2 --take figures --frames 360 --resolution 1080x1080 --fit 0
mayapy tools/maya/review.py out/MayaStudio/scenes/XiaoC_rig.mb out/active-r2 --take figures --frames 360 --resolution 1080x1080 --fit 1
blender --background --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tools/maya/cycles_compare.py -- out/motion out/camera-first
node tools/promo/orbit.mjs out/camera-first
blender --background --factory-startup --disable-autoexec --offline-mode --python-exit-code 1 --python tools/promo/stage.py -- out/motion out/clay-c-r4 --width 1920 --samples 18 --shots orbit
node tools/promo/orbit.mjs out/clay-c-r4
```

Inspect 12 decoded views per take, both profiles at native resolution and the assembly in motion. Keep the original MB files unchanged. In the new working copy, after matching the scene inventory and reviewing the captures, run:

```sh
node tools/maya/evidence.mjs --build out out/previous out/camera-first
node tools/maya/evidence.mjs --verify
```

The second command is read-only and needs no capture folder. It decodes all 18 shipped movies including the previous issue, compares sample PNG digests, checks the contact records and retains the separate four-group contract of tools/motion.test.mjs. The previous camera replay uses the current performance. The historic single-ear renders remain in review/history. See the [angle log](../../studio/production/maya/review/README.md). Do not reuse this edition's hashes after edits.

## Historical 3D avatar workflow

Run the commands below only in a separate copy. They overwrite the current 2D atlas, manifest and preview. For the conversation UI use `node tools/cel/check.mjs` and `node tools/cel/states.mjs verify` in the full Artwork project. The Maya performance and turntables remain independent 3D assets.

`avatar.py` samples the actual controls of the three separate neutral rigs. `dispatch.py` in tools/promo renders the two work actions of the original paper-theatre armatures. Use the reviewed Blender master from the Paper Theatre kit. Then assemble with Sharp and inspect the decoded output. The test run writes only a sample grid and must use a separate destination. The atlas and its ABI are documented in [conversation motion](../../studio/portraits/README.md).

```text
mayapy tools/maya/avatar.py out/MayaStudio/scenes out/humans --size 384
blender --background --factory-startup --disable-autoexec theatre.blend --python-exit-code 1 --python tools/promo/dispatch.py -- out/pets-60 --size 384 --samples 18
node tools/atlas.mjs out build
node tools/atlas.mjs out verify
node tools/promo/portraits.mjs
```

The working copies of the sequential PNGs, raw WGC footage, logs, preferences, model caches and build directories are private scratch. Only the reviewed product assets, scrubbed recordings and compact evidence belong in Studio.
