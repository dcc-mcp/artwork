# Design references · round 1

Reusable rules learned from the existing studio, expressed as candidate design
references. These are proposals for the character study only; they do not edit
the brand or UI systems.

## Family shape grammar

| Rule | Existing anchor | Candidate application |
| --- | --- | --- |
| Big clear head, compact body | two-heads-tall artisans | dragon heads are 55–63% of body width; sits at pet scale |
| One signature head anchor | gold crown, folded cyan tab, dual ear cups | exactly one horn cluster + one brow diamond per dragon |
| One square accent pin | amber square on the folded tab | `b-prism-fold` keeps a single amber square; others use one diamond |
| Thick-to-thin ink contour | aubergine ink outlines in the cel sheets | `#2b2340` at 2.4–3.6 units on all vectors |
| Two-step shading | flat cel shading | two-stop linear gradients on body / fin / horn, no photo texture |
| Paper-warm neutrals | `#FFFAF0`, `#FFF6E5`, `#FFFEF8` | white dragon bodies stay warm ivory, never pure white |
| Signal cyan + keyframe gold | `#16B9E6`, `#FFCB46` | cyan fins and whiskers; gold only on horn and one keyframe gem |

## Readability ladder (small icons first)

1. `50 × 50`: only head silhouette, horn, eyes and brow gem survive; no tail,
   whiskers or body markings.
2. `120 × 120`: head plus body and one tail curl read clearly.
3. `240 × 240`: full expression, paws, spine fins and accent props.
4. Cast / illustration: spiral, folded tab and paper crane scale props are
   introduced so the dragon matches the partners' narrative without adding a
   new logo or product mark.

## Expression semantics

Twelve drafts use one meaning word each so a sticker album can be reviewed for
duplicate or ambiguous entries. The mapping is in
[`source-record.json`](source-record.json) under `expression-draft` entries.
Emotion is carried by brows, eye aperture, mouth arc and a small color-coded
badge; no text is required inside the artwork for recognition, captions in the
contact sheet are review aids only.

## Turnaround and identity checks

Views are ordered `front`, `front 3/4`, `side`, `back`. The gold horn cluster,
brow diamond and cyan fins must stay on the same anatomical side through the
turn; back views intentionally drop facial features and keep only the spine
and horn silhouette. No view mirrors the design. Ear-opening direction rules for
the existing headset character are unchanged and are not applied to the dragon.

## Color inventory (candidate only)

| Token | Value | Use |
| --- | --- | --- |
| ink | `#2b2340` | contour, brows, pupils |
| ivory body | `#fff8ea` → `#e7eef0` | dragon body gradient |
| cloud blue | `#9ce8f5` → `#1078ad` | fins and whiskers |
| horn gold | `#fff3c9` → `#e79c31` | single head anchor |
| blush | `#f19d90` | cheeks, low-opacity radial |
| signal | `#16b9e6` | keyframe gem, spiral prop |
| night | `#20375a` → `#101c33` | dark theme preview only |

No token here is written to any shared theme file. If a candidate is approved
later, promotion into the design system is a separate, explicitly authorized
step.

## What a separate model workstream should wait for

The high-quality editable model, cloth and dynamics work should keep testing
against existing approved assets; the round-1 dragon designs are superseded
history and are not candidates for selection, so downstream character work
follows the commercial-rights gate and staged milestones in
[`../../character-identity-r2/docs/CONTINUATION-PLAN.md`](../../character-identity-r2/docs/CONTINUATION-PLAN.md).
The vector turnarounds here are 2D design references only: they are not
rigging-ready topology, UV layouts, cloth patterns or simulation inputs.
