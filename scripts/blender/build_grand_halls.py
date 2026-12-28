r"""Build 6 kitbashed KayKit walk-in grand hall GLBs with curved Asian pagoda roofs and baked Cycles vertex AO.

Usage:
  "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --python scripts\blender\build_grand_halls.py
"""
import math
import os
import bpy
import bmesh
from mathutils import Euler, Vector

ROOT = r"C:\projects\sapa-asia"
KAYKIT = os.path.join(ROOT, "assets", "blender", "kaykit")
DUNGEON = os.path.join(KAYKIT, "dungeon", "addons", "kaykit_dungeon_remastered", "Assets", "gltf")
FURNITURE = os.path.join(KAYKIT, "furniture", "addons", "kaykit_furniture_bits", "Assets", "gltf")
RESTAURANT = os.path.join(KAYKIT, "restaurant", "addons", "kaykit_restaurant_bits", "Assets", "gltf")
OUT_DIR = os.path.join(ROOT, "landing", "media", "minigame", "world")

# Exact sync with GRAND_HALLS in landing/minigames/mg-world-3d.mjs
GRAND_HALLS = [
    {"id": "grand-hall", "width": 28.0, "depth": 22.0, "doorWidth": 5.4, "wallH": 5.6,
     "roofColor": 0x2F6857, "carpetColor": 0xA82E26, "theme": "council", "banner": "red"},
    {"id": "culinary-house", "width": 22.0, "depth": 18.0, "doorWidth": 4.8, "wallH": 4.8,
     "roofColor": 0xB3452A, "carpetColor": 0xC8802E, "theme": "kitchen", "banner": "yellow"},
    {"id": "sakura-house", "width": 24.0, "depth": 18.0, "doorWidth": 4.8, "wallH": 4.8,
     "roofColor": 0xA53444, "carpetColor": 0x2E7A5F, "theme": "tea", "banner": "green"},
    {"id": "windmill-house", "width": 22.0, "depth": 18.0, "doorWidth": 4.8, "wallH": 4.8,
     "roofColor": 0x39668A, "carpetColor": 0x99602A, "theme": "windmill", "banner": "blue", "withWindmill": True},
    {"id": "observatory-house", "width": 22.0, "depth": 18.0, "doorWidth": 4.8, "wallH": 4.8,
     "roofColor": 0x2E5C8A, "carpetColor": 0x2E7566, "theme": "observatory", "banner": "blue", "withDome": True},
    {"id": "harbor-house", "width": 22.0, "depth": 18.0, "doorWidth": 4.8, "wallH": 4.8,
     "roofColor": 0x8A4F2C, "carpetColor": 0x246C7D, "theme": "harbor", "banner": "yellow"},
]


def hex_to_linear(hex_val):
    r = ((hex_val >> 16) & 0xFF) / 255.0
    g = ((hex_val >> 8) & 0xFF) / 255.0
    b = (hex_val & 0xFF) / 255.0
    conv = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (conv(r), conv(g), conv(b), 1.0)


def to_blender(tx, ty, tz):
    """Three.js Y-up (x, y, z) -> Blender Z-up (x, -z, y) matching export_yup=True."""
    return Vector((tx, -tz, ty))


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_collection(name, parent=None):
    col = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(col)
    return col


def make_empty(name, loc, col, parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.location = loc
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def make_pbr_mat(name, hex_val, roughness=0.72, metallic=0.0, emission_hex=None, emission_strength=0.0):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_linear(hex_val)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission_hex is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = hex_to_linear(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def apply_box_uvs(bm, sx, sy, sz, tile_m=2.0):
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv_layer].uv = (co.x / tile_m, co.y / tile_m)
            elif ax >= ay:
                loop[uv_layer].uv = (co.y / tile_m, co.z / tile_m)
            else:
                loop[uv_layer].uv = (co.x / tile_m, co.z / tile_m)


def create_box(name, size_xyz, loc_blender, mat, col, parent=None, rot_z=0.0, bevel=0.03, tile_m=2.2):
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size_xyz), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
    bm.faces.ensure_lookup_table()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    apply_box_uvs(bm, size_xyz[0], size_xyz[1], size_xyz[2], tile_m=tile_m)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc_blender
    obj.rotation_euler = Euler((0.0, 0.0, rot_z), 'XYZ')
    obj.data.materials.append(mat)
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def create_cylinder(name, radius_b, radius_t, height, loc_blender, mat, col, parent=None, segs=12, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius_b, radius2=radius_t, depth=height)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    uv_layer = bm.loops.layers.uv.verify()
    circ = max(0.5, 2.0 * math.pi * max(radius_b, radius_t))
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            ang = math.atan2(co.y, co.x) / (2.0 * math.pi) + 0.5
            loop[uv_layer].uv = (ang * circ / 2.0, (co.z + height * 0.5) / 2.0)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc_blender
    obj.rotation_euler = Euler(rot, 'XYZ')
    obj.data.materials.append(mat)
    col.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


