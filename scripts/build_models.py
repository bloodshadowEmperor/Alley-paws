import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = "/workspace/assets/models"
TEX_DIR = "/workspace/assets/textures"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.0, emission=None, emission_strength=0.0, tex_path=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if tex_path and os.path.exists(tex_path):
        img = bpy.data.images.load(tex_path, check_existing=True)
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        bsdf.inputs["Base Color"].default_value = color

    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    return mat


def bake_ao_and_uv(obj, tint=(1.0, 1.0, 1.0), bottom_dark=0.72, top_bright=1.08):
    """Apply simple vertical gradient AO vertex color ('Col') and box UV projection."""
    mesh = obj.data
    if not isinstance(mesh, bpy.types.Mesh):
        return

    # Ensure UV map
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")

    # Box-project UVs directly in bmesh so it works cleanly headless without edit-mode issues
    bm = bmesh.new()
    bm.from_mesh(mesh)
    uv_layer = bm.loops.layers.uv.verify()

    zs = [v.co.z for v in bm.verts]
    min_z = min(zs) if zs else 0.0
    max_z = max(zs) if zs else 1.0
    span_z = max(max_z - min_z, 1e-4)

    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x, co.y
            elif ax >= ay:
                u, v = co.y, co.z
            else:
                u, v = co.x, co.z
            loop[uv_layer].uv = (u * 0.75 + 0.5, v * 0.75 + 0.5)

    bm.to_mesh(mesh)
    bm.free()

    # Vertex color attribute for glTF COLOR_0
    if "Col" in mesh.color_attributes:
        col_attr = mesh.color_attributes["Col"]
    else:
        col_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")

    verts = mesh.vertices
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = verts[mesh.loops[li].vertex_index]
            t = (v.co.z - min_z) / span_z
            ao = bottom_dark + (top_bright - bottom_dark) * t
            col_attr.data[li].color = (
                min(1.0, tint[0] * ao),
                min(1.0, tint[1] * ao),
                min(1.0, tint[2] * ao),
                1.0,
            )


def finalize_mesh(obj, mat, tint=(1.0, 1.0, 1.0), smooth=True):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    bake_ao_and_uv(obj, tint=tint)


def add_rounded_box(name, size, loc=(0, 0, 0), bevel=0.05, segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel,
            segments=segments,
            affect="EDGES",
            clamp_overlap=True,
        )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    return obj


def add_capsule(name, radius, length, loc=(0, 0, 0), rot=(0, 0, 0), segs=12):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=radius)
    half = max(length * 0.5 - radius, 0.0)
    for v in bm.verts:
        if v.co.z > 0:
            v.co.z += half
        else:
            v.co.z -= half
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def add_sphere(name, radius, scale=(1, 1, 1), loc=(0, 0, 0), segs=14):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=segs // 2, radius=radius)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    return obj


def add_cylinder(name, r1, r2, depth, loc=(0, 0, 0), rot=(0, 0, 0), segs=16):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def make_empty(name, loc=(0, 0, 0), parent=None):
    emp = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(emp)
    emp.location = loc
    if parent:
        emp.parent = parent
    return emp


def ground_scene_to_zero():
    """Shift top-level objects in Z so overall min Z == 0."""
    bpy.context.view_layer.update()
    min_z = float("inf")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            for corner in obj.bound_box:
                w = obj.matrix_world @ Vector(corner)
                if w.z < min_z:
                    min_z = w.z
    if math.isfinite(min_z) and abs(min_z) > 1e-5:
        for obj in bpy.context.scene.objects:
            if obj.parent is None:
                obj.location.z -= min_z
    bpy.context.view_layer.update()


def export_glb(filename):
    ground_scene_to_zero()
    filepath = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=85,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color="ACTIVE",
    )
    print(f"Exported {filepath}")


