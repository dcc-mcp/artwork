# DCC Buddy design decisions

Before designing or changing a DCC-MCP interface or visual, read `README.md`,
`studio/system.json`, `studio/ui/README.md`, `studio/ui/tokens.css` and
`studio/brand/README.md` in **dcc-mcp/artwork**. Reuse shared components and
semantic tokens across desktop, mobile, web and embedded DCC panels. Adapt the
layout to actual space, DPI and input method. Pin the source version and file
SHA-256 values downstream.

For an embedded panel, use the native controls and live theme first.
Resolve `studio/ui/hosts/profiles.json` by `hosts[].id`, `aliasIds` or a
verified `aliases` match. Use that host's `defaultTheme` and explicit
light or dark defaults only for missing values. Match native color, hover,
focus, selection, density and DPI. Respect `reserve` and `submitMode` in
their keyboard scope. Restore `focus` on exit. Require a documented profile
and native comparison before claiming support for another host.

Paths below start at `studio/`. Treat design targets and verified product behavior separately.

## Identity and lettering

- Write **DCC Buddy** in product UI, service display names, documentation, captions and package listings. Use `dcc-buddy`, `DCC_BUDDY` or `DccBuddy` for new product identifiers in the appropriate convention. Preserve existing CLI, package, repository, environment, IPC and schema identifiers, HTTP body fields and third-party names. DCC-MCP remains the organization and protocol name. DCC-CUA identifies the control technology.
- Select the surface before the theme. Use `family` for the organization, the DCC Buddy companion emblem and wordmark for the product, `desktop` only for its designated application assets and `cua` for the control tooling. Check the named source before copying. If the product asset still has an earlier caption, keep the correct product name in text and report the missing revision. Never substitute a pet for the product mark.
- Keep the master geometry intact. Use original artwork of an operation and the actual host name, such as Maya or Blender. Omit vendor marks, imitation icons, trademark silhouettes, old templates and sampled preview colors. Any independently requested exception needs a permitted source and separate review.
- Use **Buddy Ink Display** at weight 650 from 28 px for short Latin and Chinese titles. Check the glyph inventory and composed line breaks in `font/README.md`. Use Buddy Ink 400 for short crowded captions, platform fonts for body text, controls, dense tables or missing glyphs and monospace for code. Preserve outlined brand lettering. Check distribution rights before shipping fonts.
- For standalone DCC Buddy UI use `theme.light` or `theme.dark` from `system.json` and `ui/tokens.css`. Check text, secondary text and semantic status text against their actual backgrounds at 4.5:1 or better. Check controls and focus at 3:1 or better. Pair action, hover and pressed with onAction. Give success, warning and danger a label or symbol. Role hues and bright signal cyan are accents.

## People, dispatch and feedback

Use a **human portrait** in ordinary conversation, including tool planning, search, execution, waits and replies. Resolve `portraits/<profile>.json` and the image stem for the requested pose. A missing pose falls back to that person's neutral portrait plus a state label, then name or initials. Never silently substitute a pet or another person.

| Profile | Human | Pet during dispatch | Fixed cue |
| --- | --- | --- | --- |
| `classic` | 小L | 方糖 | crown |
| `fold` | 小X | 折角团 | tab on the character's left |
| `chick` | 小C | 小C | headset on the character's right |

The human states are `neutral` (the base image, also stored as `idle`), `thinking`, `searching`, `executing`, `waiting`, `success`, `failed`, `speaking` and `blink`. Use speaking only while speaking. A blink returns to the preceding state. Keep the underlying status readable. Only a matching successful readback earns success. Retain the cause and retry path on failure.

Show pets **only during an explicit, active MCP or CUA dispatch** with an attributable task. A running daemon, prompt mentioning a tool, ordinary chat, background probe or generic busy flag never qualifies. Keep conversation portraits human. On completion, cancellation, lost binding or return to chat, clear the overlay. Suppress it for clean observation, capture and human takeover. With reduced motion, use a still image and visible status text.

The protocol has eight roles. Keep `lead` for the owner and assign specialists only to actual subtasks. The seven variants are `model` 拓扑方糖, `rig` 关节豆, `skin` 笔尖团, `anim` 帧章, `param` 刻度团, `lookdev` 灯滴 and `code` 折页团. Profile keys are never new protocol roles. Use the complete `pets/<key>/` skin and `statusArt` mapping. Pet poses are `idle`, `look`, `work`, `happy` and `warn`. Preserve handedness and keep badges separate.

For specialist design review, check `studio/specialists/review.json` for each role's parent, candidate, five poses, sample sizes and approval state. Keep active skin selection on `studio/system.json` → `profiles[key].skin` until a reviewed change is adopted. Preserve the existing `agent-buddy.skin.v1` contract and IDs. Verify receiver support separately.

## Evidence

Use project **dcc-cua** first for application UI through the scoped DCC-MCP `ui-control` route. Before the first observation or input report `provider=dcc-cua runtime=<version> pid=<PID> hwnd=<HWND>` for the authorized target. If any field or route is missing, stop UI work and report the gap. Never switch to generic desktop or browser control. Offline design work needs no live host.

Record real demonstrations with **StageCut** on that exact window. Retain the raw take, action timestamps and matching readback. Inspect the final export and disclose edits. Label illustrations, replay and native captures separately.

For every 3D model, accessory and assembled scene follow `production/ORBIT.md`. Reopen the deliverable and render a full 360° baseline movie before fixing. Rotate a single model at fixed orthographic scale or orbit the camera around a frozen intact scene. Preserve occluders and supplement hidden parts. Verify the encoded movie with FFprobe, then decode it with FFmpeg at least every 30° from 0° through 330°, with no repeated end frame. Check 90° and 270° at native size. Compare each angle to its reference and previous version for silhouette, contact, assembly, penetration, occlusion and lighting. Label inferred views. Fix the editable source, re-export, reopen, re-render and repeat the same decoded comparisons. Preserve both movies, per-angle notes, source and export hashes, settings, unresolved defects and unverified receivers. Geometry changes invalidate previous evidence. A hero image or process recording cannot satisfy this check.

Record the parent version, input paths and SHA-256, actual use, changes including colors, minimum-size proof and review status. Design drafts establish neither release nor user approval.

## Motion and evidence

Give only the active conversation portrait the locally pinned motion URL. Read the checked `portraits/motion/manifest.json` and `portraits/README.md`. Use row-major 128 px cells, 12 columns and 10 rows, at 60 samples/s over two seconds. Schedule on monotonic time and skip late frames. Hold the last cell for success and failure. Hide old work imagery on cancellation or completion. Leave historical messages still. Respect the user's choice of system, on or off and keep hidden/offscreen canvases paused. Retain a static fallback on load or decode failure. Quote a measured callback or display rate separately from the source cadence.

The three profiles are Xiao L / 方糖 (code), Xiao X / 折角团 (art), and Xiao C / 小C (sound and review). The seven current specialist designs use two color planes and two eyes. Reserve their tools for work. See `specialists/README.md` and `production/maya/README.md` for reuse and the six attachment points. Check both sides of the head and the hand grips against decoded frames.

## Pinned inputs

Studio 0.2.0-rc.1 · candidate

Host profiles SHA-256 `81d6c9b9827cd7f1555f905634cba81936ce7d347f32ccc5e488b86bfea2584a`