class KayKitLibrary:
    def __init__(self, template_col):
        self.template_col = template_col
        self.cache = {}

    def _load(self, filepath):
        if filepath in self.cache:
            return self.cache[filepath]
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Missing KayKit asset: {filepath}")
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=filepath)
        added = [o for o in bpy.data.objects if o not in before]
        meshes = [o for o in added if o.type == 'MESH']
        bpy.context.view_layer.update()
        for o in added:
            for c in list(o.users_collection):
                c.objects.unlink(o)
            self.template_col.objects.link(o)

        xs, ys, zs = [], [], []
        for m in meshes:
            for corner in m.bound_box:
                w = m.matrix_world @ Vector(corner)
                xs.append(w.x); ys.append(w.y); zs.append(w.z)
        min_z = min(zs) if zs else 0.0
        cx = (min(xs) + max(xs)) * 0.5 if xs else 0.0
        cy = (min(ys) + max(ys)) * 0.5 if ys else 0.0

        entries = []
        for m in meshes:
            for slot in m.material_slots:
                mat = slot.material
                if not mat:
                    continue
                base_name = mat.name.split(".")[0]
                if base_name != mat.name and base_name in bpy.data.materials:
                    slot.material = bpy.data.materials[base_name]
                    mat = slot.material
                elif base_name != mat.name:
                    mat.name = base_name
                if mat.node_tree:
                    bsdf = mat.node_tree.nodes.get("Principled BSDF")
                    if bsdf and "Roughness" in bsdf.inputs:
                        bsdf.inputs["Roughness"].default_value = max(0.62, bsdf.inputs["Roughness"].default_value)
            # Make an independent mesh copy later when joining so vertex colors stay per-instance
            entries.append((m.data, m.matrix_world.copy()))
        info = {"entries": entries, "min_z": min_z, "cx": cx, "cy": cy}
        self.cache[filepath] = info
        return info

    def place(self, filepath, name, tx, tz, col, ty=0.0, ry=0.0, scale=1.0,
              center_xy=False, ground_z=True, parent=None):
        info = self._load(filepath)
        holder = make_empty(name, to_blender(tx, ty, tz), col, parent=parent)
        holder.rotation_euler = Euler((0.0, 0.0, ry), 'XYZ')
        holder.scale = Vector(scale) if isinstance(scale, (tuple, list)) else Vector((scale, scale, scale))
        off_x = -info["cx"] if center_xy else 0.0
        off_y = -info["cy"] if center_xy else 0.0
        off_z = -info["min_z"] if ground_z else 0.0
        for idx, (mesh_data, mw) in enumerate(info["entries"]):
            obj = bpy.data.objects.new(f"{name}_{idx}", mesh_data.copy())
            obj.matrix_basis = mw
            obj.location.x += off_x
            obj.location.y += off_y
            obj.location.z += off_z
            col.objects.link(obj)
            obj.parent = holder
        return holder


def add_curved_roof_tier(name, w0, d0, base_z, height, top_ratio, flare, roof_mat, trim_mat, timber_mat, col, parent):
    """Build a concave sweeping Asian pagoda roof tier with upturned corner eaves and un-pinched slope UVs."""
    create_box(f"{name}_EaveFascia", (w0 - 0.5, d0 - 0.5, 0.28), Vector((0, 0, base_z + 0.08)), timber_mat, col, parent=parent, bevel=0.04)

    hw0, hd0 = w0 * 0.5, d0 * 0.5
    hw1, hd1 = hw0 * top_ratio, hd0 * top_ratio
    cols = 6
    rows = 5
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    tile_m = 1.25

    def side_point(side_idx, s_u, t_v):
        # s_u in [-1, 1], t_v in [0 (eave bottom), 1 (upper edge)]
        u_abs = abs(s_u)
        sag = -0.32 * math.sin(t_v * math.pi)
        corner_lift = flare * (u_abs ** 2.4) * ((1.0 - t_v) ** 2.0)
        corner_out = 1.0 + 0.065 * (u_abs ** 3.0) * (1.0 - t_v)
        hx = (hw0 + (hw1 - hw0) * t_v) * corner_out
        hy = (hd0 + (hd1 - hd0) * t_v) * corner_out
        z = base_z + 0.16 + height * t_v + sag + corner_lift
        if side_idx == 0:
            return Vector((s_u * hx, -hy, z))
        if side_idx == 1:
            return Vector((hx, s_u * hy, z))
        if side_idx == 2:
            return Vector((-s_u * hx, hy, z))
        return Vector((-hx, -s_u * hy, z))

    for side_idx in range(4):
        span_len = w0 if side_idx in (0, 2) else d0
        slant_len = math.hypot(max(hw0 - hw1, hd0 - hd1), height)
        grid = []
        for r in range(rows + 1):
            t_v = r / rows
            row_v = []
            for c in range(cols + 1):
                s_u = -1.0 + 2.0 * (c / cols)
                row_v.append(bm.verts.new(side_point(side_idx, s_u, t_v)))
            grid.append(row_v)
        for r in range(rows):
            for c in range(cols):
                v00, v10 = grid[r][c], grid[r][c + 1]
                v11, v01 = grid[r + 1][c + 1], grid[r + 1][c]
                f = bm.faces.new((v00, v10, v11, v01))
                u0 = (c / cols) * (span_len / tile_m)
                u1 = ((c + 1) / cols) * (span_len / tile_m)
                vv0 = (r / rows) * (slant_len / tile_m)
                vv1 = ((r + 1) / rows) * (slant_len / tile_m)
                uvs = [(u0, vv0), (u1, vv0), (u1, vv1), (u0, vv1)]
                for loop, uv in zip(f.loops, uvs):
                    loop[uv_layer].uv = uv

    # Underside soffit cap closing the eave hollow so looking upward looks solid
    soffit = [bm.verts.new(p) for p in [(-hw0, -hd0, base_z + 0.14), (hw0, -hd0, base_z + 0.14), (hw0, hd0, base_z + 0.14), (-hw0, hd0, base_z + 0.14)]]
    cap_f = bm.faces.new((soffit[0], soffit[3], soffit[2], soffit[1]))
    for loop in cap_f.loops:
        loop[uv_layer].uv = (loop.vert.co.x / tile_m, loop.vert.co.y / tile_m)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(roof_mat)
    col.objects.link(obj)
    obj.parent = parent

    # 4 corner hip ridge ribs accenting upturned Asian eaves
    for sx in (-1, 1):
        for sy in (-1, 1):
            p_bot = Vector((sx * hw0 * 1.06, sy * hd0 * 1.06, base_z + 0.22 + flare))
            p_top = Vector((sx * hw1, sy * hd1, base_z + 0.22 + height))
            mid = (p_bot + p_top) * 0.5
            vec = p_top - p_bot
            rib = create_box(f"{name}_HipRib_{sx}_{sy}", (vec.length, 0.22, 0.22), mid, trim_mat, col, parent=parent, bevel=0.03)
            rib.rotation_mode = 'QUATERNION'
            rib.rotation_quaternion = Vector((1, 0, 0)).rotation_difference(vec.normalized())
            rib.rotation_mode = 'XYZ'