# ---------------------------------------------------------------------------
# 1. STRAY CAT (facing +Y in Blender -> -Z / +Z in glTF, we align cleanly)
# Note: Blender +Y maps to glTF -Z! So building characters facing +Y in Blender
# means in Three.js they face -Z (forward into the alley!).
# ---------------------------------------------------------------------------
def build_cat():
    clear_scene()
    mat_fur = make_mat("CatFur", (0.88, 0.48, 0.22, 1.0), roughness=0.78)  # Warm ginger tabby
    mat_stripe = make_mat("CatStripe", (0.52, 0.24, 0.09, 1.0), roughness=0.82)
    mat_belly = make_mat("CatBelly", (0.98, 0.92, 0.84, 1.0), roughness=0.8)
    mat_ear_in = make_mat("CatEarIn", (0.95, 0.62, 0.62, 1.0), roughness=0.7)
    mat_eye = make_mat("CatEye", (0.28, 0.92, 0.45, 1.0), roughness=0.18, emission=(0.25, 0.9, 0.4, 1.0), emission_strength=0.6)
    mat_pupil = make_mat("CatPupil", (0.05, 0.05, 0.06, 1.0), roughness=0.15)
    mat_nose = make_mat("CatNose", (0.95, 0.48, 0.52, 1.0), roughness=0.5)
    mat_collar = make_mat("CatCollar", (0.18, 0.68, 0.72, 1.0), roughness=0.45)

    root = make_empty("CatRoot", (0, 0, 0))

    # Torso (nimble arched feline body)
    body = add_capsule("CatBody", 0.21, 0.68, loc=(0, 0, 0.42), rot=(math.radians(90), 0, 0))
    body.scale = (0.92, 1.0, 1.05)
    bpy.context.view_layer.update()
    finalize_mesh(body, mat_fur)
    body.parent = root

    # Cream chest tuft
    chest = add_sphere("CatChest", 0.17, scale=(0.85, 0.9, 1.05), loc=(0, 0.24, 0.39))
    finalize_mesh(chest, mat_belly)
    chest.parent = root

    # Tabby back stripes
    for i, y_pos in enumerate((-0.14, 0.0, 0.13)):
        st = add_sphere(f"Stripe_{i}", 0.185, scale=(1.02, 0.28, 0.55), loc=(0, y_pos, 0.53))
        finalize_mesh(st, mat_stripe)
        st.parent = root

    # Collar with tiny gold bell
    collar = add_cylinder("Collar", 0.16, 0.16, 0.05, loc=(0, 0.28, 0.49), rot=(math.radians(52), 0, 0), segs=16)
    finalize_mesh(collar, mat_collar)
    collar.parent = root

    # Head pivot at neck
    head_pivot = make_empty("HeadPivot", (0, 0.34, 0.56), parent=root)

    head = add_sphere("CatHead", 0.205, scale=(1.08, 0.96, 0.94), loc=(0, 0.05, 0.05))
    finalize_mesh(head, mat_fur)
    head.parent = head_pivot

    muzzle = add_sphere("CatMuzzle", 0.11, scale=(1.15, 0.85, 0.72), loc=(0, 0.20, 0.0))
    finalize_mesh(muzzle, mat_belly)
    muzzle.parent = head_pivot

    nose = add_sphere("CatNose", 0.032, scale=(1.2, 0.8, 0.8), loc=(0, 0.285, 0.035))
    finalize_mesh(nose, mat_nose)
    nose.parent = head_pivot

    # Pointed Ears
    for side in (-1, 1):
        ear = add_cylinder(f"Ear_{side}", 0.085, 0.012, 0.19, loc=(side * 0.13, 0.02, 0.22), rot=(math.radians(8), side * math.radians(-18), 0), segs=8)
        finalize_mesh(ear, mat_fur)
        ear.parent = head_pivot

        ear_in = add_cylinder(f"EarIn_{side}", 0.052, 0.008, 0.13, loc=(side * 0.13, 0.05, 0.21), rot=(math.radians(10), side * math.radians(-18), 0), segs=8)
        finalize_mesh(ear_in, mat_ear_in)
        ear_in.parent = head_pivot

        eye = add_sphere(f"Eye_{side}", 0.048, scale=(0.95, 0.75, 1.08), loc=(side * 0.09, 0.21, 0.085))
        finalize_mesh(eye, mat_eye)
        eye.parent = head_pivot

        pupil = add_sphere(f"Pupil_{side}", 0.026, scale=(0.6, 0.7, 1.15), loc=(side * 0.095, 0.242, 0.085))
        finalize_mesh(pupil, mat_pupil)
        pupil.parent = head_pivot

    # Tail pivot at rear of body (curves up jauntily!)
    tail_pivot = make_empty("TailPivot", (0, -0.32, 0.48), parent=root)
    t1 = add_capsule("TailSeg1", 0.045, 0.28, loc=(0, -0.09, 0.10), rot=(math.radians(-42), 0, 0), segs=10)
    finalize_mesh(t1, mat_fur)
    t1.parent = tail_pivot
    t2 = add_capsule("TailSeg2", 0.042, 0.26, loc=(0, -0.17, 0.28), rot=(math.radians(-12), 0, 0), segs=10)
    finalize_mesh(t2, mat_stripe)
    t2.parent = tail_pivot
    t3 = add_sphere("TailTip", 0.045, scale=(1, 1, 1.2), loc=(0, -0.18, 0.42), segs=10)
    finalize_mesh(t3, mat_belly)
    t3.parent = tail_pivot

    # 4 Articulated Legs with white paws
    leg_defs = [
        ("LegFL", (-0.11, 0.20, 0.34)),
        ("LegFR", (0.11, 0.20, 0.34)),
        ("LegBL", (-0.12, -0.20, 0.35)),
        ("LegBR", (0.12, -0.20, 0.35)),
    ]
    for lname, pos in leg_defs:
        piv = make_empty(lname, pos, parent=root)
        leg = add_capsule(f"{lname}_Mesh", 0.052, 0.30, loc=(0, 0, -0.15), segs=10)
        finalize_mesh(leg, mat_fur)
        leg.parent = piv
        paw = add_sphere(f"{lname}_Paw", 0.058, scale=(1.0, 1.25, 0.72), loc=(0, 0.02, -0.30), segs=10)
        finalize_mesh(paw, mat_belly)
        paw.parent = piv

    export_glb("cat.glb")


