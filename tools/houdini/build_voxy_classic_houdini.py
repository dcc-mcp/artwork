import json
import math
import os
import hou

_REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
_HOUDINI_DIR = os.path.join(_REPO_ROOT, "studio", "production", "houdini")
FBX_MODEL = os.path.join(_HOUDINI_DIR, "models", "voxy_classic_model.bgeo.sc")
OUT_HIP = os.path.join(_HOUDINI_DIR, "scenes", "voxy_classic_houdini22_vellum.hip")
CACHE_DIR = os.path.join(_HOUDINI_DIR, "scenes", "cache")


def set_parm(node, name, val):
    p = node.parm(name)
    if p is not None:
        p.set(val)
        return True
    pt = node.parmTuple(name)
    if pt is not None:
        pt.set(val)
        return True
    return False


def build_scene():
    hou.hipFile.clear(suppress_save_prompt=True)
    hou.setFps(30)
    hou.playbar.setFrameRange(1, 180)
    hou.playbar.setPlaybackRange(1, 180)
    hou.setFrame(1)

    obj = hou.node("/obj")
    geo = obj.createNode("geo", "voxy_classic_houdini22")

    # =========================================================================
    # STAGE 1: Authoritative Original Voxy Classic Model (FBX from Maya/Blender)
    # Exact bbox: X[-0.1025..0.1025], Y[0.0002..0.1727], Z[-0.0568..0.0657]
    # =========================================================================
    fbx_read = geo.createNode("file", "voxy_model_fbx")
    fbx_read.parm("file").set(FBX_MODEL.replace("\\", "/"))

    # Assign exact original Voxy Classic material palette onto @Cd + create clean part groups
    mat_wr = geo.createNode("attribwrangle", "voxy_original_colors")
    mat_wr.setInput(0, fbx_read)
    mat_wr.parm("class").set(1)  # Primitives
    mat_wr.parm("snippet").set(
        'string m = s@shop_materialpath;\n'
        'string n = s@name;\n'
        'vector col = set(0.14, 0.78, 0.94);\n'
        'if (find(m, "bodyPrimary") >= 0) col = set(0.11, 0.80, 0.88);\n'
        'else if (find(m, "bodySecondary") >= 0) col = set(0.11, 0.56, 0.90);\n'
        'else if (find(m, "crownBand") >= 0) col = set(0.92, 0.66, 0.10);\n'
        'else if (find(m, "crown") >= 0) col = set(0.99, 0.82, 0.16);\n'
        'else if (find(m, "eyeSclera") >= 0) col = set(0.98, 0.99, 1.00);\n'
        'else if (find(m, "pupil") >= 0) col = set(0.08, 0.12, 0.22);\n'
        'else if (find(m, "catchlight") >= 0) col = set(1.00, 1.00, 1.00);\n'
        'else if (find(m, "blush") >= 0) col = set(0.99, 0.55, 0.50);\n'
        'else if (find(m, "mouth") >= 0) col = set(0.07, 0.11, 0.20);\n'
        'else if (find(m, "paw") >= 0) col = set(0.95, 0.97, 0.99);\n'
        'else if (find(m, "footRim") >= 0) col = set(0.10, 0.58, 0.86);\n'
        'else if (find(m, "foot") >= 0) col = set(0.13, 0.78, 0.88);\n'
        '@Cd = col;\n'
        'if (find(n, "C_body_geo") >= 0) @group_body = 1;\n'
        'if (find(n, "C_crown_geo") >= 0) @group_crown = 1;\n'
        'if (find(n, "L_paw_geo") >= 0) @group_paw_L = 1;\n'
        'if (find(n, "R_paw_geo") >= 0) @group_paw_R = 1;\n'
        'if (find(n, "L_foot_geo") >= 0) @group_foot_L = 1;\n'
        'if (find(n, "R_foot_geo") >= 0) @group_foot_R = 1;\n'
        'if (find(n, "eyeSclera") >= 0 || find(n, "pupil") >= 0 || find(n, "catchlight") >= 0) @group_eyes = 1;\n'
        'if (find(n, "pupil") >= 0 || find(n, "catchlight") >= 0) @group_pupils = 1;\n'
        'if (find(n, "C_mouth_geo") >= 0) @group_mouth = 1;\n'
        'if (find(n, "blush") >= 0) @group_blush = 1;\n'
    )

    # Silhouette Polish 1: Give the iconic 3-prong crown richer 3D side-profile volume (gently scale Z depth + seat flush on head)
    crown_vol = geo.createNode("attribwrangle", "crown_silhouette_volume")
    crown_vol.setInput(0, mat_wr)
    crown_vol.parm("snippet").set(
        'int prims[] = pointprims(0, @ptnum);\n'
        'int p0 = len(prims) > 0 ? prims[0] : -1;\n'
        'if (p0 >= 0 && inprimgroup(0, "crown", p0)) {\n'
        '    // Thicken Z depth 1.45x around crown center so Left/Right side profile reads as a solid 3D crown\n'
        '    @P.z *= 1.45;\n'
        '    @P.y -= 0.0025;\n'
        '}\n'
    )

    # Promote primitive @Cd to point @Cd for smooth Vulkan viewport display & KineFX deform
    prom_cd = geo.createNode("attribpromote", "promote_cd_to_pts")
    prom_cd.setInput(0, crown_vol)
    set_parm(prom_cd, "inname", "Cd")
    set_parm(prom_cd, "inclass", 1)   # Primitive
    set_parm(prom_cd, "outclass", 2)  # Point

    norm_model = geo.createNode("normal", "voxy_clean_normals")
    norm_model.setInput(0, prom_cd)
    set_parm(norm_model, "cuspangle", 42.0)

    out_model = geo.createNode("null", "OUT_VOXY_MODEL")
    out_model.setInput(0, norm_model)

    # =========================================================================
    # STAGE 2: Silhouette-Refined Hero Cape (tucked below upper-back bevel, arched hem clears feet!)
    # =========================================================================
    cape_grid = geo.createNode("grid", "cape_base_grid")
    cape_grid.parm("orient").set("xy")
    cape_grid.parmTuple("size").set((0.104, 0.098))
    set_parm(cape_grid, "rows", 22)
    set_parm(cape_grid, "cols", 18)

    cape_shape = geo.createNode("attribwrangle", "cape_taper_and_pleats")
    cape_shape.setInput(0, cape_grid)
    cape_shape.parm("snippet").set(
        'float u_norm = clamp(abs(@P.x) / 0.052, 0.0, 1.0);\n'
        'float v_norm = fit(@P.y, -0.049, 0.049, 0.0, 1.0);\n'
        '// Narrower tucked collar (0.70x) flaring gracefully to 1.18x at the hem\n'
        'float width_scale = lerp(1.18, 0.70, v_norm);\n'
        '@P.x *= width_scale;\n'
        '// Arched hem clears feet cleanly (Y=0.032 center -> 0.040 outer corners, NO droopy spikes!)\n'
        'float hem_arch = (1.0 - v_norm) * 0.009 * pow(u_norm, 1.8);\n'
        'float collar_tuck = v_norm * 0.004 * (1.0 - u_norm * u_norm);\n'
        '@P.y = lerp(0.031, 0.118, v_norm) + hem_arch - collar_tuck;\n'
        '// Graceful aerodynamic S-curve sweep in side profile (tucked flush at collar Z=-0.058 -> flowing to -0.094)\n'
        'float s_curve = 0.034 * pow(1.0 - v_norm, 1.45);\n'
        'float pleats = 0.005 * cos(@P.x * 46.0) * (1.0 - v_norm * 0.75);\n'
        '@P.z = -0.058 - s_curve + pleats;\n'
    )

    cape_remesh = geo.createNode("remesh::2.0", "cape_highres_remesh")
    cape_remesh.setInput(0, cape_shape)
    set_parm(cape_remesh, "targetsize", 0.0052)
    set_parm(cape_remesh, "iterations", 3)

    cape_uv = geo.createNode("uvunwrap", "cape_uv")
    cape_uv.setInput(0, cape_remesh)

    cape_col = geo.createNode("attribwrangle", "cape_hero_color")
    cape_col.setInput(0, cape_uv)
    cape_col.parm("snippet").set(
        'float v_norm = clamp(fit(@P.y, 0.030, 0.118, 0.0, 1.0), 0.0, 1.0);\n'
        'vector deep_red = set(0.78, 0.13, 0.11);\n'
        'vector bright_red = set(0.93, 0.21, 0.15);\n'
        'vector gold_trim = set(0.99, 0.80, 0.18);\n'
        'vector base = lerp(deep_red, bright_red, v_norm);\n'
        'float trim_mask = 1.0 - smooth(0.04, 0.09, v_norm);\n'
        '@Cd = lerp(base, gold_trim, trim_mask);\n'
    )

    cape_pin_grp = geo.createNode("groupexpression", "cape_pin_top_group")
    cape_pin_grp.setInput(0, cape_col)
    set_parm(cape_pin_grp, "grouptype", 1)
    set_parm(cape_pin_grp, "groupname1", "pin_top")
    set_parm(cape_pin_grp, "snippet1", "@P.y > 0.107")

    out_cape_rest = geo.createNode("null", "OUT_CAPE_REST")
    out_cape_rest.setInput(0, cape_pin_grp)

    # =========================================================================
    # STAGE 3: KineFX Skeleton + Biharmonic Capture + Facial Expressions + Motion
    # Fitted to exact FBX proportions (height 0.1727m, paw X=+/-0.088, foot X=+/-0.032)
    # =========================================================================
    skel_py = geo.createNode("python", "voxy_kinefx_skeleton")
    skel_py.parm("python").set(
        "node = hou.pwd()\n"
        "geo = node.geometry()\n"
        "geo.addAttrib(hou.attribType.Point, 'name', '')\n"
        "joints = [\n"
        "    ('root',   (0.0, 0.000, 0.000), None),\n"
        "    ('hips',   (0.0, 0.028, 0.000), 'root'),\n"
        "    ('spine',  (0.0, 0.078, 0.000), 'hips'),\n"
        "    ('chest',  (0.0, 0.126, 0.000), 'spine'),\n"
        "    ('crown',  (0.0, 0.156, 0.000), 'chest'),\n"
        "    ('foot_L', (0.032, 0.011, 0.004), 'hips'),\n"
        "    ('foot_R', (-0.032, 0.011, 0.004), 'hips'),\n"
        "    ('paw_L',  (0.088, 0.062, 0.006), 'spine'),\n"
        "    ('paw_R',  (-0.088, 0.062, 0.006), 'spine'),\n"
        "]\n"
        "pt_map = {}\n"
        "for name, pos, parent in joints:\n"
        "    pt = geo.createPoint()\n"
        "    pt.setPosition(pos)\n"
        "    pt.setAttribValue('name', name)\n"
        "    pt_map[name] = pt\n"
        "for name, pos, parent in joints:\n"
        "    if parent is not None:\n"
        "        poly = geo.createPolygon(is_closed=False)\n"
        "        poly.addVertex(pt_map[parent])\n"
        "        poly.addVertex(pt_map[name])\n"
    )

    rig_doc = geo.createNode("kinefx::rigdoctor", "kinefx_rigdoctor")
    rig_doc.setInput(0, skel_py)
    set_parm(rig_doc, "inittransforms", 1)
    set_parm(rig_doc, "reorient", 0)

    biharmonic = geo.createNode("kinefx::jointcapturebiharmonic", "kinefx_biharmonic_capture")
    biharmonic.setInput(0, out_model)
    biharmonic.setInput(1, rig_doc)
    biharmonic.setInput(2, rig_doc)

    # Silhouette Polish 2: Enforce 100% rigid single-joint weights on detached floating paws, feet & crown
    # so spherical paws NEVER stretch into teardrops during waving/hopping.
    # jointcapturebiharmonic emits a PACKED boneCapture attribute. Bonedeform only reads that
    # packed array, so writing loose boneCapture_index/boneCapture_data on top of it has no effect.
    # The correct contract is: unpack -> edit loose capture arrays -> repack. Joints are addressed
    # by name via boneCapture_pCaptPath, never by hard-coded array positions.
    capture_unpack = geo.createNode("captureattribunpack", "kinefx_capture_unpack")
    capture_unpack.setInput(0, biharmonic)
    set_parm(capture_unpack, "attrib", "boneCapture")

    rigid_w = geo.createNode("attribwrangle", "rigid_limb_weights")
    rigid_w.setInput(0, capture_unpack)
    rigid_w.parm("snippet").set(
        'int prims[] = pointprims(0, @ptnum);\n'
        'int p0 = len(prims) > 0 ? prims[0] : -1;\n'
        'if (p0 >= 0) {\n'
        '    string target = "";\n'
        '    if (inprimgroup(0, "paw_L", p0)) target = "paw_L";\n'
        '    else if (inprimgroup(0, "paw_R", p0)) target = "paw_R";\n'
        '    else if (inprimgroup(0, "foot_L", p0)) target = "foot_L";\n'
        '    else if (inprimgroup(0, "foot_R", p0)) target = "foot_R";\n'
        '    else if (inprimgroup(0, "crown", p0)) target = "crown";\n'
        '    if (target != "") {\n'
        '        string paths[] = detail(0, "boneCapture_pCaptPath");\n'
        '        int target_idx = -1;\n'
        '        for (int i = 0; i < len(paths); i++) {\n'
        '            if (paths[i] == target) target_idx = i;\n'
        '        }\n'
        '        if (target_idx >= 0) {\n'
        '            i[]@boneCapture_index = array(target_idx);\n'
        '            f[]@boneCapture_data = array(1.0);\n'
        '        }\n'
        '    }\n'
        '}\n'
    )

    capture_repack = geo.createNode("captureattribpack", "kinefx_capture_repack")
    capture_repack.setInput(0, rigid_w)
    set_parm(capture_repack, "attrib", "boneCapture")

    cape_capture = geo.createNode("kinefx::jointcaptureproximity", "cape_pin_capture")
    cape_capture.setInput(0, out_cape_rest)
    cape_capture.setInput(1, rig_doc)

    # Time-dependent facial expressions AFTER the capture is repacked so FEM weights cook ONCE!
    expr_wr = geo.createNode("attribwrangle", "facial_expression_anim")
    expr_wr.setInput(0, capture_repack)
    expr_wr.parm("snippet").set(
        'float f = @Frame;\n'
        'float t = (f - 1.0) / 30.0;\n'
        'float b1 = exp(-pow((f - 26.0) / 2.2, 2.0));\n'
        'float b2 = exp(-pow((f - 90.0) / 2.2, 2.0));\n'
        'float b3 = exp(-pow((f - 156.0) / 2.2, 2.0));\n'
        'float blink = clamp(b1 + b2 + b3, 0.0, 1.0);\n'
        'float hop_env = smooth(46.0, 58.0, f) * (1.0 - smooth(104.0, 118.0, f));\n'
        'float spin_env = smooth(115.0, 130.0, f) * (1.0 - smooth(150.0, 162.0, f));\n'
        'float wave_env = smooth(8.0, 18.0, f) * (1.0 - smooth(38.0, 48.0, f)) + smooth(156.0, 168.0, f);\n'
        'float glance_x = sin(t * 2.4) * 0.0036 * (1.0 - hop_env);\n'
        'int prims[] = pointprims(0, @ptnum);\n'
        'int p0 = len(prims) > 0 ? prims[0] : -1;\n'
        'if (p0 >= 0) {\n'
        '    if (inprimgroup(0, "eyes", p0)) {\n'
        '        float sy = lerp(1.0, 0.14, blink) * (1.0 - 0.12 * wave_env);\n'
        '        @P.y = 0.080 + (@P.y - 0.080) * sy;\n'
        '        if (inprimgroup(0, "pupils", p0)) {\n'
        '            @P.x += glance_x;\n'
        '            @P.y += 0.002 * hop_env;\n'
        '        }\n'
        '    }\n'
        '    if (inprimgroup(0, "mouth", p0)) {\n'
        '        float wide = 1.0 + 0.22 * hop_env + 0.15 * wave_env - 0.28 * spin_env;\n'
        '        float tall = 1.0 + 0.42 * hop_env + 0.55 * spin_env + 0.15 * wave_env;\n'
        '        @P.x *= wide;\n'
        '        @P.y = 0.056 + (@P.y - 0.056) * tall + 0.0018 * wave_env;\n'
        '    }\n'
        '    if (inprimgroup(0, "blush", p0)) {\n'
        '        @P.y += 0.0025 * (hop_env + wave_env);\n'
        '    }\n'
        '}\n'
    )

    anim_skel = geo.createNode("attribwrangle", "kinefx_procedural_anim")
    anim_skel.setInput(0, rig_doc)
    anim_skel.parm("snippet").set(
        'float f = @Frame;\n'
        'float t = (f - 1.0) / 30.0;\n'
        'float idle_env = 1.0 - smooth(42.0, 52.0, f);\n'
        'float wave1 = smooth(8.0, 16.0, f) * (1.0 - smooth(36.0, 46.0, f));\n'
        'float hop_env = smooth(46.0, 56.0, f) * (1.0 - smooth(104.0, 116.0, f));\n'
        'float spin_env = smooth(112.0, 154.0, f);\n'
        'float spin_active = smooth(112.0, 122.0, f) * (1.0 - smooth(148.0, 158.0, f));\n'
        'float hero_env = smooth(154.0, 168.0, f);\n'
        '\n'
        'float idle_breathe = idle_env * sin(t * 4.2) * 0.004;\n'
        'float bounce = hop_env * abs(sin(t * 8.2)) * 0.046 + spin_active * 0.015 + idle_breathe;\n'
        'float sway_x = hop_env * sin(t * 4.1) * 0.028;\n'
        'float run_z  = hop_env * sin(t * 4.1) * 0.022;\n'
        'float yaw_deg = 360.0 * spin_env + idle_env * sin(t * 2.2) * 14.0 + hop_env * sin(t * 4.1) * 20.0 - 14.0 * hero_env;\n'
        'float pitch_deg = hop_env * (13.0 + 8.0 * cos(t * 8.2)) + spin_active * 9.0 + 5.0 * hero_env;\n'
        'float roll_deg = idle_env * sin(t * 2.2) * 6.0 + hop_env * sin(t * 4.1) * 10.0;\n'
        '\n'
        'matrix3 r_yaw = ident();\n'
        'rotate(r_yaw, radians(yaw_deg), {0,1,0});\n'
        'matrix3 r_body = ident();\n'
        'rotate(r_body, radians(pitch_deg), {1,0,0});\n'
        'rotate(r_body, radians(roll_deg), {0,0,1});\n'
        '\n'
        'vector p_orig = @P;\n'
        'vector pivot = {0, 0.028, 0};\n'
        'vector local_p = p_orig - pivot;\n'
        'matrix3 xform = r_yaw;\n'
        'if (s@name != "root") {\n'
        '    local_p = local_p * r_body;\n'
        '    xform = r_body * r_yaw;\n'
        '}\n'
        'if (s@name == "paw_L") {\n'
        '    float w_lift = (wave1 + hero_env) * (0.036 + 0.012 * sin(t * 16.0));\n'
        '    local_p += set(0.010 * (wave1 + hero_env) + spin_active * 0.018, hop_env * 0.028 * sin(t * 8.2) + w_lift, hop_env * 0.018 * cos(t * 8.2) + 0.018 * (wave1 + hero_env));\n'
        '} else if (s@name == "paw_R") {\n'
        '    local_p += set(-spin_active * 0.018, -hop_env * 0.028 * sin(t * 8.2) + 0.012 * hero_env, -hop_env * 0.018 * cos(t * 8.2));\n'
        '} else if (s@name == "foot_L") {\n'
        '    local_p += set(0.0, hop_env * max(0.0, sin(t * 8.2)) * 0.020, hop_env * sin(t * 8.2) * 0.022);\n'
        '} else if (s@name == "foot_R") {\n'
        '    local_p += set(0.0, hop_env * max(0.0, -sin(t * 8.2)) * 0.020, -hop_env * sin(t * 8.2) * 0.022);\n'
        '}\n'
        '@P = (local_p * r_yaw) + pivot + set(sway_x, bounce, run_z);\n'
        '3@transform = 3@transform * xform;\n'
    )

    body_deform = geo.createNode("bonedeform", "voxy_bonedeform")
    body_deform.setInput(0, expr_wr)
    body_deform.setInput(1, rig_doc)
    body_deform.setInput(2, anim_skel)

    out_voxy_anim = geo.createNode("null", "OUT_VOXY_ANIM")
    out_voxy_anim.setInput(0, body_deform)

    proxy_blast = geo.createNode("blast", "collider_body_only")
    proxy_blast.setInput(0, out_voxy_anim)
    set_parm(proxy_blast, "group", "body")
    set_parm(proxy_blast, "negate", 1)
    proxy_peak = geo.createNode("peak", "collider_safety_offset")
    proxy_peak.setInput(0, proxy_blast)
    set_parm(proxy_peak, "dist", 0.0020)
    out_collider = geo.createNode("null", "OUT_COLLIDER_PROXY")
    out_collider.setInput(0, proxy_peak)

    cape_pin_deform = geo.createNode("bonedeform", "cape_pin_target_deform")
    cape_pin_deform.setInput(0, cape_capture)
    cape_pin_deform.setInput(1, rig_doc)
    cape_pin_deform.setInput(2, anim_skel)

    out_cape_pin = geo.createNode("null", "OUT_CAPE_PIN_TARGET")
    out_cape_pin.setInput(0, cape_pin_deform)

    # =========================================================================
    # STAGE 4: High-Detail Hero Vellum Cloth Simulation + .bgeo.sc Cache
    # =========================================================================
    v_cloth = geo.createNode("vellumconstraints", "vellum_cloth_cfg")
    v_cloth.setInput(0, out_cape_pin)
    v_cloth.setInput(2, out_collider)
    set_parm(v_cloth, "constrainttype", "cloth")
    set_parm(v_cloth, "stretchstiffness", 2e7)
    set_parm(v_cloth, "bendstiffness", 0.0012)
    set_parm(v_cloth, "benddampingratio", 0.03)
    set_parm(v_cloth, "thickness", 0.0020)
    set_parm(v_cloth, "mass", 0.26)

    v_pin = geo.createNode("vellumconstraints", "vellum_pin_shoulders")
    v_pin.setInput(0, v_cloth, 0)
    v_pin.setInput(1, v_cloth, 1)
    v_pin.setInput(2, out_collider)
    set_parm(v_pin, "constrainttype", "pin")
    set_parm(v_pin, "grouptype", 1)
    set_parm(v_pin, "group", "pin_top")
    set_parm(v_pin, "matchanimation", 1)

    v_solver = geo.createNode("vellumsolver", "vellum_cape_solver")
    v_solver.setInput(0, v_pin, 0)
    v_solver.setInput(1, v_pin, 1)
    v_solver.setInput(2, out_collider)
    set_parm(v_solver, "substeps", 5)
    set_parm(v_solver, "constraintiterations", 100)
    set_parm(v_solver, "collisionpasses", 8)
    set_parm(v_solver, "damping", 0.015)
    dopnet = v_solver.node("dopnet1")
    if dopnet is not None:
        force_out = dopnet.node("force_output")
        if force_out is not None:
            wind = dopnet.createNode("popwind", "cape_breeze_wind")
            wind.parmTuple("wind").set((0.32, 0.16, -1.10))
            set_parm(wind, "amp", 0.90)
            set_parm(wind, "swirlsize", 0.15)
            set_parm(wind, "airresist", 1.15)
            prev_in = force_out.inputs()[0] if force_out.inputs() else None
            if prev_in is not None:
                wind.setInput(0, prev_in)
            force_out.setInput(0, wind)

    v_post = geo.createNode("vellumpostprocess", "cape_smooth_thicken")
    v_post.setInput(0, v_solver, 0)
    v_post.setInput(1, v_solver, 1)
    v_post.setInput(2, v_solver, 2)
    set_parm(v_post, "subdivide", 1)
    set_parm(v_post, "depth", 1)
    set_parm(v_post, "doextrude", 1)
    set_parm(v_post, "extrude_scale", 0.26)
    set_parm(v_post, "computenormals", 1)

    out_cape_sim = geo.createNode("null", "OUT_CAPE_SIM")
    out_cape_sim.setInput(0, v_post)

    final_merge = geo.createNode("merge", "merge_hero_and_cape")
    final_merge.setInput(0, out_voxy_anim)
    final_merge.setInput(1, out_cape_sim)

    os.makedirs(CACHE_DIR, exist_ok=True)
    cache_pattern = os.path.join(CACHE_DIR, "voxy_hero.$F4.bgeo.sc").replace("\\", "/")

    rop_geo = geo.createNode("rop_geometry", "bake_hero_cache")
    rop_geo.setInput(0, final_merge)
    rop_geo.parm("sopoutput").set(cache_pattern)
    rop_geo.parm("trange").set(1)
    for fp in ("f1", "f2", "f3"):
        rop_geo.parm(fp).deleteAllKeyframes()
    rop_geo.parmTuple("f").set((1, 180, 1))
    rop_geo.render(frame_range=(1, 180))

    file_read = geo.createNode("file", "cached_voxy_vellum")
    cache_read = os.path.join(CACHE_DIR, "voxy_hero.$F4.bgeo.sc").replace("\\", "/")
    file_read.parm("file").set(cache_read)

    out_final = geo.createNode("null", "OUT_FINAL_HERO")
    out_final.setInput(0, file_read)
    out_final.setDisplayFlag(True)
    out_final.setRenderFlag(True)

    # Color-code key pipeline nodes so Houdini 22 Node Graph reads super clearly!
    fbx_read.setColor(hou.Color((0.20, 0.72, 0.92)))
    out_model.setColor(hou.Color((0.20, 0.72, 0.92)))
    expr_wr.setColor(hou.Color((0.95, 0.55, 0.78)))
    biharmonic.setColor(hou.Color((0.28, 0.82, 0.42)))
    v_cloth.setColor(hou.Color((0.96, 0.56, 0.16)))
    v_solver.setColor(hou.Color((0.95, 0.36, 0.14)))
    out_final.setColor(hou.Color((0.98, 0.80, 0.16)))
    geo.layoutChildren()

    # =========================================================================
    # STAGE 5: Visible KineFX Rig Controls Overlay (fitted to exact FBX scale!)
    # =========================================================================
    ctrl_geo = obj.createNode("geo", "voxy_rig_controls")
    om = ctrl_geo.createNode("object_merge", "fetch_anim_skel")
    om.parm("objpath1").set(anim_skel.path())
    om.parm("xformtype").set(1)

    ctrl_py = ctrl_geo.createNode("python", "build_rig_ctrl_rings")
    ctrl_py.setInput(0, om)
    ctrl_py.parm("python").set(
        "import math\n"
        "node = hou.pwd()\n"
        "geo = node.geometry()\n"
        "src_pts = {p.attribValue('name'): p.position() for p in geo.points()}\n"
        "geo.clear()\n"
        "geo.addAttrib(hou.attribType.Point, 'Cd', (1.0, 1.0, 1.0))\n"
        "def add_ring(center, radius, axis, col, segs=32):\n"
        "    poly = geo.createPolygon(is_closed=True)\n"
        "    cx, cy, cz = center\n"
        "    for i in range(segs):\n"
        "        a = 2.0 * math.pi * i / segs\n"
        "        ca, sa = math.cos(a) * radius, math.sin(a) * radius\n"
        "        if axis == 'y': pos = (cx + ca, cy, cz + sa)\n"
        "        elif axis == 'z': pos = (cx + ca, cy + sa, cz)\n"
        "        else: pos = (cx, cy + ca, cz + sa)\n"
        "        pt = geo.createPoint()\n"
        "        pt.setPosition(pos)\n"
        "        pt.setAttribValue('Cd', col)\n"
        "        poly.addVertex(pt)\n"
        "if 'root' in src_pts:\n"
        "    add_ring(src_pts['root'], 0.125, 'y', (1.0, 0.82, 0.12))\n"
        "if 'spine' in src_pts:\n"
        "    add_ring(src_pts['spine'], 0.102, 'y', (0.15, 0.88, 1.0))\n"
        "if 'crown' in src_pts:\n"
        "    add_ring(src_pts['crown'], 0.048, 'y', (1.0, 0.72, 0.18))\n"
        "if 'paw_L' in src_pts:\n"
        "    add_ring(src_pts['paw_L'], 0.030, 'x', (0.98, 0.32, 0.72))\n"
        "if 'paw_R' in src_pts:\n"
        "    add_ring(src_pts['paw_R'], 0.030, 'x', (0.32, 0.96, 0.56))\n"
    )
    ctrl_wire = ctrl_geo.createNode("polywire", "ctrl_ring_tubes")
    ctrl_wire.setInput(0, ctrl_py)
    set_parm(ctrl_wire, "radius", 0.0018)
    set_parm(ctrl_wire, "div", 6)
    ctrl_out = ctrl_geo.createNode("null", "OUT_RIG_CONTROLS")
    ctrl_out.setInput(0, ctrl_wire)
    ctrl_out.setDisplayFlag(True)
    ctrl_out.setRenderFlag(True)

    # Centered Hero 3/4 Camera framed cleanly on original FBX Voxy (height 0.173m)
    cam = obj.createNode("cam", "hero_cam")
    cam.parmTuple("t").set((0.36, 0.21, 0.44))
    cam.parmTuple("r").set((-13.0, 38.5, 0.0))
    set_parm(cam, "focal", 42.0)
    set_parm(cam, "resx", 1280)
    set_parm(cam, "resy", 720)

    # Bright Studio 3-Point + Skylight Viewport Lighting
    key_l = obj.createNode("hlight::2.0", "key_light")
    key_l.parmTuple("t").set((0.8, 1.2, 1.1))
    key_l.parmTuple("r").set((-36.0, 34.0, 0.0))
    set_parm(key_l, "light_intensity", 2.4)
    key_l.parmTuple("light_color").set((1.0, 0.98, 0.94))

    fill_l = obj.createNode("hlight::2.0", "fill_light")
    fill_l.parmTuple("t").set((-0.9, 0.7, 0.9))
    fill_l.parmTuple("r").set((-22.0, -45.0, 0.0))
    set_parm(fill_l, "light_intensity", 1.35)
    fill_l.parmTuple("light_color").set((0.88, 0.94, 1.0))

    rim_l = obj.createNode("hlight::2.0", "rim_light")
    rim_l.parmTuple("t").set((-0.6, 0.9, -0.9))
    rim_l.parmTuple("r").set((-30.0, -142.0, 0.0))
    set_parm(rim_l, "light_intensity", 1.8)

    env_l = obj.createNode("envlight", "studio_skylight")
    set_parm(env_l, "light_intensity", 0.65)

    obj.layoutChildren()

    # Read-back verification: unpack the repacked capture and assert the rigid groups really
    # carry a single joint with full weight. This catches silent loose-array writes (the P0 bug).
    verify_unpack = geo.createNode("captureattribunpack", "verify_rigid_capture")
    verify_unpack.setInput(0, capture_repack)
    set_parm(verify_unpack, "attrib", "boneCapture")
    verify_wr = geo.createNode("attribwrangle", "verify_rigid_capture_weights")
    verify_wr.setInput(0, verify_unpack)
    verify_wr.parm("snippet").set(
        'string paths[] = detail(0, "boneCapture_pCaptPath");\n'
        'string target = "";\n'
        'int prims[] = pointprims(0, @ptnum);\n'
        'int p0 = len(prims) > 0 ? prims[0] : -1;\n'
        'if (p0 >= 0) {\n'
        '    if (inprimgroup(0, "crown", p0)) target = "crown";\n'
        '    else if (inprimgroup(0, "paw_L", p0)) target = "paw_L";\n'
        '    else if (inprimgroup(0, "paw_R", p0)) target = "paw_R";\n'
        '    else if (inprimgroup(0, "foot_L", p0)) target = "foot_L";\n'
        '    else if (inprimgroup(0, "foot_R", p0)) target = "foot_R";\n'
        '}\n'
        's@rigid_target = target;\n'
        'int ok = 1;\n'
        'if (target != "") {\n'
        '    int ti = -1;\n'
        '    for (int i = 0; i < len(paths); i++) if (paths[i] == target) ti = i;\n'
        '    int idx[] = i[]@boneCapture_index;\n'
        '    float w[] = f[]@boneCapture_data;\n'
        '    if (ti < 0 || len(idx) != 1 || idx[0] != ti || len(w) != 1 || abs(w[0] - 1.0) > 1e-6) ok = 0;\n'
        '}\n'
        'i@rigid_ok = ok;\n'
    )
    verify_wr.cook()
    vg = verify_wr.geometry()
    if vg is None:
        raise RuntimeError("Rigid capture read-back failed: no geometry")
    expected = ("crown", "paw_L", "paw_R", "foot_L", "foot_R")
    counts = {name: 0 for name in expected}
    failures = {name: 0 for name in expected}
    for point in vg.points():
        target = point.attribValue("rigid_target")
        if target in counts:
            counts[target] += 1
            if point.attribValue("rigid_ok") != 1:
                failures[target] += 1
    for name in expected:
        if counts[name] == 0:
            raise RuntimeError("Rigid capture read-back: empty group " + name)
        if failures[name]:
            raise RuntimeError(
                "Rigid capture read-back failed for %s: %d/%d points not rigid"
                % (name, failures[name], counts[name])
            )
    print("VOXY_RIGID_CAPTURE_VERIFIED:", json.dumps({"groups": list(expected), "points": counts}))
    verify_wr.setDisplayFlag(False)

    os.makedirs(os.path.dirname(OUT_HIP), exist_ok=True)
    hou.hipFile.save(OUT_HIP)
    print("VOXY_H22_FBX_BAKED_OK:", json.dumps({"hip": OUT_HIP, "cache": CACHE_DIR, "frames": 180}))


build_scene()