def build_pagoda_roof(hall, roof_mat, trim_mat, timber_mat, col, parent):
    W, D, wall_h = hall["width"], hall["depth"], hall["wallH"]
    is_main = hall["id"] == "grand-hall"
    add_curved_roof_tier(f"{hall['id']}_RoofLow", W + 4.4, D + 4.0, wall_h - 0.04, 2.55 if is_main else 2.3, 0.58, 0.62, roof_mat, trim_mat, timber_mat, col, parent)
    add_curved_roof_tier(f"{hall['id']}_RoofHigh", W * 0.72, D * 0.70, wall_h + (2.38 if is_main else 2.15), 2.15, 0.22, 0.42, roof_mat, trim_mat, timber_mat, col, parent)

    top_z = wall_h + (4.58 if is_main else 4.35)
    ridge_len = W * 0.28
    create_box(f"{hall['id']}_RidgeBeam", (ridge_len, 0.44, 0.44), Vector((0, 0, top_z)), trim_mat, col, parent=parent, bevel=0.06)
    for sx in (-1, 1):
        create_box(f"{hall['id']}_Finial_{sx}", (0.46, 0.46, 0.92), Vector((sx * (ridge_len * 0.5 + 0.14), 0, top_z + 0.34)), trim_mat, col, parent=parent, bevel=0.08)

    if hall.get("withDome"):
        mesh = bpy.data.meshes.new(f"{hall['id']}_Dome_Mesh")
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=3.1)
        for v in list(bm.verts):
            if v.co.z < -0.2:
                bm.verts.remove(v)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        dome = bpy.data.objects.new(f"{hall['id']}_ObservatoryDome", mesh)
        dome.location = Vector((0, 0, top_z - 0.1))
        dome.data.materials.append(trim_mat)
        col.objects.link(dome)
        dome.parent = parent
        create_cylinder(f"{hall['id']}_DomeSpire", 0.22, 0.04, 1.8, Vector((0, 0, top_z + 3.4)), trim_mat, col, parent=parent, segs=8)

    if hall.get("withWindmill"):
        create_box(f"{hall['id']}_MillGable", (3.6, 2.2, 2.6), to_blender(0.0, wall_h + 2.9, D * 0.5 - 0.5), timber_mat, col, parent=parent, bevel=0.06)


def add_shoji_pane(name, tx, ty, tz, w, h, ry, shoji_mat, col, parent):
    """Add a glowing shoji lattice panel with exact 0..1 UVs nestled inside a KayKit window frame."""
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((w, 0.08, h)), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            u = co.x / max(0.01, w) + 0.5
            v = co.z / max(0.01, h) + 0.5
            loop[uv_layer].uv = (max(0.0, min(1.0, u)), max(0.0, min(1.0, v)))
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = to_blender(tx, ty, tz)
    obj.rotation_euler = Euler((0.0, 0.0, ry), 'XYZ')
    obj.data.materials.append(shoji_mat)
    col.objects.link(obj)
    obj.parent = parent
    return obj