# ---------------------------------------------------------------------------
# 2. GUARD DOG (chunky angry bulldog/mastiff facing +Y in Blender -> -Z in glTF)
# ---------------------------------------------------------------------------
def build_dog():
    clear_scene()
    mat_coat = make_mat("DogCoat", (0.36, 0.25, 0.19, 1.0), roughness=0.82)
    mat_chest = make_mat("DogChest", (0.58, 0.46, 0.36, 1.0), roughness=0.84)
    mat_collar = make_mat("DogCollar", (0.78, 0.14, 0.14, 1.0), roughness=0.45)
    mat_spike = make_mat("DogSpike", (0.82, 0.85, 0.90, 1.0), roughness=0.28, metallic=0.8)
    mat_eye_w = make_mat("DogEyeW", (0.98, 0.94, 0.82, 1.0), roughness=0.3)
    mat_eye_r = make_mat("DogEyeR", (0.92, 0.18, 0.12, 1.0), roughness=0.2, emission=(0.9, 0.15, 0.1, 1.0), emission_strength=0.4)
    mat_nose = make_mat("DogNose", (0.09, 0.08, 0.08, 1.0), roughness=0.35)
    mat_brow = make_mat("DogBrow", (0.18, 0.12, 0.09, 1.0), roughness=0.8)

    root = make_empty("DogRoot", (0, 0, 0))

    # Heavy barrel chest & rump
    chest = add_sphere("DogChest", 0.38, scale=(1.05, 1.15, 0.96), loc=(0, 0.16, 0.62))
    finalize_mesh(chest, mat_coat)
    chest.parent = root

    rump = add_sphere("DogRump", 0.31, scale=(0.95, 1.1, 0.9), loc=(0, -0.26, 0.57))
    finalize_mesh(rump, mat_coat)
    rump.parent = root

    belly = add_sphere("DogBelly", 0.28, scale=(0.9, 1.1, 0.8), loc=(0, 0.22, 0.46))
    finalize_mesh(belly, mat_chest)
    belly.parent = root

    # Spiked red collar
    collar = add_cylinder("DogCollar", 0.30, 0.30, 0.11, loc=(0, 0.44, 0.67), rot=(math.radians(65), 0, 0), segs=16)
    finalize_mesh(collar, mat_collar)
    collar.parent = root
    for i in range(6):
        ang = (i / 6.0) * math.tau
        sx = math.cos(ang) * 0.32
        sz = 0.67 + math.sin(ang) * 0.13
        sy = 0.45 + math.sin(ang) * 0.12
        sp = add_cylinder(f"Spike_{i}", 0.032, 0.005, 0.09, loc=(sx, sy, sz), rot=(math.radians(90), 0, -ang + math.pi * 0.5), segs=6)
        finalize_mesh(sp, mat_spike)
        sp.parent = root

    # Head pivot
    head_pivot = make_empty("HeadPivot", (0, 0.52, 0.72), parent=root)

    skull = add_rounded_box("DogSkull", (0.48, 0.46, 0.42), loc=(0, 0.12, 0.08), bevel=0.11, segments=2)
    finalize_mesh(skull, mat_coat)
    skull.parent = head_pivot

    snout = add_rounded_box("DogSnout", (0.34, 0.28, 0.24), loc=(0, 0.36, -0.02), bevel=0.06, segments=2)
    finalize_mesh(snout, mat_chest)
    snout.parent = head_pivot

    nose = add_sphere("DogNose", 0.075, scale=(1.2, 0.8, 0.75), loc=(0, 0.49, 0.05))
    finalize_mesh(nose, mat_nose)
    nose.parent = head_pivot

    # Underbite fangs
    for side in (-1, 1):
        fang = add_cylinder(f"Fang_{side}", 0.022, 0.004, 0.08, loc=(side * 0.10, 0.45, -0.06), rot=(math.radians(-12), 0, 0), segs=6)
        finalize_mesh(fang, mat_eye_w)
        fang.parent = head_pivot

        # Angry furrowed eyebrows
        brow = add_rounded_box(f"Brow_{side}", (0.16, 0.08, 0.06), loc=(side * 0.12, 0.35, 0.19), bevel=0.015, segments=1)
        brow.rotation_euler = (0, side * math.radians(-22), side * math.radians(-10))
        finalize_mesh(brow, mat_brow)
        brow.parent = head_pivot

        eye = add_sphere(f"DogEye_{side}", 0.055, scale=(1, 0.7, 0.9), loc=(side * 0.12, 0.34, 0.12))
        finalize_mesh(eye, mat_eye_w)
        eye.parent = head_pivot

        pup = add_sphere(f"DogPupil_{side}", 0.032, scale=(1, 0.7, 1), loc=(side * 0.12, 0.375, 0.12))
        finalize_mesh(pup, mat_eye_r)
        pup.parent = head_pivot

        # Floppy/cropped ears
        ear = add_rounded_box(f"DogEar_{side}", (0.12, 0.16, 0.20), loc=(side * 0.24, 0.04, 0.22), bevel=0.03, segments=1)
        ear.rotation_euler = (math.radians(12), side * math.radians(28), 0)
        finalize_mesh(ear, mat_brow)
        ear.parent = head_pivot

    # Stubby tail pivot
    tail_pivot = make_empty("TailPivot", (0, -0.54, 0.66), parent=root)
    tail = add_capsule("DogTail", 0.06, 0.28, loc=(0, -0.08, 0.09), rot=(math.radians(-48), 0, 0), segs=8)
    finalize_mesh(tail, mat_coat)
    tail.parent = tail_pivot

    # Stocky articulated legs
    leg_defs = [
        ("LegFL", (-0.24, 0.24, 0.44)),
        ("LegFR", (0.24, 0.24, 0.44)),
        ("LegBL", (-0.22, -0.28, 0.44)),
        ("LegBR", (0.22, -0.28, 0.44)),
    ]
    for lname, pos in leg_defs:
        piv = make_empty(lname, pos, parent=root)
        leg = add_capsule(f"{lname}_Mesh", 0.095, 0.42, loc=(0, 0, -0.20), segs=10)
        finalize_mesh(leg, mat_coat)
        leg.parent = piv
        paw = add_sphere(f"{lname}_Paw", 0.11, scale=(1.05, 1.25, 0.65), loc=(0, 0.03, -0.39), segs=10)
        finalize_mesh(paw, mat_chest)
        paw.parent = piv

    export_glb("dog.glb")


