# Houdini 22 Production Assets — Voxy Classic (KineFX + Vellum Cloth)

Authoritative Houdini 22.0 procedural rigging, facial expression, and Vellum Cloth production package for **Voxy Classic**, built directly from the shared cross-DCC FBX model (`models/voxy_classic_model.bgeo.sc`) so Maya, Blender 5.1, and Houdini 22 share the exact same hero silhouette.

## Contents

- `models/voxy_classic_model.bgeo.sc` — Clean rig-free Voxy Classic hero mesh (`Y=0`, `+Z` forward, frozen transforms).
- Generated scene (`scenes/voxy_classic_houdini22_vellum.hip`, built cleanly via `hython tools/houdini/build_voxy_classic_houdini.py` without host-specific CPIO metadata):
  - **KineFX Biharmonic Rig** (`kinefx::jointcapturebiharmonic`) + rigid single-joint weights (`rigid_limb_weights`) preserving spherical floating paws, feet, and 3D crown volume.
  - **Procedural Facial Expressions** (`facial_expression_anim`): periodic eye blinks, eye glance, and motion-synced mouth/blush animation.
  - **Vellum Cloth Cape** (`5.2 mm` uniform `remesh::2.0`, proxy body collider, `5` substeps, `100` constraint iterations, tucked arched collar and foot-clearing hem).
  - **Visible Rig Control Rings** (`/obj/voxy_rig_controls`) for interactive viewport review.
- `review/` — 6-angle turnaround & silhouette audit evidence (`BEFORE` vs `AFTER`) plus the 30 fps live Houdini 22 GUI showcase video:
  - `multiview_shaded_before.png` / `multiview_shaded_after.png`
  - `multiview_silhouette_before.png` / `multiview_silhouette_after.png`
  - `voxy-houdini22-capability-demo.mp4`
- Generator script: `../../../tools/houdini/build_voxy_classic_houdini.py`

## 6-Angle Silhouette Review Summary

| View | Before | After |
| :--- | :--- | :--- |
| Front (`0°`) | Left floating paw stretched via Biharmonic weight bleed; uneven cape edge | Rigid single-joint limb weights keep both paws perfectly spherical; clean foot negative space |
| Left / Right Profile (`±90°`) | Thin crown profile; boxy upper cape shelf; low hem dragging near ground | `1.45×` crown Z-depth volume; tucked collar below upper-back bevel; aerodynamic S-curve drape |
| Back (`180°`) & 3/4 Back (`142°`) | Droopy cape corners hid feet silhouette | Arched hem cleanly clears both feet with sealed top collar pin line (`@P.y > 0.107`) |

## Rebuilding the Scene & Cache

```bash
hython tools/houdini/build_voxy_classic_houdini.py
```