def populate_theme_interior(lib, hall, col, root_int, mats):
    W, D = hall["width"], hall["depth"]
    theme = hall["theme"]
    banner_col = hall["banner"]
    banner_file = os.path.join(DUNGEON, f"banner_patternA_{banner_col}.gltf.glb")
    torch_mnt = os.path.join(DUNGEON, "torch_mounted.gltf.glb")
    rug_rect = os.path.join(FURNITURE, "rug_rectangle_stripes_A.gltf")
    rug_oval = os.path.join(FURNITURE, "rug_oval_A.gltf")
    shelf_big = os.path.join(FURNITURE, "shelf_B_large_decorated.gltf")
    cabinet = os.path.join(FURNITURE, "cabinet_medium_decorated.gltf")
    armchair = os.path.join(FURNITURE, "armchair_pillows.gltf")
    couch = os.path.join(FURNITURE, "couch_pillows.gltf")
    chair_w = os.path.join(FURNITURE, "chair_A_wood.gltf")
    lamp_stand = os.path.join(FURNITURE, "lamp_standing.gltf")
    table_low = os.path.join(FURNITURE, "table_low.gltf")
    pillow_a = os.path.join(FURNITURE, "pillow_A.gltf")
    pillow_b = os.path.join(FURNITURE, "pillow_B.gltf")
    pic_lg = os.path.join(FURNITURE, "pictureframe_large_A.gltf")
    books = os.path.join(FURNITURE, "book_set.gltf")
    table_long = os.path.join(DUNGEON, "table_long_tablecloth_decorated_A.gltf.glb")
    table_med = os.path.join(DUNGEON, "table_medium_decorated_A.gltf.glb")
    candle = os.path.join(DUNGEON, "candle_triple.gltf.glb")
    chest_gold = os.path.join(DUNGEON, "chest_gold.glb")
    keg = os.path.join(DUNGEON, "keg_decorated.gltf.glb")
    crates = os.path.join(DUNGEON, "crates_stacked.gltf.glb")
    trunk = os.path.join(DUNGEON, "trunk_large_A.gltf.glb")
    barrel = os.path.join(DUNGEON, "barrel_large_decorated.gltf.glb")

    # Shared hearth & central runner carpet aligned to live JS hearth/table positions
    hearth_z = -D * 0.5 + 1.55
    chimney_h = hall["wallH"] + 2.8
    create_box(f"{hall['id']}_Chimney", (4.0, 1.7, chimney_h), to_blender(0.0, chimney_h * 0.5 + 0.14, hearth_z), mats["stone"], col, parent=root_int, bevel=0.09)
    create_box(f"{hall['id']}_Mantel", (4.6, 2.0, 0.36), to_blender(0.0, 2.74, hearth_z + 0.08), mats["timber"], col, parent=root_int, bevel=0.05)
    create_box(f"{hall['id']}_Firebox", (2.4, 0.9, 1.85), to_blender(0.0, 1.12, hearth_z + 0.52), mats["firebox"], col, parent=root_int, bevel=0.03)
    is_main = hall["id"] == "grand-hall"
    in_b_y = 1.35 if is_main else 1.15
    in_b_sc = 0.90 if is_main else 0.78
    for sx in (-1, 1):
        lib.place(banner_file, f"{hall['id']}_InBanner_{sx}", sx * 3.8, -D * 0.5 + 0.92, col, ty=in_b_y, scale=in_b_sc, parent=root_int, ground_z=False)
        lib.place(torch_mnt, f"{hall['id']}_InTorch_{sx}", sx * 2.55, -D * 0.5 + 0.95, col, ty=2.6, scale=1.08, parent=root_int, ground_z=False)

    carpet_w = hall["doorWidth"] - 1.0
    create_box(f"{hall['id']}_Carpet", (carpet_w, D - 2.8, 0.05), to_blender(0.0, 0.15, 0.4), mats["carpet"], col, parent=root_int, bevel=0.01, tile_m=1.8)
    for sx in (-1, 1):
        create_box(f"{hall['id']}_CarpetTrim_{sx}", (0.16, D - 2.8, 0.06), to_blender(sx * (carpet_w * 0.5 - 0.09), 0.155, 0.4), mats["gold"], col, parent=root_int, bevel=0.008)

    # Interior lamps flanking front corners for warm depth
    hw, hd = W * 0.5, D * 0.5
    lib.place(lamp_stand, f"{hall['id']}_LampL", -hw + 2.2, hd - 2.6, col, ty=0.14, scale=1.22, parent=root_int)
    lib.place(lamp_stand, f"{hall['id']}_LampR", hw - 2.2, hd - 2.6, col, ty=0.14, scale=1.22, parent=root_int)

    if theme == "council":
        lib.place(rug_oval, "GH_RugHearth", 0.0, -5.2, col, ty=0.155, scale=(1.55, 1.25, 0.25), parent=root_int)
        lib.place(table_long, "GH_CouncilTable", 0.0, 0.2, col, ty=0.14, ry=math.pi * 0.5, scale=1.18, parent=root_int)
        create_box("GH_MapPlate", (3.6, 1.75, 0.08), to_blender(0.0, 1.24, 0.2), mats["gold"], col, parent=root_int, bevel=0.02)
        for lx in (-1.6, 0.0, 1.6):
            lib.place(chair_w, f"GH_ChairN_{lx}", lx, -1.7, col, ty=0.14, ry=0.0, scale=1.12, parent=root_int)
            lib.place(chair_w, f"GH_ChairS_{lx}", lx, 2.1, col, ty=0.14, ry=math.pi, scale=1.12, parent=root_int)
        for sx in (-1, 1):
            lib.place(couch, f"GH_Couch_{sx}", sx * 9.2, -1.4, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.18, parent=root_int)
            lib.place(armchair, f"GH_Armchair_{sx}", sx * 7.4, -4.4, col, ty=0.14, ry=sx * -0.5, scale=1.12, parent=root_int)
            lib.place(table_med, f"GH_SideTable_{sx}", sx * 7.0, -1.4, col, ty=0.14, scale=0.88, parent=root_int)
            lib.place(shelf_big, f"GH_Shelf_{sx}", sx * 11.4, 2.6, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.4, parent=root_int)
            lib.place(cabinet, f"GH_Cabinet_{sx}", sx * 7.2, -8.4, col, ty=0.14, scale=1.3, parent=root_int)
            lib.place(candle, f"GH_Candle_{sx}", sx * 1.4, 0.2, col, ty=1.22, scale=0.92, parent=root_int, ground_z=False)
        lib.place(chest_gold, "GH_Chest", -10.8, -7.8, col, ty=0.14, ry=0.45, scale=1.05, parent=root_int)
        lib.place(keg, "GH_Keg", 10.6, -7.8, col, ty=0.14, scale=1.05, parent=root_int)
        lib.place(crates, "GH_Crates", 10.2, 6.2, col, ty=0.14, ry=-0.35, scale=0.95, parent=root_int)
    elif theme == "kitchen":
        counter_a = os.path.join(RESTAURANT, "kitchencounter_straight_A_decorated.gltf")
        stove = os.path.join(RESTAURANT, "stove_multi_decorated.gltf")
        k_table = os.path.join(RESTAURANT, "kitchentable_A_large_decorated.gltf")
        r_table = os.path.join(RESTAURANT, "table_round_A.gltf")
        pot = os.path.join(RESTAURANT, "pot_A_stew.gltf")
        jar = os.path.join(RESTAURANT, "jar_A_large.gltf")
        r_chair = os.path.join(RESTAURANT, "chair_A.gltf")
        lib.place(k_table, "KIT_MainTable", 0.0, 0.2, col, ty=0.14, scale=1.12, parent=root_int)
        lib.place(pot, "KIT_Pot", 0.0, 0.2, col, ty=1.12, scale=1.2, parent=root_int, ground_z=False)
        for sx in (-1, 1):
            lib.place(stove, f"KIT_Stove_{sx}", sx * 6.8, -6.4, col, ty=0.14, scale=1.08, parent=root_int)
            lib.place(counter_a, f"KIT_Counter_{sx}", sx * 8.4, -1.6, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.08, parent=root_int)
            lib.place(r_table, f"KIT_RoundTable_{sx}", sx * 5.8, 3.8, col, ty=0.14, scale=1.05, parent=root_int)
            lib.place(r_chair, f"KIT_ChairA_{sx}", sx * 4.4, 3.8, col, ty=0.14, ry=sx * math.pi * 0.5, scale=1.08, parent=root_int)
            lib.place(r_chair, f"KIT_ChairB_{sx}", sx * 7.2, 3.8, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.08, parent=root_int)
            lib.place(jar, f"KIT_Jar_{sx}", sx * 8.2, -0.8, col, ty=1.08, scale=1.15, parent=root_int, ground_z=False)
        lib.place(crates, "KIT_Crates", -8.2, -6.4, col, ty=0.14, ry=0.2, scale=0.95, parent=root_int)
        lib.place(barrel, "KIT_Barrel", 8.4, -6.2, col, ty=0.14, scale=0.95, parent=root_int)
    elif theme == "tea":
        lib.place(rug_oval, "TEA_Rug", 0.0, 0.2, col, ty=0.158, scale=(1.55, 1.35, 0.25), parent=root_int)
        lib.place(table_low, "TEA_LowTable", 0.0, 0.2, col, ty=0.14, scale=1.45, parent=root_int)
        lib.place(candle, "TEA_Candle", 0.0, 0.2, col, ty=0.82, scale=0.85, parent=root_int, ground_z=False)
        for sx in (-1, 1):
            lib.place(pillow_a, f"TEA_PillowN_{sx}", sx * 1.15, -1.35, col, ty=0.16, scale=1.25, parent=root_int)
            lib.place(pillow_b, f"TEA_PillowS_{sx}", sx * 1.15, 1.75, col, ty=0.16, ry=math.pi, scale=1.25, parent=root_int)
            lib.place(shelf_big, f"TEA_Shelf_{sx}", sx * 9.2, 1.8, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.25, parent=root_int)
            lib.place(cabinet, f"TEA_Cab_{sx}", sx * 6.8, -6.6, col, ty=0.14, scale=1.15, parent=root_int)
            lib.place(pic_lg, f"TEA_Pic_{sx}", sx * 8.2, -6.2, col, ty=2.3, scale=1.25, parent=root_int, ground_z=False)
    elif theme == "windmill":
        lib.place(rug_rect, "WM_Rug", 0.0, 0.2, col, ty=0.158, ry=math.pi * 0.5, scale=(1.35, 1.15, 0.25), parent=root_int)
        lib.place(table_med, "WM_Table", 0.0, 0.2, col, ty=0.14, scale=1.15, parent=root_int)
        for sx in (-1, 1):
            lib.place(chair_w, f"WM_Chair_{sx}", sx * 1.8, 0.2, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.08, parent=root_int)
            lib.place(crates, f"WM_Crates_{sx}", sx * 7.8, -5.8, col, ty=0.14, ry=sx * 0.4, scale=1.0, parent=root_int)
            lib.place(barrel, f"WM_Barrel_{sx}", sx * 8.2, 2.2, col, ty=0.14, scale=1.0, parent=root_int)
            lib.place(shelf_big, f"WM_Shelf_{sx}", sx * 8.2, -1.6, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.25, parent=root_int)
    elif theme == "observatory":
        lib.place(rug_oval, "OBS_Rug", 0.0, 0.2, col, ty=0.158, scale=(1.45, 1.20, 0.25), parent=root_int)
        lib.place(table_med, "OBS_ChartTable", 0.0, 0.2, col, ty=0.14, scale=1.2, parent=root_int)
        lib.place(books, "OBS_Books", -0.5, 0.2, col, ty=1.02, scale=1.15, parent=root_int, ground_z=False)
        lib.place(candle, "OBS_Candle", 0.65, 0.2, col, ty=1.02, scale=0.85, parent=root_int, ground_z=False)
        for sx in (-1, 1):
            lib.place(shelf_big, f"OBS_ShelfA_{sx}", sx * 8.2, -1.4, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.35, parent=root_int)
            lib.place(shelf_big, f"OBS_ShelfB_{sx}", sx * 8.2, 2.8, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.35, parent=root_int)
            lib.place(cabinet, f"OBS_Cab_{sx}", sx * 6.4, -6.5, col, ty=0.14, scale=1.2, parent=root_int)
            lib.place(armchair, f"OBS_Armchair_{sx}", sx * 4.2, 1.6, col, ty=0.14, ry=sx * -0.9, scale=1.08, parent=root_int)
        lib.place(chest_gold, "OBS_Chest", -7.8, -6.0, col, ty=0.14, ry=0.4, scale=0.95, parent=root_int)
    else:  # harbor
        lib.place(rug_rect, "HB_Rug", 0.0, 0.2, col, ty=0.158, ry=math.pi * 0.5, scale=(1.40, 1.15, 0.25), parent=root_int)
        lib.place(table_long, "HB_MapTable", 0.0, 0.2, col, ty=0.14, ry=math.pi * 0.5, scale=0.95, parent=root_int)
        for sx in (-1, 1):
            lib.place(trunk, f"HB_Trunk_{sx}", sx * 6.8, -5.8, col, ty=0.14, ry=sx * 0.3, scale=1.1, parent=root_int)
            lib.place(keg, f"HB_Keg_{sx}", sx * 8.0, 2.6, col, ty=0.14, scale=1.05, parent=root_int)
            lib.place(crates, f"HB_Crates_{sx}", sx * 8.2, -1.8, col, ty=0.14, ry=sx * -0.35, scale=0.95, parent=root_int)
            lib.place(chair_w, f"HB_Chair_{sx}", sx * 1.9, 0.2, col, ty=0.14, ry=sx * -math.pi * 0.5, scale=1.08, parent=root_int)
        lib.place(chest_gold, "HB_GoldChest", -7.2, -6.4, col, ty=0.14, ry=0.5, scale=1.0, parent=root_int)
        lib.place(shelf_big, "HB_Shelf", 6.2, -6.6, col, ty=0.14, scale=1.2, parent=root_int)