# ---------------------------------------------------------------------------
# 3. METAL TRASH CAN (1.0m tall, radius ~0.46m -> cozy jumpable platform)
# ---------------------------------------------------------------------------
def build_trash_can():
    clear_scene()
    tex = os.path.join(TEX_DIR, "metal_corrugated.png")
    mat_can = make_mat("TrashCanMetal", (0.85, 0.90, 0.96, 1.0), roughness=0.45, metallic=0.65, tex_path=tex)
    mat_rim = make_mat("TrashCanRim", (0.58, 0.64, 0.72, 1.0), roughness=0.35, metallic=0.75)

    body = add_cylinder("CanBody", 0.40, 0.47, 0.92, loc=(0, 0, 0.46), segs=20)
    finalize_mesh(body, mat_can)

    # Raised metal bands
    for z in (0.20, 0.50, 0.80):
        r = 0.41 + (z / 0.92) * 0.075
        band = add_cylinder(f"Band_{z:.2f}", r, r, 0.045, loc=(0, 0, z), segs=20)
        finalize_mesh(band, mat_rim)

    # Fitted lid
    lid = add_cylinder("CanLid", 0.50, 0.46, 0.09, loc=(0, 0, 0.96), segs=20)
    finalize_mesh(lid, mat_rim)

    # Top handle
    h_left = add_rounded_box("HandleL", (0.04, 0.04, 0.09), loc=(-0.10, 0, 1.03), bevel=0.008, segments=1)
    h_right = add_rounded_box("HandleR", (0.04, 0.04, 0.09), loc=(0.10, 0, 1.03), bevel=0.008, segments=1)
    h_top = add_rounded_box("HandleTop", (0.24, 0.045, 0.04), loc=(0, 0, 1.07), bevel=0.01, segments=1)
    for h in (h_left, h_right, h_top):
        finalize_mesh(h, mat_rim)

    export_glb("trash_can.glb")


