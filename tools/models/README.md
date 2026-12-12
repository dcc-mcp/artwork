# Studio heroes

Run from the artwork root in a fresh background process per line. Use the Blender executable discovered by the CLI in place of `blender` when it is outside PATH. The output directory is [studio/production/models](../../studio/production/models).

```sh
dccmcp list
dccmcp discover --dcc-type blender
blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/models/heroes.py
blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/models/pm.py
blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/models/proof.py
blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/models/proof.py -- pm
blender -b -t 10 --factory-startup --python-exit-code 1 -P tools/models/verify.py
```

Local run used dccmcp 0.23.4 for discovery (zero live registry entries), Blender 5.1.1 and its installed dcc_mcp_blender 0.1.43 package. The build calls the adapter's in-process `_rigging_ops.create_armature`, `bind_mesh_to_armature` and `_interchange_ops.export_gltf` functions. These internal APIs can vary by adapter version. Blender Python and BMesh create the geometry, place joints, weight vertices, author actions, save and reopen files, import GLBs and render Cycles proofs. No live gateway, application UI, downloaded assets or runtime installation. Uncompressed native saves clear the default Documents folder string, then reopen before export.

## Stage contract

Both heroes use metric units, feet at the origin, Blender front toward −Y, glTF front toward +Z. The 21-joint FK skeleton uses segmented, rigid 1.0 skin weights for a toy-like silhouette. Each idle loops over frames 1–65, each action over 1–49 at 24 fps, with a repeated endpoint. The action editor opens on idle. Set the playback end to 49 for the shorter action.

| Files | Rig | Actions | Attached prop |
| --- | --- | --- | --- |
| xiao_l.blend / xiao_l.glb | XiaoL_Rig | XiaoL_Idle, XiaoL_Action | Socket_Keyboard → Prop_Keyboard |
| xiao_x.blend / xiao_x.glb | XiaoX_Rig | XiaoX_Idle, XiaoX_Action | Socket_Pencil → Prop_Pencil |

Both sockets exist on both rigs. Socket_Keyboard follows the character's left hand, Socket_Pencil the right. Replace a prop by parenting the new mesh to the socket and copying the original prop's local transform. In Blender the bone-parent origin is at the tail, so set local translation to (0, −bone.length, 0) and rotation to identity. In a glTF runtime use the existing prop's local rotation (+90° X) and zero translation. Keep unit scale. A different grip may need an artistic offset.

The standalone pm_clock.glb, pm_sand_timer.glb, pm_calendar.glb and pm_coin_purse.glb each hold one mesh at its grip. The falling coin is part of the purse mesh. Timer glass uses alpha blending. These are static props. The PM proof imports the four exported files into a transient scene. The hero proofs use the native files at idle frame 1 and action frame 23.

## Review

- References in studio/art/sources are turn.png, cover.png, cast.png, gear.png and pm1.png. Colors and identity extras use studio/system.json. All geometry is procedural and editable. Materials use flat PBR values without external maps or a UV atlas.
- The build validates closed edges, positive total volume and face areas, then tests isolated posed vertices and reset before keying and again after reopening.
- verify.py checks joint and skin data, clip names, endpoint closure, sampled grip travel before and after GLB import, global scaling, both sockets with each PM mesh on 小X, local path leakage and the decimal 25 MB limit. The largest measured native versus GLB grip discrepancy was below 0.000001 m. It also tests the original keyboard and pencil against their respective Portrait meshes at every whole frame of both native clips using triangle BVH overlap.
- Intended overlaps at articulated seams and clothing layers are present. No continuous collision test, finger IK, cross-engine transparency check or print preparation. Review heroes.png, action.png, reverse.png and pm_props.png for the rendered surfaces.