def collect_meshes_under(root):
    result = []
    stack = list(root.children)
    while stack:
        node = stack.pop()
        if node.type == 'MESH':
            result.append(node)
        stack.extend(node.children)
    return result


def join_children_to_single_mesh(root, out_name, col):
    meshes = collect_meshes_under(root)
    if not meshes:
        return None
    for m in meshes:
        if len(m.data.uv_layers) > 0:
            m.data.uv_layers[0].name = "UVMap"
            while len(m.data.uv_layers) > 1:
                m.data.uv_layers.remove(m.data.uv_layers[-1])
    bpy.ops.object.select_all(action='DESELECT')
    for m in meshes:
        m.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = out_name
    # Keep under root with clean transform
    world_m = joined.matrix_world.copy()
    joined.parent = root
    joined.matrix_world = world_m
    # Remove orphaned empty children
    def prune_empties(node):
        for ch in list(node.children):
            prune_empties(ch)
            if ch != joined and ch.type == 'EMPTY' and len(ch.children) == 0:
                bpy.data.objects.remove(ch, do_unlink=True)
    prune_empties(root)
    bpy.ops.object.select_all(action='DESELECT')
    return joined


def ensure_ao_color_attr(mesh_obj):
    mesh = mesh_obj.data
    if "Color" in mesh.color_attributes:
        attr = mesh.color_attributes["Color"]
    else:
        attr = mesh.color_attributes.new(name="Color", type='BYTE_COLOR', domain='POINT')
    for i in range(len(attr.data)):
        attr.data[i].color = (1.0, 1.0, 1.0, 1.0)
    mesh.color_attributes.active_color = attr
    mesh.color_attributes.render_color_index = list(mesh.color_attributes).index(attr)
    return attr