# ---------------------------------------------------------------------------
# 4. WOODEN CRATE (1.0m cube with framed borders)
# ---------------------------------------------------------------------------
def build_crate():
    clear_scene()
    tex = os.path.join(TEX_DIR, "wood_crate.png")
    mat_wood = make_mat("CrateWood", (1.0, 0.95, 0.88, 1.0), roughness=0.78, tex_path=tex)
    mat_frame = make_mat("CrateFrame", (0.62, 0.42, 0.24, 1.0), roughness=0.82)

    core = add_rounded_box("CrateCore", (0.94, 0.94, 0.94), loc=(0, 0, 0.50), bevel=0.02, segments=1)
    finalize_mesh(core, mat_wood)

    # Corner vertical posts
    for sx in (-0.45, 0.45):
        for sy in (-0.45, 0.45):
            post = add_rounded_box(f"Post_{sx}_{sy}", (0.11, 0.11, 1.0), loc=(sx, sy, 0.50), bevel=0.015, segments=1)
            finalize_mesh(post, mat_frame)

    # Top and bottom horizontal rails
    for sz in (0.06, 0.94):
        for sy in (-0.45, 0.45):
            rail = add_rounded_box(f"RailX_{sz}_{sy}", (1.0, 0.11, 0.11), loc=(0, sy, sz), bevel=0.015, segments=1)
            finalize_mesh(rail, mat_frame)
        for sx in (-0.45, 0.45):
            rail = add_rounded_box(f"RailY_{sz}_{sx}", (0.11, 1.0, 0.11), loc=(sx, 0, sz), bevel=0.015, segments=1)
            finalize_mesh(rail, mat_frame)

    export_glb("crate.glb")