def bake_vertex_ao(mesh_objs, min_ao=0.50, roof_min_ao=0.70, samples=12):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.render.bake.target = 'VERTEX_COLORS'
    scene.render.bake.margin = 4
    if not scene.world:
        scene.world = bpy.data.worlds.new("AOWorld")
    scene.world.use_nodes = True
    # AO bake distance tuned for architectural rooms (~2.6m)
    if scene.world.light_settings:
        scene.world.light_settings.distance = 2.6

    for obj in mesh_objs:
        ensure_ao_color_attr(obj)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in mesh_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_objs[0]
    bpy.ops.object.bake(type='AO')

    ao_stats = []
    for obj in mesh_objs:
        mesh = obj.data
        attr = mesh.color_attributes.get("Color")
        if not attr:
            continue
        mat_names = [m.name if m else "" for m in mesh.materials]
        vert_mat_names = {}
        for p in mesh.polygons:
            mname = mat_names[p.material_index] if p.material_index < len(mat_names) else ""
            for vi in p.vertices:
                vert_mat_names[vi] = mname

        raw_min, raw_max = 1.0, 0.0
        for i, item in enumerate(attr.data):
            mname = vert_mat_names.get(i, "")
            if "ShojiPane" in mname or "Firebox" in mname:
                item.color = (1.0, 1.0, 1.0, 1.0)
                continue
            lum = max(0.0, min(1.0, (item.color[0] + item.color[1] + item.color[2]) / 3.0))
            if lum < raw_min: raw_min = lum
            if lum > raw_max: raw_max = lum
            floor_v = 0.78 if ("HallRoof" in mname or "PortalRed" in mname) else min_ao
            # Soft curve so contact corners read cleanly without crushing midtones
            val = floor_v + (1.0 - floor_v) * (lum ** 0.72)
            item.color = (val, val, val, 1.0)
        ao_stats.append(f"{obj.name}:raw[{raw_min:.2f},{raw_max:.2f}]")
    bpy.ops.object.select_all(action='DESELECT')
    return ", ".join(ao_stats)


def build_hall_glb(hall):
    clear_scene()
    tpl_col = make_collection("_Templates")
    int_col = make_collection(f"Interior_{hall['id']}")
    cut_col = make_collection(f"Cutout_{hall['id']}")
    lib = KayKitLibrary(tpl_col)

    W, D, wall_h, door_w = hall["width"], hall["depth"], hall["wallH"], hall["doorWidth"]
    hw, hd = W * 0.5, D * 0.5
    cols_x = max(5, int(round(W / 4.0)))
    rows_z = max(4, int(round(D / 4.0)))
    step_x = W / cols_x
    step_z = D / rows_z
    wall_sx = step_x / 4.0
    wall_sz = step_z / 4.0
    wall_sy = wall_h / 4.0

    mats = {
        "stone": make_pbr_mat("Mat_HallStone", 0xABA393, roughness=0.92),
        "timber": make_pbr_mat("Mat_HallTimber", 0x5C3720, roughness=0.84),
        "floor": make_pbr_mat("Mat_HallFloor", 0xB8824B if hall["id"] == "grand-hall" else 0xC69E63, roughness=0.80),
        "vermilion": make_pbr_mat("Mat_HallPortalRed", 0xD94130, roughness=0.42),
        "gold": make_pbr_mat("Mat_HallGold", 0xE6B655, roughness=0.30, metallic=0.72),
        "roof": make_pbr_mat(f"Mat_HallRoof_{hall['id']}", hall["roofColor"], roughness=0.76),
        "carpet": make_pbr_mat(f"Mat_HallCarpet_{hall['id']}", hall["carpetColor"], roughness=0.92),
        "firebox": make_pbr_mat("Mat_HallFirebox", 0x241812, roughness=0.95),
        "shoji": make_pbr_mat("Mat_ShojiPane", 0xFFE6A6, roughness=0.45, emission_hex=0xFFB347, emission_strength=1.4),
    }

    root_int = make_empty(f"Interior_{hall['id']}", Vector((0, 0, 0)), int_col)
    root_cut = make_empty(f"Cutout_{hall['id']}", Vector((0, 0, 0)), cut_col)

    # Plinth & front stone porch aligned with mg-world-3d.mjs
    create_box(f"{hall['id']}_Plinth", (W + 1.6, D + 1.6, 1.8), to_blender(0.0, -0.82, 0.0), mats["stone"], int_col, parent=root_int, bevel=0.06)
    create_box(f"{hall['id']}_Porch", (door_w + 3.4, 3.2, 0.28), to_blender(0.0, -0.02, hd + 1.45), mats["stone"], int_col, parent=root_int, bevel=0.04)

    # Crisp timber plank floor slab (replaces 40+ high-tri tiled floor meshes; upgraded with pbr.timber in Three.js)
    create_box(f"{hall['id']}_WoodFloor", (W - 0.1, D - 0.1, 0.18), to_blender(0.0, 0.04, 0.0), mats["floor"], int_col, parent=root_int, bevel=0.0, tile_m=2.1)
    stairs_path = os.path.join(DUNGEON, "stairs_wood_decorated.gltf.glb")
    lib.place(stairs_path, f"{hall['id']}_PorchStairs", 0.0, hd + 1.55, int_col, ty=-0.06, ry=0.0, scale=(1.25, 0.45, 0.14), parent=root_int)

    # Modular KayKit walls (back, left, right) + recessed glowing shoji windows
    w_plain = os.path.join(DUNGEON, "wall.gltf.glb")
    w_win = os.path.join(DUNGEON, "wall_window_open.gltf.glb")
    w_arch = os.path.join(DUNGEON, "wall_arched.gltf.glb")
    w_shelf = os.path.join(DUNGEON, "wall_shelves.gltf.glb")
    w_pillar = os.path.join(DUNGEON, "wall_pillar.gltf.glb")

    for ix in range(cols_x):
        lx = -hw + step_x * (ix + 0.5)
        is_mid = ix == cols_x // 2
        wf = w_arch if is_mid else (w_shelf if ix in (1, cols_x - 2) else w_plain)
        lib.place(wf, f"WallB_{ix}", lx, -hd + 0.32, int_col, ty=0.06, ry=0.0, scale=(wall_sx, 1.0, wall_sy), parent=root_int)

    for iz in range(rows_z):
        lz = -hd + step_z * (iz + 0.5)
        has_win = iz % 2 == 0
        wf = w_win if has_win else w_plain
        lib.place(wf, f"WallL_{iz}", -hw + 0.32, lz, int_col, ty=0.06, ry=math.pi * 0.5, scale=(wall_sz, 1.0, wall_sy), parent=root_int)
        lib.place(wf, f"WallR_{iz}", hw - 0.32, lz, int_col, ty=0.06, ry=-math.pi * 0.5, scale=(wall_sz, 1.0, wall_sy), parent=root_int)
        if has_win:
            add_shoji_pane(f"ShojiL_{iz}", -hw - 0.18, wall_h * 0.45, lz, 1.32, 1.92, math.pi * 0.5, mats["shoji"], int_col, root_int)
            add_shoji_pane(f"ShojiR_{iz}", hw + 0.18, wall_h * 0.45, lz, 1.32, 1.92, -math.pi * 0.5, mats["shoji"], int_col, root_int)

    for sx in (-1, 1):
        for sz in (-1, 1):
            lib.place(w_pillar, f"Corner_{sx}_{sz}", sx * (hw - 0.2), sz * (hd - 0.2), int_col, ty=0.06, scale=(1.18, 1.18, wall_sy), parent=root_int)

    # Front wall cutout wings flanking EXACT open doorWidth
    side_w = (W - door_w) * 0.5
    front_tiles = max(1, int(round(side_w / 4.0)))
    ft_step = side_w / front_tiles
    for sx in (-1, 1):
        for fi in range(front_tiles):
            lx = sx * (door_w * 0.5 + ft_step * (fi + 0.5))
            use_win = fi == front_tiles // 2
            lib.place(w_win if use_win else w_plain, f"WallF_{sx}_{fi}", lx, hd - 0.32, cut_col, ty=0.06, ry=math.pi,
                      scale=(ft_step / 4.0, 1.0, wall_sy), parent=root_cut)
            if use_win:
                add_shoji_pane(f"ShojiF_{sx}_{fi}", lx, wall_h * 0.45, hd + 0.21, 1.32, 1.92, 0.0, mats["shoji"], cut_col, root_cut)

    # Entrance portal columns, lintel, sign board, mounted banners & torches
    create_box(f"{hall['id']}_PortalLintel", (door_w + 1.1, 0.92, 0.92), to_blender(0.0, wall_h - 0.36, hd - 0.28), mats["timber"], cut_col, parent=root_cut, bevel=0.06)
    create_box(f"{hall['id']}_SignBack", (5.8, 0.22, 0.96), to_blender(0.0, wall_h - 0.32, hd + 0.36), mats["timber"], cut_col, parent=root_cut, bevel=0.03)
    create_box(f"{hall['id']}_SignGold", (5.3, 0.16, 0.68), to_blender(0.0, wall_h - 0.32, hd + 0.48), mats["gold"], cut_col, parent=root_cut, bevel=0.02)

    banner_file = os.path.join(DUNGEON, f"banner_patternA_{hall['banner']}.gltf.glb")
    torch_mnt = os.path.join(DUNGEON, "torch_mounted.gltf.glb")
    is_main = hall["id"] == "grand-hall"
    front_b_y = 1.38 if is_main else 1.22
    front_b_sc = 0.88 if is_main else 0.78
    for sx in (-1, 1):
        create_cylinder(f"{hall['id']}_PortalCol_{sx}", 0.33, 0.28, wall_h + 0.18, to_blender(sx * (door_w * 0.5 + 0.14), wall_h * 0.5 + 0.1, hd + 0.2), mats["vermilion"], cut_col, parent=root_cut, segs=12)
        create_box(f"{hall['id']}_ColCap_{sx}", (0.76, 0.76, 0.24), to_blender(sx * (door_w * 0.5 + 0.14), wall_h + 0.04, hd + 0.2), mats["gold"], cut_col, parent=root_cut, bevel=0.03)
        create_box(f"{hall['id']}_ColBase_{sx}", (0.82, 0.82, 0.28), to_blender(sx * (door_w * 0.5 + 0.14), 0.22, hd + 0.2), mats["stone"], cut_col, parent=root_cut, bevel=0.03)
        lib.place(banner_file, f"{hall['id']}_FrontBanner_{sx}", sx * (door_w * 0.5 + 1.85), hd + 0.24, cut_col, ty=front_b_y, scale=front_b_sc, parent=root_cut, ground_z=False)
        lib.place(torch_mnt, f"{hall['id']}_FrontTorch_{sx}", sx * (door_w * 0.5 + 0.14), hd + 0.58, cut_col, ty=3.05, scale=1.18, parent=root_cut, ground_z=False)

    build_pagoda_roof(hall, mats["roof"], mats["gold"], mats["timber"], cut_col, root_cut)
    populate_theme_interior(lib, hall, int_col, root_int, mats)

    # Remove template objects before joining and baking
    for o in list(tpl_col.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(tpl_col)

    joined_int = join_children_to_single_mesh(root_int, f"HallMesh_Interior_{hall['id']}", int_col)
    joined_cut = join_children_to_single_mesh(root_cut, f"HallMesh_Cutout_{hall['id']}", cut_col)
    ao_log = bake_vertex_ao([joined_int, joined_cut], min_ao=0.52, roof_min_ao=0.72, samples=12)

    bpy.ops.object.select_all(action='DESELECT')
    for obj in (root_int, joined_int, root_cut, joined_cut):
        obj.select_set(True)

    os.makedirs(OUT_DIR, exist_ok=True)
    out_glb = os.path.join(OUT_DIR, f"hall-{hall['id']}.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color='ACTIVE',
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_lights=False,
        export_cameras=False,
    )
    mb = os.path.getsize(out_glb) / (1024 * 1024)
    tris_int = sum(max(0, len(p.vertices) - 2) for p in joined_int.data.polygons)
    tris_cut = sum(max(0, len(p.vertices) - 2) for p in joined_cut.data.polygons)
    print(f"[HALL] {hall['id']}: {mb:.2f} MB | tris int={tris_int} cut={tris_cut} | AO {ao_log}")


def main():
    for hall in GRAND_HALLS:
        build_hall_glb(hall)
    print("[HALL] ALL 6 HALLS COMPLETE.")


if __name__ == "__main__":
    main()