# ---------------------------------------------------------------------------
# 5. GREEN ALLEY DUMPSTER (width 2.4m, depth 1.5m, height 1.35m)
# ---------------------------------------------------------------------------
def build_dumpster():
    clear_scene()
    tex = os.path.join(TEX_DIR, "metal_corrugated.png")
    mat_body = make_mat("DumpsterGreen", (0.20, 0.48, 0.32, 1.0), roughness=0.58, metallic=0.35, tex_path=tex)
    mat_lid = make_mat("DumpsterLid", (0.14, 0.16, 0.19, 1.0), roughness=0.72)
    mat_trim = make_mat("DumpsterTrim", (0.15, 0.36, 0.24, 1.0), roughness=0.52, metallic=0.45)

    body = add_rounded_box("DumpBody", (2.30, 1.42, 1.18), loc=(0, 0, 0.67), bevel=0.04, segments=2)
    finalize_mesh(body, mat_body)

    # Heavy top rim
    rim = add_rounded_box("DumpRim", (2.42, 1.52, 0.10), loc=(0, 0, 1.24), bevel=0.02, segments=1)
    finalize_mesh(rim, mat_trim)

    # Double plastic lids on top (flat enough for easy cat landing!)
    for sx in (-0.56, 0.56):
        lid = add_rounded_box(f"DumpLid_{sx}", (1.08, 1.44, 0.10), loc=(sx, 0, 1.33), bevel=0.03, segments=1)
        finalize_mesh(lid, mat_lid)

    # 4 caster feet
    for sx in (-0.95, 0.95):
        for sy in (-0.52, 0.52):
            wheel = add_cylinder(f"Wheel_{sx}_{sy}", 0.09, 0.09, 0.08, loc=(sx, sy, 0.09), rot=(0, math.radians(90), 0), segs=12)
            finalize_mesh(wheel, mat_lid)

    export_glb("dumpster.glb")


# ---------------------------------------------------------------------------
# 6. FISH BONE COLLECTIBLE
# ---------------------------------------------------------------------------
def build_fish_bone():
    clear_scene()
    mat_bone = make_mat(
        "FishBoneIvory",
        (1.0, 0.96, 0.84, 1.0),
        roughness=0.28,
        emission=(1.0, 0.84, 0.42, 1.0),
        emission_strength=0.45,
    )

    # Spine along X
    spine = add_capsule("Spine", 0.042, 0.72, loc=(0, 0, 0.34), rot=(0, math.radians(90), 0), segs=10)
    finalize_mesh(spine, mat_bone)

    # Head triangle / oval on +X
    head = add_sphere("FishHead", 0.13, scale=(1.15, 0.55, 0.95), loc=(0.36, 0, 0.34), segs=12)
    finalize_mesh(head, mat_bone)

    # 3 curved rib pairs along the spine
    for x_off, rib_len in ((-0.12, 0.24), (0.02, 0.30), (0.16, 0.26)):
        rib = add_capsule(f"Rib_{x_off}", 0.026, rib_len, loc=(x_off, 0, 0.34), rot=(0, 0, 0), segs=8)
        finalize_mesh(rib, mat_bone)

    # Forked tail on -X
    for ang in (math.radians(34), math.radians(-34)):
        fin = add_capsule(f"TailFin_{ang:.2f}", 0.032, 0.24, loc=(-0.38, 0, 0.34 + math.sin(ang) * 0.08), rot=(0, math.radians(90) - ang, 0), segs=8)
        finalize_mesh(fin, mat_bone)

    export_glb("fish_bone.glb")


# ---------------------------------------------------------------------------
# 7. DESTINATION FISH BUCKET (overflowing with shiny fish!)
# ---------------------------------------------------------------------------
def build_fish_bucket():
    clear_scene()
    tex = os.path.join(TEX_DIR, "metal_corrugated.png")
    mat_bucket = make_mat("BucketMetal", (0.78, 0.84, 0.92, 1.0), roughness=0.35, metallic=0.7, tex_path=tex)
    mat_gold = make_mat("BucketGold", (0.98, 0.76, 0.22, 1.0), roughness=0.32, metallic=0.75, emission=(0.95, 0.65, 0.15, 1.0), emission_strength=0.25)
    mat_fish = make_mat("FishBlue", (0.35, 0.72, 0.95, 1.0), roughness=0.25, metallic=0.35)
    mat_fish2 = make_mat("FishCoral", (0.98, 0.54, 0.34, 1.0), roughness=0.28, metallic=0.25)

    bucket = add_cylinder("BucketBody", 0.38, 0.52, 0.82, loc=(0, 0, 0.41), segs=20)
    finalize_mesh(bucket, mat_bucket)

    rim = add_cylinder("BucketRim", 0.54, 0.54, 0.07, loc=(0, 0, 0.82), segs=20)
    finalize_mesh(rim, mat_gold)

    band = add_cylinder("BucketBand", 0.46, 0.46, 0.06, loc=(0, 0, 0.42), segs=20)
    finalize_mesh(band, mat_gold)

    # Overflowing fish sticking out of top
    fish_cfgs = [
        (-0.16, 0.08, 0.94, (0.2, 0.35, 0.2), mat_fish),
        (0.16, -0.06, 0.96, (-0.15, -0.4, 1.2), mat_fish2),
        (0.02, 0.16, 0.98, (0.4, 0.1, 2.3), mat_fish),
        (-0.08, -0.15, 0.92, (-0.3, 0.2, 0.7), mat_fish2),
    ]
    for i, (fx, fy, fz, frot, fmat) in enumerate(fish_cfgs):
        fb = add_sphere(f"Fish_{i}", 0.14, scale=(0.65, 0.95, 1.85), loc=(fx, fy, fz), segs=12)
        fb.rotation_euler = frot
        finalize_mesh(fb, fmat)

    export_glb("fish_bucket.glb")


# ---------------------------------------------------------------------------
# 8. PADDED PAWS CHARM PICKUP (velvet mint/gold glowing paw pad)
# ---------------------------------------------------------------------------
def build_padded_paws():
    clear_scene()
    mat_ring = make_mat("PawGold", (1.0, 0.82, 0.32, 1.0), roughness=0.28, metallic=0.65, emission=(1.0, 0.76, 0.22, 1.0), emission_strength=0.35)
    mat_pad = make_mat("PawMint", (0.28, 0.95, 0.78, 1.0), roughness=0.32, emission=(0.22, 0.92, 0.75, 1.0), emission_strength=0.65)

    medallion = add_cylinder("PawMedal", 0.42, 0.42, 0.10, loc=(0, 0, 0.44), rot=(math.radians(90), 0, 0), segs=20)
    finalize_mesh(medallion, mat_ring)

    # Main palm pad (both sides)
    for sy in (-0.06, 0.06):
        palm = add_rounded_box(f"Palm_{sy}", (0.30, 0.14, 0.24), loc=(0, sy, 0.37), bevel=0.055, segments=2)
        finalize_mesh(palm, mat_pad)
        for idx, (tx, tz) in enumerate(((-0.18, 0.54), (-0.06, 0.61), (0.06, 0.61), (0.18, 0.54))):
            toe = add_rounded_box(f"Toe_{sy}_{idx}", (0.10, 0.12, 0.13), loc=(tx, sy, tz), bevel=0.04, segments=2)
            finalize_mesh(toe, mat_pad)

    export_glb("padded_paws.glb")


# ---------------------------------------------------------------------------
# 9. STREETLAMP (warm glowing neighborhood alley lamp)
# ---------------------------------------------------------------------------
def build_streetlamp():
    clear_scene()
    mat_iron = make_mat("LampIron", (0.14, 0.16, 0.21, 1.0), roughness=0.45, metallic=0.72)
    mat_glass = make_mat(
        "LampGlass",
        (1.0, 0.88, 0.56, 1.0),
        roughness=0.15,
        emission=(1.0, 0.78, 0.36, 1.0),
        emission_strength=2.2,
    )

    base = add_cylinder("LampBase", 0.26, 0.14, 0.75, loc=(0, 0, 0.375), segs=12)
    finalize_mesh(base, mat_iron)
    pole = add_cylinder("LampPole", 0.10, 0.075, 4.8, loc=(0, 0, 3.0), segs=12)
    finalize_mesh(pole, mat_iron)
    arm = add_rounded_box("LampArm", (0.10, 1.15, 0.10), loc=(0, 0.52, 5.35), bevel=0.02, segments=1)
    finalize_mesh(arm, mat_iron)
    cap = add_cylinder("LampCap", 0.36, 0.12, 0.22, loc=(0, 1.05, 5.32), segs=12)
    finalize_mesh(cap, mat_iron)
    globe = add_cylinder("LampGlobe", 0.20, 0.26, 0.42, loc=(0, 1.05, 5.02), segs=12)
    finalize_mesh(globe, mat_glass)

    export_glb("streetlamp.glb")


if __name__ == "__main__":
    build_cat()
    build_dog()
    build_trash_can()
    build_crate()
    build_dumpster()
    build_fish_bone()
    build_fish_bucket()
    build_padded_paws()
    build_streetlamp()
    print("All models built successfully.")
