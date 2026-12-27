import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Matrix

ROOT = r"C:\projects\sapa-asia"
KAYKIT = os.path.join(ROOT, "assets", "blender", "kaykit")
MEDIEVAL = os.path.join(KAYKIT, "medieval", "addons", "kaykit_medieval_hexagon_pack", "Assets", "gltf")
DUNGEON = os.path.join(KAYKIT, "dungeon", "addons", "kaykit_dungeon_remastered", "Assets", "gltf")
FURNITURE = os.path.join(KAYKIT, "furniture", "addons", "kaykit_furniture_bits", "Assets", "gltf")
RESTAURANT = os.path.join(KAYKIT, "restaurant", "addons", "kaykit_restaurant_bits", "Assets", "gltf")

OUT_BLEND = os.path.join(ROOT, "assets", "blender", "festival-island.blend")
OUT_GLB = os.path.join(ROOT, "landing", "media", "minigame", "world", "festival-island.glb")

# =========================================================================
# SHARED WORLD GEOMETRY CONSTANTS (EXACT SYNC WITH mg-world-3d.mjs)
# =========================================================================
ISLANDS = [
    {"id": "main", "x": 0.0, "z": 0.0, "rx": 102.0, "rz": 96.0, "baseH": 1.6},
    {"id": "east-isle", "x": 150.0, "z": 0.0, "rx": 38.0, "rz": 38.0, "baseH": 1.65},
    {"id": "west-isle", "x": -150.0, "z": 0.0, "rx": 38.0, "rz": 38.0, "baseH": 1.65},
    {"id": "north-isle", "x": 0.0, "z": -144.0, "rx": 36.0, "rz": 35.0, "baseH": 1.7},
    {"id": "south-isle", "x": 0.0, "z": 144.0, "rx": 36.0, "rz": 35.0, "baseH": 1.55},
]

GRAND_HALLS = [
    {
        "id": "grand-hall",
        "name": "Balai Agung Sapa Asia",
        "x": 0.0,
        "z": -32.0,
        "width": 20.0,
        "depth": 16.0,
        "doorWidth": 4.4,
        "floorH": 2.35,
    },
    {
        "id": "sakura-house",
        "name": "Rumah Teh Sakura",
        "x": 152.0,
        "z": -15.0,
        "width": 16.0,
        "depth": 12.0,
        "doorWidth": 4.0,
        "floorH": 2.3,
    },
]

# Dramatic Lantern-Valley-style sculpted highlands & coastal bluffs (synced with mg-world-3d.mjs!)
TERRAIN_HILLS = [
    {"x": -44.0, "z": -64.0, "h": 11.5, "r": 32.0},  # NW Waterfall Cliff Peak
    {"x": 44.0, "z": -64.0, "h": 10.2, "r": 32.0},   # NE Highland Windmill Ridge
    {"x": 68.0, "z": -36.0, "h": 6.8, "r": 28.0},    # East Terraced Bluff
    {"x": -68.0, "z": -36.0, "h": 7.2, "r": 28.0},   # West Terraced Bluff
    {"x": 64.0, "z": 48.0, "h": 6.2, "r": 30.0},     # SE Hilltop Grove
    {"x": -60.0, "z": 50.0, "h": 5.8, "r": 28.0},    # SW Harbor Cliff
    {"x": 0.0, "z": 66.0, "h": 3.4, "r": 24.0},      # South Bazaar Terrace
    {"x": 32.0, "z": -10.0, "h": 0.75, "r": 16.0},
    {"x": -32.0, "z": -10.0, "h": 0.7, "r": 16.0},
    {"x": 168.0, "z": 16.0, "h": 6.4, "r": 22.0},    # East Sakura Peak
    {"x": -166.0, "z": -12.0, "h": 8.6, "r": 23.0},  # West Observatory Mountain
    {"x": 0.0, "z": -164.0, "h": 6.8, "r": 22.0},    # North Windmill Crest
    {"x": -20.0, "z": 160.0, "h": 4.8, "r": 19.0},
    {"x": 20.0, "z": 160.0, "h": 4.8, "r": 19.0},
]

BRIDGES = [
    {"id": "bridge-east", "axis": "x", "a": 94.0, "b": 118.0, "fixed": 0.0, "halfW": 2.6, "arch": 1.35},
    {"id": "bridge-west", "axis": "x", "a": -118.0, "b": -94.0, "fixed": 0.0, "halfW": 2.6, "arch": 1.35},
    {"id": "bridge-north", "axis": "z", "a": -114.5, "b": -89.5, "fixed": 0.0, "halfW": 2.6, "arch": 1.35},
    {"id": "bridge-south", "axis": "z", "a": 89.5, "b": 114.5, "fixed": 0.0, "halfW": 2.6, "arch": 1.35},
]

PATH_SEGMENTS = [
    (0, 0, 174, 0, 3.1),
    (0, 0, -174, 0, 3.1),
    (0, 0, 0, -162, 3.1),
    (0, 0, 0, 162, 3.1),
    (0, 48, 44, 34, 2.5),
    (44, 34, 56, 0, 2.5),
    (56, 0, 42, -32, 2.5),
    (42, -32, 0, -48, 2.5),
    (0, -48, -42, -32, 2.5),
    (-42, -32, -56, 0, 2.5),
    (-56, 0, -44, 34, 2.5),
    (-44, 34, 0, 48, 2.5),
    (24, 0, 32, -10, 2.5),
    (-24, 0, -32, -10, 2.5),
    (-56, 0, -78, 34, 2.4),
    (-78, 34, -90, 36, 2.4),
    (152, 0, 152, -15, 2.6),
]


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def dist_to_segment(px, pz, ax, az, bx, bz):
    vx, vz = bx - ax, bz - az
    lsq = vx * vx + vz * vz
    if lsq < 1e-6:
        return math.hypot(px - ax, pz - az)
    t = max(0.0, min(1.0, ((px - ax) * vx + (pz - az) * vz) / lsq))
    return math.hypot(px - (ax + vx * t), pz - (az + vz * t))


def sample_path_factor(x, z):
    f = 1.0 - smoothstep(9.0, 11.4, math.hypot(x, z))
    hall_yard = math.hypot((x - 0.0) / 13.0, (z + 20.0) / 7.2)
    f = max(f, 1.0 - smoothstep(0.75, 1.12, hall_yard))
    for ax, az, bx, bz, hw in PATH_SEGMENTS:
        d = dist_to_segment(x, z, ax, az, bx, bz)
        w = 1.0 - smoothstep(hw - 0.6, hw + 0.9, d)
        if w > f:
            f = w
    return f


def sample_terrain_height(x, z):
    max_mask = 0.0
    base_land = 1.6
    for isl in ISLANDS:
        warp = math.sin(x * 0.045 + isl["z"] * 0.02) * 0.045 + math.cos(z * 0.045 - isl["x"] * 0.02) * 0.045
        r = math.hypot((x - isl["x"]) / isl["rx"], (z - isl["z"]) / isl["rz"]) + warp
        mask = 1.0 - smoothstep(0.72, 1.07, r)
        if mask > max_mask:
            max_mask = mask
            base_land = isl["baseH"]
    if max_mask <= 0.001:
        return -2.4

    h = -2.4 + (base_land + 2.4) * max_mask
    interior = smoothstep(0.32, 0.85, max_mask)
    if interior > 0.001:
        hill_boost = 0.0
        for hill in TERRAIN_HILLS:
            d = math.hypot(x - hill["x"], z - hill["z"])
            if d < hill["r"]:
                w = 1.0 - smoothstep(0.0, hill["r"], d)
                # Slightly terraced cliff profile for high scenic ridges!
                hill_boost += hill["h"] * (w * w * 0.55 + w * 0.45)
        plaza_flat = smoothstep(10.5, 19.0, math.hypot(x, z))
        # Gently carve down roads through steep hills so pathways stay comfortably walkable
        road_tame = 1.0 - sample_path_factor(x, z) * 0.42
        micro = (
            math.sin(x * 0.055) * math.cos(z * 0.055) * 0.42
            + math.sin((x + z) * 0.095) * 0.20
        ) * plaza_flat
        h += (hill_boost * road_tame + micro) * interior

    for hall in GRAND_HALLS:
        pad_x = max(0.0, abs(x - hall["x"]) - hall["width"] * 0.56)
        pad_z = max(0.0, abs(z - hall["z"]) - hall["depth"] * 0.56)
        dist_out = math.hypot(pad_x, pad_z)
        flat_blend = 1.0 - smoothstep(0.0, 9.5, dist_out)
        if flat_blend > 0.001:
            h = h + (hall["floorH"] - h) * flat_blend
    return h


def to_blender(tx, ty, tz):
    return Vector((tx, -tz, ty))


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_lin(h):
    r = ((h >> 16) & 255) / 255.0
    g = ((h >> 8) & 255) / 255.0
    b = (h & 255) / 255.0
    return (srgb_to_linear(r), srgb_to_linear(g), srgb_to_linear(b))


def lerp3(a, b, t):
    t = max(0.0, min(1.0, t))
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)


def make_collection(name, parent=None):
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def make_pbr_material(name, hex_color, roughness=0.82, metallic=0.0, emission_hex=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    r, g, b = hex_to_lin(hex_color)
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.26
    if emission_hex is not None and emission_strength > 0:
        er, eg, eb = hex_to_lin(emission_hex)
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (er, eg, eb, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_vcol_material(name, roughness=0.84, specular=0.16):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Color"
    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_empty(name, location, col, parent=None):
    emp = bpy.data.objects.new(name, None)
    emp.location = location
    col.objects.link(emp)
    if parent is not None:
        emp.parent = parent
    return emp


def create_box(name, size_xyz, loc_blender, mat, col, parent=None, rot_z=0.0, bevel=0.0):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size_xyz), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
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


# =========================================================================
# KAYKIT ASSET LIBRARY (SHARED MESH INSTANCING)
# =========================================================================
class KayKitLibrary:
    def __init__(self, template_col):
        self.template_col = template_col
        self.cache = {}

    def _load_template(self, filepath):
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
                xs.append(w.x)
                ys.append(w.y)
                zs.append(w.z)
        min_z = min(zs) if zs else 0.0
        cx = (min(xs) + max(xs)) * 0.5 if xs else 0.0
        cy = (min(ys) + max(ys)) * 0.5 if ys else 0.0

        entries = []
        for m in meshes:
            for slot in m.material_slots:
                mat = slot.material
                if mat and mat.node_tree:
                    bsdf = mat.node_tree.nodes.get("Principled BSDF")
                    if bsdf and "Roughness" in bsdf.inputs:
                        bsdf.inputs["Roughness"].default_value = max(0.68, bsdf.inputs["Roughness"].default_value)
            entries.append((m.data, m.matrix_world.copy(), m.name))

        info = {"entries": entries, "min_z": min_z, "cx": cx, "cy": cy}
        self.cache[filepath] = info
        return info

    def place(self, filepath, name, tx, tz, col, ty=None, y_offset=0.0, ry=0.0, scale=1.0,
              center_xy=False, ground_z=True, parent=None):
        info = self._load_template(filepath)
        ty = (sample_terrain_height(tx, tz) + y_offset) if ty is None else (ty + y_offset)
        holder = make_empty(name, to_blender(tx, ty, tz), col, parent=parent)
        holder.rotation_euler = Euler((0.0, 0.0, ry), 'XYZ')
        holder.scale = Vector(scale) if isinstance(scale, (tuple, list)) else Vector((scale, scale, scale))
        off_x = -info["cx"] if center_xy else 0.0
        off_y = -info["cy"] if center_xy else 0.0
        off_z = -info["min_z"] if ground_z else 0.0
        for idx, (mesh_data, mw, _) in enumerate(info["entries"]):
            obj = bpy.data.objects.new(f"{name}_{idx}", mesh_data)
            obj.matrix_basis = mw
            obj.location.x += off_x
            obj.location.y += off_y
            obj.location.z += off_z
            col.objects.link(obj)
            obj.parent = holder
        return holder


# =========================================================================
# GHIBLI / LANTERN-VALLEY SCULPTED STYLIZED TREES, BUSHES & MOSSY ROCKS
# (Organic branching curved trunks + radial sunlit/shaded multi-puff canopies!)
# =========================================================================
def add_tapered_branch(bm, points, radii, segs=7):
    rings = []
    for idx, (pt, rad) in enumerate(zip(points, radii)):
        if idx < len(points) - 1:
            tangent = (points[idx + 1] - pt).normalized()
        else:
            tangent = (pt - points[idx - 1]).normalized()
        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        side_a = tangent.cross(up).normalized()
        side_b = tangent.cross(side_a).normalized()
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            offset = (side_a * math.cos(ang) + side_b * math.sin(ang)) * rad
            ring.append(bm.verts.new(pt + offset))
        rings.append(ring)
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    bm.faces.new(rings[-1])


def create_fluffy_canopy_mesh(name, puffs, color_dark, color_mid, color_sun, seed=1):
    """Build organic multi-lobe Studio-Ghibli style foliage canopy with sunlit top & shaded inner core."""
    rng = random.Random(seed)
    bm = bmesh.new()
    all_centers = [Vector(p[0]) for p in puffs]
    crown_center = sum(all_centers, Vector((0, 0, 0))) / max(1, len(all_centers))

    for center_xyz, rx, ry, rz in puffs:
        c = Vector(center_xyz)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
        for v in ret["verts"]:
            n = v.co.normalized()
            # Organic leafy lobe bumps (no smooth plastic spheres!)
            bump = (
                1.0
                + 0.16 * math.sin(n.x * 5.2 + seed) * math.cos(n.y * 5.1)
                + 0.12 * math.cos(n.z * 6.0 - n.x * 4.3)
                + rng.uniform(-0.04, 0.04)
            )
            v.co = Vector((v.co.x * rx * bump + c.x, v.co.y * ry * bump + c.y, v.co.z * rz * bump + c.z))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True

    c_dark = hex_to_lin(color_dark)
    c_mid = hex_to_lin(color_mid)
    c_sun = hex_to_lin(color_sun)
    col_attr = mesh.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='POINT')

    zs = [v.co.z for v in mesh.vertices]
    zmin, zmax = min(zs), max(zs)
    zspan = max(0.01, zmax - zmin)
    for i, v in enumerate(mesh.vertices):
        h_frac = (v.co.z - zmin) / zspan
        radial = (v.co - crown_center).length
        out_bias = smoothstep(0.4, 2.8, radial)
        sun_bias = max(0.0, v.normal.z * 0.55 + v.normal.x * 0.25 + 0.35)
        t = max(0.0, min(1.0, h_frac * 0.55 + sun_bias * 0.32 + out_bias * 0.22))
        col = lerp3(c_dark, c_mid, t * 1.4) if t < 0.5 else lerp3(c_mid, c_sun, (t - 0.5) * 2.0)
        col_attr.data[i].color = (col[0], col[1], col[2], 1.0)

    mesh.materials.append(make_vcol_material(f"Mat_Foliage_{name}", roughness=0.86, specular=0.14))
    return mesh


def create_organic_trunk_mesh(name, branch_defs, bark_dark, bark_light):
    bm = bmesh.new()
    for pts, rads in branch_defs:
        add_tapered_branch(bm, [Vector(p) for p in pts], rads, segs=7)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True

    c0 = hex_to_lin(bark_dark)
    c1 = hex_to_lin(bark_light)
    col_attr = mesh.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='POINT')
    zs = [v.co.z for v in mesh.vertices]
    zmin, zmax = min(zs), max(zs)
    zspan = max(0.01, zmax - zmin)
    for i, v in enumerate(mesh.vertices):
        groove = 0.5 + 0.5 * math.sin(math.atan2(v.co.y, v.co.x) * 6.0 + v.co.z * 1.4)
        t = 0.25 + 0.45 * ((v.co.z - zmin) / zspan) + 0.30 * groove
        col = lerp3(c0, c1, t)
        col_attr.data[i].color = (col[0], col[1], col[2], 1.0)

    mesh.materials.append(make_vcol_material(f"Mat_Bark_{name}", roughness=0.92, specular=0.1))
    return mesh


def build_stylized_tree_archetypes():
    """Create 5 gorgeous reusable Ghibli/Lantern-Valley tree & bush mesh pairs (zero toy cones!)."""
    archetypes = {}

    # 1. Sprawling Sunlit Village Oak (warm emerald -> sunlit golden-lime canopy)
    oak_branches = [
        ([(0, 0, -0.35), (0.08, -0.05, 1.3), (-0.05, 0.08, 2.7), (0.04, 0.0, 3.8)], [0.58, 0.36, 0.28, 0.16]),
        ([(-0.04, 0.05, 2.5), (-0.95, 0.55, 3.45), (-1.75, 0.95, 4.1)], [0.22, 0.15, 0.08]),
        ([(0.05, -0.04, 2.6), (1.05, 0.45, 3.65), (1.85, 0.72, 4.35)], [0.22, 0.14, 0.08]),
        ([(0.0, 0.02, 2.8), (0.18, -1.05, 3.85), (0.35, -1.75, 4.55)], [0.20, 0.13, 0.08]),
        # Flared surface roots
        ([(0.22, 0.0, 0.35), (0.78, 0.18, -0.25)], [0.22, 0.08]),
        ([(-0.20, 0.15, 0.35), (-0.72, 0.55, -0.25)], [0.20, 0.08]),
        ([(0.0, -0.24, 0.35), (0.12, -0.80, -0.25)], [0.21, 0.08]),
    ]
    oak_puffs = [
        ((0.0, 0.0, 5.15), 2.15, 2.05, 1.45),
        ((-1.65, 0.85, 4.35), 1.65, 1.55, 1.15),
        ((1.75, 0.65, 4.55), 1.70, 1.55, 1.20),
        ((0.35, -1.65, 4.65), 1.65, 1.60, 1.15),
        ((-0.85, -0.95, 5.05), 1.50, 1.45, 1.10),
        ((0.95, -0.85, 5.25), 1.45, 1.40, 1.05),
        ((-0.75, 1.45, 4.85), 1.45, 1.40, 1.05),
        ((0.45, 1.35, 5.45), 1.35, 1.30, 1.00),
        ((0.0, 0.1, 6.05), 1.35, 1.30, 0.95),
    ]
    archetypes["oak"] = (
        create_organic_trunk_mesh("Oak_Trunk", oak_branches, 0x4A3122, 0x7A553B),
        create_fluffy_canopy_mesh("Oak_Canopy", oak_puffs, 0x295932, 0x4E8E42, 0x99C95B, seed=11),
    )

    # 2. Warm Autumn-Gold Maple (adds Lantern-Valley cozy golden-amber warmth!)
    archetypes["maple"] = (
        archetypes["oak"][0],
        create_fluffy_canopy_mesh("Maple_Canopy", oak_puffs, 0x7C3420, 0xC6632B, 0xF0AF48, seed=23),
    )

    # 3. Gnarled Weeping Sakura Blossom Tree (dark cherry bark + soft pink/blush blossom clouds!)
    sakura_branches = [
        ([(0, 0, -0.35), (0.28, -0.1, 1.15), (0.12, 0.16, 2.35), (-0.18, 0.1, 3.35)], [0.54, 0.36, 0.27, 0.16]),
        ([(0.10, 0.12, 2.2), (-1.15, 0.72, 3.1), (-2.25, 1.15, 3.55)], [0.22, 0.14, 0.08]),
        ([(0.16, 0.02, 2.4), (1.25, -0.45, 3.35), (2.35, -0.78, 3.75)], [0.21, 0.14, 0.08]),
        ([(-0.08, 0.12, 2.7), (0.45, 1.25, 3.65), (0.85, 2.1, 4.05)], [0.19, 0.13, 0.07]),
        ([(-0.12, 0.05, 2.8), (-0.65, -1.15, 3.7), (-1.1, -1.95, 4.0)], [0.19, 0.12, 0.07]),
        ([(0.25, 0.0, 0.35), (0.85, -0.22, -0.25)], [0.22, 0.08]),
        ([(-0.22, 0.18, 0.35), (-0.75, 0.62, -0.25)], [0.20, 0.08]),
    ]
    sakura_puffs = [
        ((0.0, 0.0, 4.65), 2.15, 2.05, 1.15),
        ((-2.1, 1.05, 3.85), 1.75, 1.65, 0.95),
        ((2.2, -0.75, 4.05), 1.75, 1.60, 0.95),
        ((0.8, 1.95, 4.25), 1.65, 1.55, 0.92),
        ((-1.05, -1.85, 4.15), 1.60, 1.55, 0.90),
        ((0.95, 0.65, 5.15), 1.45, 1.40, 0.88),
        ((-0.85, 0.45, 5.25), 1.50, 1.40, 0.90),
        ((0.15, -0.85, 4.95), 1.40, 1.35, 0.85),
    ]
    archetypes["sakura"] = (
        create_organic_trunk_mesh("Sakura_Trunk", sakura_branches, 0x3A2424, 0x62403E),
        create_fluffy_canopy_mesh("Sakura_Canopy", sakura_puffs, 0xB85678, 0xEA8DAC, 0xFFD9E6, seed=37),
    )

    # 4. Tall Alpine Layered Cedar (organic multi-bough mountain evergreen — NOT a traffic cone!)
    cedar_branches = [
        ([(0, 0, -0.35), (0.06, -0.04, 2.2), (-0.05, 0.06, 4.8), (0.02, 0.0, 7.2)], [0.44, 0.30, 0.18, 0.06]),
        ([(0.20, 0.0, 0.35), (0.65, 0.15, -0.25)], [0.18, 0.07]),
        ([(-0.20, 0.10, 0.35), (-0.60, 0.35, -0.25)], [0.18, 0.07]),
    ]
    cedar_puffs = [
        # Lower organic bough ring
        ((1.15, 0.25, 2.4), 1.35, 1.25, 0.72),
        ((-1.05, 0.55, 2.55), 1.35, 1.20, 0.70),
        ((0.15, -1.15, 2.45), 1.30, 1.25, 0.72),
        ((-0.45, 1.05, 2.65), 1.25, 1.20, 0.70),
        # Mid bough tier
        ((0.85, -0.45, 4.15), 1.20, 1.15, 0.68),
        ((-0.85, -0.25, 4.25), 1.15, 1.10, 0.68),
        ((0.05, 0.85, 4.35), 1.15, 1.10, 0.68),
        # Upper bough tier + crown
        ((0.45, 0.35, 5.75), 0.95, 0.90, 0.65),
        ((-0.45, -0.35, 5.85), 0.92, 0.88, 0.65),
        ((0.0, 0.0, 6.95), 0.75, 0.75, 0.82),
    ]
    archetypes["cedar"] = (
        create_organic_trunk_mesh("Cedar_Trunk", cedar_branches, 0x3D291D, 0x674732),
        create_fluffy_canopy_mesh("Cedar_Canopy", cedar_puffs, 0x1A4733, 0x2F6E4A, 0x5BA362, seed=53),
    )

    # 5. Curved Coastal Tropical Palm (for sandy beaches & southern harbor!)
    palm_branches = [
        ([(0, 0, -0.35), (0.35, 0.1, 1.5), (0.85, 0.22, 3.2), (1.35, 0.35, 4.9), (1.65, 0.42, 6.2)], [0.36, 0.28, 0.22, 0.17, 0.12]),
    ]
    # 7 arched palm fronds radiating from crown (1.65, 0.42, 6.2)
    bm_f = bmesh.new()
    crown = Vector((1.65, 0.42, 6.2))
    for k in range(7):
        ang = k * (math.pi * 2.0 / 7.0) + 0.2
        dx, dy = math.cos(ang), math.sin(ang)
        pts = [
            crown,
            crown + Vector((dx * 0.9, dy * 0.9, 0.48)),
            crown + Vector((dx * 2.0, dy * 2.0, 0.35)),
            crown + Vector((dx * 3.0, dy * 3.0, -0.25)),
            crown + Vector((dx * 3.7, dy * 3.7, -0.95)),
        ]
        widths = [0.16, 0.56, 0.66, 0.44, 0.06]
        px, py = -dy, dx
        prev_l = prev_r = None
        for pt, w in zip(pts, widths):
            vl = bm_f.verts.new(pt + Vector((px * w, py * w, -0.05)))
            vc = bm_f.verts.new(pt + Vector((0, 0, 0.08)))
            vr = bm_f.verts.new(pt - Vector((px * w, py * w, 0.05)))
            if prev_l is not None:
                bm_f.faces.new((prev_l, prev_c, vc, vl))
                bm_f.faces.new((prev_c, prev_r, vr, vc))
            prev_l, prev_c, prev_r = vl, vc, vr
    palm_canopy = bpy.data.meshes.new("Palm_Fronds")
    bm_f.to_mesh(palm_canopy)
    bm_f.free()
    for p in palm_canopy.polygons:
        p.use_smooth = True
    ca = palm_canopy.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='POINT')
    c_p0, c_p1 = hex_to_lin(0x2D6D38), hex_to_lin(0x7EC24E)
    for i, v in enumerate(palm_canopy.vertices):
        dist = (v.co - crown).length
        col = lerp3(c_p0, c_p1, min(1.0, dist / 3.8))
        ca.data[i].color = (col[0], col[1], col[2], 1.0)
    palm_canopy.materials.append(make_vcol_material("Mat_PalmFronds", roughness=0.78))
    archetypes["palm"] = (
        create_organic_trunk_mesh("Palm_Trunk", palm_branches, 0x6A4E36, 0x997451),
        palm_canopy,
    )

    # 6. Lush Flowering Meadow Bush & Stratified Mossy Boulder
    bush_puffs = [
        ((0.0, 0.0, 0.55), 0.95, 0.90, 0.68),
        ((0.65, 0.25, 0.42), 0.68, 0.65, 0.52),
        ((-0.58, -0.32, 0.45), 0.72, 0.66, 0.55),
        ((0.15, -0.55, 0.48), 0.64, 0.62, 0.50),
    ]
    archetypes["bush"] = create_fluffy_canopy_mesh("Village_Bush", bush_puffs, 0x285B32, 0x4A8C43, 0x89BF58, seed=71)
    archetypes["bush_sakura"] = create_fluffy_canopy_mesh("Sakura_Bush", bush_puffs, 0x8E4B68, 0xD87CA0, 0xFCD0E0, seed=79)

    # Stratified Mossy Cliff Boulder
    bm_r = bmesh.new()
    ret = bmesh.ops.create_icosphere(bm_r, subdivisions=2, radius=1.0)
    rng = random.Random(91)
    for v in ret["verts"]:
        n = v.co.normalized()
        strata = 1.0 + 0.18 * math.sin(n.z * 7.5) + 0.14 * math.cos(n.x * 4.2 - n.y * 3.8) + rng.uniform(-0.05, 0.05)
        v.co = Vector((v.co.x * 1.25 * strata, v.co.y * 1.05 * strata, v.co.z * 0.78 * strata + 0.55))
    rock_mesh = bpy.data.meshes.new("Mossy_Boulder")
    bm_r.to_mesh(rock_mesh)
    bm_r.free()
    ca_r = rock_mesh.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='POINT')
    c_rdark, c_rlight, c_rmoss = hex_to_lin(0x5B5952), hex_to_lin(0x9A9484), hex_to_lin(0x5C8E4C)
    for i, v in enumerate(rock_mesh.vertices):
        col = lerp3(c_rdark, c_rlight, smoothstep(0.0, 1.3, v.co.z))
        if v.normal.z > 0.52:
            col = lerp3(col, c_rmoss, smoothstep(0.52, 0.85, v.normal.z) * 0.85)
        ca_r.data[i].color = (col[0], col[1], col[2], 1.0)
    rock_mesh.materials.append(make_vcol_material("Mat_MossyBoulder", roughness=0.92))
    archetypes["boulder"] = rock_mesh

    return archetypes


def place_stylized_tree(archetypes, kind, name, tx, tz, col, scale=1.0, ry=0.0):
    gy = sample_terrain_height(tx, tz) - 0.14
    holder = make_empty(name, to_blender(tx, gy, tz), col)
    holder.rotation_euler = Euler((0.0, 0.0, ry), 'XYZ')
    holder.scale = Vector((scale, scale, scale))
    trunk_mesh, canopy_mesh = archetypes[kind]
    o_t = bpy.data.objects.new(f"{name}_Trunk", trunk_mesh)
    o_c = bpy.data.objects.new(f"{name}_Canopy", canopy_mesh)
    col.objects.link(o_t)
    col.objects.link(o_c)
    o_t.parent = holder
    o_c.parent = holder
    return holder


# =========================================================================
# 1. SCULPTED TERRAIN ARCHIPELAGO
# =========================================================================
def build_terrain_mesh(col):
    size = 430.0
    segs = 184
    step = size / segs
    half = size * 0.5

    verts = []
    faces = []
    for iz in range(segs + 1):
        tz = -half + iz * step
        for ix in range(segs + 1):
            tx = -half + ix * step
            ty = sample_terrain_height(tx, tz)
            verts.append(to_blender(tx, ty, tz))

    stride = segs + 1
    for iz in range(segs):
        for ix in range(segs):
            a = iz * stride + ix
            b = a + 1
            c = a + stride + 1
            d = a + stride
            faces.append((a, d, c, b))

    mesh = bpy.data.meshes.new("Terrain_Archipelago_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = True

    col_attr = mesh.color_attributes.new(name="Color", type='FLOAT_COLOR', domain='POINT')
    c_seabed = hex_to_lin(0x3B7A8C)
    c_wet_sand = hex_to_lin(0xC8B080)
    c_beach = hex_to_lin(0xEFE0B4)
    c_meadow = hex_to_lin(0x63A34E)
    c_sunlit = hex_to_lin(0x88C25F)
    c_moss = hex_to_lin(0x478244)
    c_hilltop = hex_to_lin(0x7AB65B)
    c_cliff = hex_to_lin(0x7B7466)
    c_path = hex_to_lin(0xDCC79E)
    c_path_dark = hex_to_lin(0xC3AA82)

    for idx, v in enumerate(mesh.vertices):
        tx = v.co.x
        tz = -v.co.y
        ty = v.co.z
        nz = v.normal.z

        mottling = math.sin(tx * 0.11) * math.cos(tz * 0.13) * 0.5 + 0.5
        fine = math.sin(tx * 0.37 + tz * 0.33) * 0.5 + 0.5

        if ty < -0.45:
            out = c_seabed
        elif ty < 0.22:
            out = lerp3(c_seabed, c_wet_sand, smoothstep(-0.45, 0.22, ty))
        elif ty < 0.78:
            out = lerp3(c_wet_sand, c_beach, smoothstep(0.22, 0.78, ty))
        else:
            out = lerp3(c_meadow, c_sunlit, mottling * 0.55)
            out = lerp3(out, c_moss, fine * 0.24)
            if ty > 3.5:
                out = lerp3(out, c_hilltop, smoothstep(3.5, 8.0, ty) * 0.45)
            beach_mix = 1.0 - smoothstep(0.78, 1.38, ty)
            if beach_mix > 0.0:
                out = lerp3(out, c_beach, beach_mix)
            if nz < 0.90:
                out = lerp3(out, c_cliff, smoothstep(0.90, 0.70, nz) * 0.82)
            pf = sample_path_factor(tx, tz)
            if pf > 0.02:
                pshade = lerp3(c_path, c_path_dark, fine * 0.28)
                out = lerp3(out, pshade, pf * 0.92)

        col_attr.data[idx].color = (out[0], out[1], out[2], 1.0)

    mesh.materials.append(make_vcol_material("Mat_Terrain_Archipelago", roughness=0.92, specular=0.10))
    obj = bpy.data.objects.new("Terrain_Archipelago", mesh)
    col.objects.link(obj)
    return obj


# =========================================================================
# 2. WALK-IN GRAND HALLS (KAYKIT DUNGEON + FURNITURE + RESTAURANT + ROOF)
# =========================================================================
def build_tiered_asian_roof(name, width, depth, wall_h, roof_hex, trim_hex, col, parent):
    roof_mat = make_pbr_material(f"Mat_Roof_{name}", roof_hex, roughness=0.58)
    trim_mat = make_pbr_material(f"Mat_Trim_{name}", trim_hex, roughness=0.38, metallic=0.35)
    beam_mat = make_pbr_material("Mat_DarkTimber", 0x4E2E1A, roughness=0.8)

    tiers = [
        (width + 3.2, depth + 3.2, wall_h + 0.05, 2.2, 0.62),
        (width * 0.72, depth * 0.70, wall_h + 2.25, 1.9, 0.25),
    ]
    for idx, (tw, td, base_z, th, top_ratio) in enumerate(tiers):
        create_box(f"{name}_Eave_{idx}", (tw, td, 0.28), Vector((0, 0, base_z + 0.14)), beam_mat, col, parent=parent, bevel=0.04)
        mesh = bpy.data.meshes.new(f"{name}_RoofTier_{idx}_Mesh")
        bm = bmesh.new()
        hw0, hd0 = tw * 0.5, td * 0.5
        hw1, hd1 = hw0 * top_ratio, hd0 * top_ratio
        z0 = base_z + 0.24
        z1 = base_z + 0.24 + th
        v0 = bm.verts.new((-hw0, -hd0, z0 + 0.22))
        v1 = bm.verts.new((hw0, -hd0, z0 + 0.22))
        v2 = bm.verts.new((hw0, hd0, z0 + 0.22))
        v3 = bm.verts.new((-hw0, hd0, z0 + 0.22))
        v4 = bm.verts.new((-hw1, -hd1, z1))
        v5 = bm.verts.new((hw1, -hd1, z1))
        v6 = bm.verts.new((hw1, hd1, z1))
        v7 = bm.verts.new((-hw1, hd1, z1))
        bm.faces.new((v0, v1, v5, v4))
        bm.faces.new((v1, v2, v6, v5))
        bm.faces.new((v2, v3, v7, v6))
        bm.faces.new((v3, v0, v4, v7))
        bm.faces.new((v4, v5, v6, v7))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(f"{name}_RoofTier_{idx}", mesh)
        obj.data.materials.append(roof_mat)
        col.objects.link(obj)
        obj.parent = parent

    top_z = wall_h + 4.35
    ridge_len = width * 0.34
    create_box(f"{name}_Ridge", (ridge_len, 0.42, 0.38), Vector((0, 0, top_z)), trim_mat, col, parent=parent, bevel=0.06)
    for sx in (-1, 1):
        create_box(f"{name}_Finial_{sx}", (0.48, 0.48, 0.78), Vector((sx * (ridge_len * 0.5 + 0.15), 0, top_z + 0.22)), trim_mat, col, parent=parent, bevel=0.08)


def build_kaykit_grand_hall(lib, hall, interior_col, cutout_col):
    hx, hz = hall["x"], hall["z"]
    W, D = hall["width"], hall["depth"]
    floor_h = hall["floorH"]
    is_main = hall["id"] == "grand-hall"
    cols_x = int(round(W / 4.0))
    rows_z = int(round(D / 4.0))

    root_int = make_empty(f"Hall_{hall['id'].replace('-', '_')}_Interior", to_blender(hx, floor_h, hz), interior_col)
    cutout_name = "Cutout_grand_hall" if is_main else "Cutout_sakura_house"
    root_cut = make_empty(cutout_name, to_blender(hx, floor_h, hz), cutout_col)

    stone_mat = make_pbr_material("Mat_HallStone", 0x9B9180, roughness=0.9)
    ember_mat = make_pbr_material("Mat_HearthEmber", 0xFF8C2A, roughness=0.4, emission_hex=0xFF6B1A, emission_strength=3.0)
    timber_mat = make_pbr_material("Mat_HallTimber", 0x5B361E, roughness=0.82)
    gold_mat = make_pbr_material("Mat_HallGold", 0xE7B754, roughness=0.35, metallic=0.55)

    create_box(f"{hall['id']}_Plinth", (W + 1.4, D + 1.4, 2.2), Vector((0, 0, -1.04)), stone_mat, interior_col, parent=root_int, bevel=0.08)

    f_wood = os.path.join(DUNGEON, "floor_wood_large.gltf.glb")
    f_dark = os.path.join(DUNGEON, "floor_wood_large_dark.gltf.glb")
    for ix in range(cols_x):
        for iz in range(rows_z):
            lx = -W * 0.5 + 2.0 + ix * 4.0
            lz = -D * 0.5 + 2.0 + iz * 4.0
            tile = f_dark if (ix + iz) % 2 == 0 else f_wood
            lib.place(tile, f"{hall['id']}_Floor_{ix}_{iz}", lx, lz, interior_col, ty=0.06, parent=root_int, ground_z=False)

    stairs_path = os.path.join(DUNGEON, "stairs_wood_decorated.gltf.glb")
    lib.place(stairs_path, f"{hall['id']}_PorchStairs", 0.0, D * 0.5 + 1.15, interior_col, ty=-0.12, ry=0.0, scale=(1.15, 0.48, 0.11), parent=root_int)

    w_plain = os.path.join(DUNGEON, "wall.gltf.glb")
    w_win = os.path.join(DUNGEON, "wall_window_open.gltf.glb")
    w_arch = os.path.join(DUNGEON, "wall_arched.gltf.glb")
    w_shelf = os.path.join(DUNGEON, "wall_shelves.gltf.glb")
    w_pillar = os.path.join(DUNGEON, "wall_pillar.gltf.glb")

    wall_scale_z = 1.18 if is_main else 1.05
    wall_h = 4.0 * wall_scale_z

    for ix in range(cols_x):
        lx = -W * 0.5 + 2.0 + ix * 4.0
        wf = w_arch if ix == cols_x // 2 else (w_shelf if ix in (1, cols_x - 2) else w_win)
        lib.place(wf, f"{hall['id']}_WallBack_{ix}", lx, -D * 0.5 + 0.35, interior_col, ty=0.05, ry=0.0, scale=(1.0, 1.0, wall_scale_z), parent=root_int)

    for iz in range(rows_z):
        lz = -D * 0.5 + 2.0 + iz * 4.0
        wf = w_win if iz % 2 == 0 else w_shelf
        lib.place(wf, f"{hall['id']}_WallLeft_{iz}", -W * 0.5 + 0.35, lz, interior_col, ty=0.05, ry=math.pi * 0.5, scale=(1.0, 1.0, wall_scale_z), parent=root_int)
        lib.place(wf, f"{hall['id']}_WallRight_{iz}", W * 0.5 - 0.35, lz, interior_col, ty=0.05, ry=-math.pi * 0.5, scale=(1.0, 1.0, wall_scale_z), parent=root_int)

    for sx in (-1, 1):
        for sz in (-1, 1):
            lib.place(w_pillar, f"{hall['id']}_Corner_{sx}_{sz}", sx * (W * 0.5 - 0.25), sz * (D * 0.5 - 0.25), interior_col, ty=0.05, scale=(1.1, 1.1, wall_scale_z), parent=root_int)

    # Front wall (+Z) with WIDE OPEN timber-framed entrance portal (no closed door blocking the view!)
    center_idx = cols_x // 2
    for ix in range(cols_x):
        lx = -W * 0.5 + 2.0 + ix * 4.0
        if (cols_x % 2 == 1 and ix == center_idx) or (cols_x % 2 == 0 and ix in (center_idx - 1, center_idx)):
            continue
        lib.place(w_win, f"{hall['id']}_WallFront_{ix}", lx, D * 0.5 - 0.35, cutout_col, ty=0.05, ry=math.pi, scale=(1.0, 1.0, wall_scale_z), parent=root_cut)

    if cols_x % 2 == 0:
        for sx in (-1, 1):
            lib.place(w_plain, f"{hall['id']}_FrontFill_{sx}", sx * 4.2, D * 0.5 - 0.35, cutout_col, ty=0.05, ry=math.pi, scale=(0.9, 1.0, wall_scale_z), parent=root_cut)

    # Ornate open timber header beam & vermilion entrance columns framing the wide open portal
    portal_w = 4.6
    vermilion = make_pbr_material("Mat_PortalRed", 0xB43627, roughness=0.55)
    create_box(f"{hall['id']}_PortalLintel", (portal_w + 1.2, 0.95, 0.95), to_blender(0.0, wall_h - 0.38, D * 0.5 - 0.35), timber_mat, cutout_col, parent=root_cut, bevel=0.06)
    for sx in (-1, 1):
        create_box(f"{hall['id']}_PortalCol_{sx}", (0.52, 0.52, wall_h), to_blender(sx * (portal_w * 0.5), wall_h * 0.5, D * 0.5 - 0.15), vermilion, cutout_col, parent=root_cut, bevel=0.05)

    banner_red = os.path.join(DUNGEON, "banner_patternA_red.gltf.glb")
    banner_green = os.path.join(DUNGEON, "banner_patternA_green.gltf.glb")
    torch_mnt = os.path.join(DUNGEON, "torch_mounted.gltf.glb")
    for sx in (-1, 1):
        lib.place(banner_red if is_main else banner_green, f"{hall['id']}_FrontBanner_{sx}", sx * 3.1, D * 0.5 + 0.15, cutout_col, ty=1.8, ry=0.0, scale=1.05, parent=root_cut, ground_z=False)
        lib.place(torch_mnt, f"{hall['id']}_FrontTorch_{sx}", sx * 2.55, D * 0.5 + 0.20, cutout_col, ty=2.55, ry=0.0, scale=1.1, parent=root_cut, ground_z=False)

    build_tiered_asian_roof(hall["id"], W, D, wall_h, 0x214C3F if is_main else 0x8F2E28, 0xE6B554, cutout_col, root_cut)

    # Cozy firelit stone hearth on back wall
    hearth_z = -D * 0.5 + 1.35
    create_box(f"{hall['id']}_Chimney", (3.6, 1.5, wall_h + 2.4), to_blender(0.0, (wall_h + 2.4) * 0.5, hearth_z), stone_mat, interior_col, parent=root_int, bevel=0.1)
    create_box(f"{hall['id']}_Mantel", (4.2, 1.85, 0.36), to_blender(0.0, 2.35, hearth_z + 0.1), timber_mat, interior_col, parent=root_int, bevel=0.05)
    create_box(f"{hall['id']}_Embers", (2.1, 0.8, 0.45), to_blender(0.0, 0.38, hearth_z + 0.45), ember_mat, interior_col, parent=root_int, bevel=0.08)

    rug_rect = os.path.join(FURNITURE, "rug_rectangle_stripes_A.gltf")
    rug_oval = os.path.join(FURNITURE, "rug_oval_A.gltf")
    shelf_big = os.path.join(FURNITURE, "shelf_B_large_decorated.gltf")
    cabinet = os.path.join(FURNITURE, "cabinet_medium_decorated.gltf")
    armchair = os.path.join(FURNITURE, "armchair_pillows.gltf")
    couch = os.path.join(FURNITURE, "couch_pillows.gltf")
    chair_w = os.path.join(FURNITURE, "chair_A_wood.gltf")
    lamp_stand = os.path.join(FURNITURE, "lamp_standing.gltf")
    table_long = os.path.join(DUNGEON, "table_long_tablecloth_decorated_A.gltf.glb")
    table_med = os.path.join(DUNGEON, "table_medium_decorated_A.gltf.glb")
    candle = os.path.join(DUNGEON, "candle_triple.gltf.glb")
    chest_gold = os.path.join(DUNGEON, "chest_gold.glb")
    keg = os.path.join(DUNGEON, "keg_decorated.gltf.glb")
    crates = os.path.join(DUNGEON, "crates_stacked.gltf.glb")
    tea_table = os.path.join(RESTAURANT, "kitchentable_A_large_decorated.gltf")
    tea_counter = os.path.join(RESTAURANT, "kitchencounter_straight_A_decorated.gltf")

    if is_main:
        lib.place(rug_rect, "Hall_CarpetCenter", 0.0, 1.0, interior_col, ty=0.14, ry=math.pi * 0.5, scale=(2.3, 1.9, 1.0), parent=root_int)
        lib.place(rug_oval, "Hall_CarpetHearth", 0.0, -4.2, interior_col, ty=0.14, ry=0.0, scale=(1.6, 1.4, 1.0), parent=root_int)
        lib.place(table_long, "Hall_MainTable", 0.0, 0.2, interior_col, ty=0.14, ry=math.pi * 0.5, scale=1.05, parent=root_int)
        create_box("Hall_MapPlate", (2.8, 1.4, 0.08), to_blender(0.0, 1.15, 0.2), gold_mat, interior_col, parent=root_int, bevel=0.02)
        for lx in (-1.4, 0.0, 1.4):
            lib.place(chair_w, f"Hall_ChairN_{lx}", lx, -1.5, interior_col, ty=0.14, ry=0.0, scale=1.1, parent=root_int)
            lib.place(chair_w, f"Hall_ChairS_{lx}", lx, 1.9, interior_col, ty=0.14, ry=math.pi, scale=1.1, parent=root_int)
        lib.place(couch, "Hall_CouchL", -6.8, -1.5, interior_col, ty=0.14, ry=math.pi * 0.5, scale=1.15, parent=root_int)
        lib.place(armchair, "Hall_ArmchairL", -5.2, -4.0, interior_col, ty=0.14, ry=0.5, scale=1.1, parent=root_int)
        lib.place(table_med, "Hall_SideTableL", -5.0, -1.5, interior_col, ty=0.14, ry=0.0, scale=0.85, parent=root_int)
        lib.place(couch, "Hall_CouchR", 6.8, -1.5, interior_col, ty=0.14, ry=-math.pi * 0.5, scale=1.15, parent=root_int)
        lib.place(armchair, "Hall_ArmchairR", 5.2, -4.0, interior_col, ty=0.14, ry=-0.5, scale=1.1, parent=root_int)
        lib.place(table_med, "Hall_SideTableR", 5.0, -1.5, interior_col, ty=0.14, ry=0.0, scale=0.85, parent=root_int)
        lib.place(shelf_big, "Hall_ShelfL", -8.2, 2.8, interior_col, ty=0.14, ry=math.pi * 0.5, scale=1.35, parent=root_int)
        lib.place(shelf_big, "Hall_ShelfR", 8.2, 2.8, interior_col, ty=0.14, ry=-math.pi * 0.5, scale=1.35, parent=root_int)
        lib.place(cabinet, "Hall_CabinetL", -6.0, -6.4, interior_col, ty=0.14, ry=0.0, scale=1.25, parent=root_int)
        lib.place(cabinet, "Hall_CabinetR", 6.0, -6.4, interior_col, ty=0.14, ry=0.0, scale=1.25, parent=root_int)
        lib.place(chest_gold, "Hall_Chest", -7.8, -5.8, interior_col, ty=0.14, ry=0.5, scale=0.95, parent=root_int)
        lib.place(keg, "Hall_Keg1", 7.8, -5.6, interior_col, ty=0.14, ry=0.0, scale=1.0, parent=root_int)
        lib.place(crates, "Hall_Crates1", 7.6, 5.2, interior_col, ty=0.14, ry=-0.3, scale=0.9, parent=root_int)
        lib.place(lamp_stand, "Hall_LampL", -7.8, 0.5, interior_col, ty=0.14, ry=0.0, scale=1.2, parent=root_int)
        lib.place(lamp_stand, "Hall_LampR", 7.8, 0.5, interior_col, ty=0.14, ry=0.0, scale=1.2, parent=root_int)
        for sx in (-1, 1):
            lib.place(banner_red, f"Hall_InBanner_{sx}", sx * 4.0, -D * 0.5 + 0.9, interior_col, ty=1.8, ry=0.0, scale=1.0, parent=root_int, ground_z=False)
            lib.place(torch_mnt, f"Hall_InTorch_{sx}", sx * 2.5, -D * 0.5 + 0.9, interior_col, ty=2.6, ry=0.0, scale=1.05, parent=root_int, ground_z=False)
            lib.place(candle, f"Hall_Candle_{sx}", sx * 1.4, 0.2, interior_col, ty=1.1, ry=0.0, scale=0.9, parent=root_int, ground_z=False)
    else:
        lib.place(rug_oval, "Sakura_Carpet", 0.0, 0.4, interior_col, ty=0.14, ry=0.0, scale=(2.2, 1.8, 1.0), parent=root_int)
        lib.place(tea_table, "Sakura_TeaTable", 0.0, 0.2, interior_col, ty=0.14, ry=0.0, scale=1.05, parent=root_int)
        lib.place(tea_counter, "Sakura_CounterL", -5.6, -2.6, interior_col, ty=0.14, ry=math.pi * 0.5, scale=1.0, parent=root_int)
        lib.place(tea_counter, "Sakura_CounterR", 5.6, -2.6, interior_col, ty=0.14, ry=-math.pi * 0.5, scale=1.0, parent=root_int)
        for lx in (-1.0, 1.0):
            lib.place(chair_w, f"Sakura_ChairN_{lx}", lx, -1.4, interior_col, ty=0.14, ry=0.0, scale=1.05, parent=root_int)
            lib.place(chair_w, f"Sakura_ChairS_{lx}", lx, 1.8, interior_col, ty=0.14, ry=math.pi, scale=1.05, parent=root_int)
        lib.place(shelf_big, "Sakura_Shelf", 5.6, 2.2, interior_col, ty=0.14, ry=-math.pi * 0.5, scale=1.2, parent=root_int)
        lib.place(lamp_stand, "Sakura_LampL", -5.8, 2.8, interior_col, ty=0.14, ry=0.0, scale=1.15, parent=root_int)
        lib.place(lamp_stand, "Sakura_LampR", 5.8, 2.8, interior_col, ty=0.14, ry=0.0, scale=1.15, parent=root_int)
        lib.place(candle, "Sakura_Candle", 0.0, 0.2, interior_col, ty=1.12, ry=0.0, scale=0.85, parent=root_int, ground_z=False)


# =========================================================================
# 3. HANGING LANTERN GARLANDS, STONE GARDEN LANTERNS, WATERFALL & BRIDGES
# =========================================================================
def build_lantern_garland(name, ax, az, bx, bz, col, post_h=4.6, lamps=5):
    """Build cozy Lantern-Valley festoon string lights draped across streets & plazas!"""
    wood_mat = make_pbr_material("Mat_GarlandPost", 0x5A3721, roughness=0.82)
    cord_mat = make_pbr_material("Mat_GarlandCord", 0x2F231B, roughness=0.9)
    glow_a = make_pbr_material("Mat_GarlandGlowAmber", 0xFFE39E, roughness=0.25, emission_hex=0xFFAA3B, emission_strength=2.8)
    glow_r = make_pbr_material("Mat_GarlandGlowRed", 0xFF9C7E, roughness=0.25, emission_hex=0xFF5A36, emission_strength=2.4)

    ya = sample_terrain_height(ax, az)
    yb = sample_terrain_height(bx, bz)
    grp = make_empty(name, Vector((0, 0, 0)), col)

    # Timber poles at both endpoints
    create_box(f"{name}_PostA", (0.24, 0.24, post_h), to_blender(ax, ya + post_h * 0.5 - 0.2, az), wood_mat, col, parent=grp, bevel=0.03)
    create_box(f"{name}_PostB", (0.24, 0.24, post_h), to_blender(bx, yb + post_h * 0.5 - 0.2, bz), wood_mat, col, parent=grp, bevel=0.03)

    # Catenary string cord (exact vector tracking in Blender space -> seamless curve!)
    top_a = to_blender(ax, ya + post_h - 0.35, az)
    top_b = to_blender(bx, yb + post_h - 0.35, bz)
    segs = lamps + 1
    for i in range(segs):
        t0, t1 = i / segs, (i + 1) / segs
        p0 = top_a.lerp(top_b, t0) - Vector((0, 0, math.sin(t0 * math.pi) * 0.85))
        p1 = top_a.lerp(top_b, t1) - Vector((0, 0, math.sin(t1 * math.pi) * 0.85))
        diff = p1 - p0
        mid = (p0 + p1) * 0.5
        cord = create_box(f"{name}_Cord_{i}", (0.045, diff.length + 0.04, 0.045), mid, cord_mat, col, parent=grp)
        cord.rotation_euler = diff.to_track_quat('Y', 'Z').to_euler()

    for i in range(1, segs):
        t = i / segs
        p = top_a.lerp(top_b, t) - Vector((0, 0, math.sin(t * math.pi) * 0.85 + 0.26))
        create_box(f"{name}_Lamp_{i}", (0.34, 0.34, 0.44), p, glow_a if i % 2 == 1 else glow_r, col, parent=grp, bevel=0.08)


def build_cliff_waterfall_and_pond(col, boulder_mesh):
    """Build a scenic cascading waterfall pouring down the NW highland cliff into a turquoise pond!"""
    wf_mat = make_pbr_material("Mat_WaterfallFoam", 0x9CECF2, roughness=0.18, emission_hex=0x52C9D6, emission_strength=0.45)
    pond_mat = make_pbr_material("Mat_CliffPond", 0x2AB8C4, roughness=0.12, emission_hex=0x16788C, emission_strength=0.22)

    grp = make_empty("Landmark_CliffWaterfall", Vector((0, 0, 0)), col)
    # Waterfall tumbles from NW cliff top (-36, -59) down to pond basin (-27, -49)
    p_top = Vector((-36.5, sample_terrain_height(-36.5, -59.5) + 0.2, -59.5))
    p_bot = Vector((-28.5, sample_terrain_height(-28.5, -51.5) + 0.15, -51.5))

    # Multi-tier falling aqua water ribbon
    steps = 8
    for i in range(steps):
        t0, t1 = i / steps, (i + 1) / steps
        a = p_top.lerp(p_bot, t0)
        b = p_top.lerp(p_bot, t1)
        mid = (a + b) * 0.5
        mid.y = max(mid.y, sample_terrain_height(mid.x, mid.z) + 0.45)
        seg_len = (b - a).length + 0.35
        ang = math.atan2(b.x - a.x, b.z - a.z)
        pitch = math.atan2(a.y - b.y, math.hypot(b.x - a.x, b.z - a.z))
        rib = create_box(f"Waterfall_Stream_{i}", (3.2 + t0 * 1.4, seg_len, 0.48), to_blender(mid.x, mid.y, mid.z), wf_mat, col, parent=grp, bevel=0.08)
        rib.rotation_euler = Euler((-pitch, 0.0, ang), 'XYZ')

    # Glowing turquoise splash pool at waterfall base
    pool_y = sample_terrain_height(-27.0, -49.5) + 0.12
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=28, radius1=5.4, radius2=5.2, depth=0.35)
    pmesh = bpy.data.meshes.new("CliffPond_Mesh")
    bm.to_mesh(pmesh)
    bm.free()
    pobj = bpy.data.objects.new("CliffPond", pmesh)
    pobj.location = to_blender(-27.0, pool_y, -49.5)
    pobj.data.materials.append(pond_mat)
    col.objects.link(pobj)
    pobj.parent = grp

    # Ring of mossy boulders framing the waterfall cliff & splash pond
    ring_rocks = [
        (-39, -58, 3.4), (-33, -61, 3.2), (-36, -54, 2.8), (-31, -56, 2.6),
        (-22, -50, 2.2), (-25, -45, 2.0), (-31, -47, 2.3), (-38, -63, 4.0),
    ]
    for idx, (rx, rz, rsc) in enumerate(ring_rocks):
        obj = bpy.data.objects.new(f"Waterfall_Rock_{idx}", boulder_mesh)
        obj.location = to_blender(rx, sample_terrain_height(rx, rz) - 0.35, rz)
        obj.rotation_euler = Euler((0, 0, idx * 1.1), 'XYZ')
        obj.scale = Vector((rsc, rsc * 0.9, rsc * 0.85))
        col.objects.link(obj)
        obj.parent = grp


def build_bridges_and_landmarks(col, boulder_mesh):
    deck_a = make_pbr_material("Mat_BridgeDeckA", 0xC28A55, roughness=0.8)
    deck_b = make_pbr_material("Mat_BridgeDeckB", 0xAB7443, roughness=0.84)
    beam_mat = make_pbr_material("Mat_BridgeBeam", 0x6A4125, roughness=0.85)
    rail_mat = make_pbr_material("Mat_BridgeRed", 0xB83928, roughness=0.56)
    stone_mat = make_pbr_material("Mat_BridgeStone", 0xA8A092, roughness=0.9)
    brass_mat = make_pbr_material("Mat_BridgeBrass", 0xE6B555, roughness=0.32, metallic=0.65)
    lamp_mat = make_pbr_material("Mat_BridgeLamp", 0xFFF0BE, roughness=0.3, emission_hex=0xFFB84D, emission_strength=2.2)

    for br in BRIDGES:
        length = br["b"] - br["a"]
        mid = (br["a"] + br["b"]) * 0.5
        width = br["halfW"] * 2.0
        if br["axis"] == "x":
            yA = max(1.3, sample_terrain_height(br["a"], br["fixed"]))
            yB = max(1.3, sample_terrain_height(br["b"], br["fixed"]))
            origin = to_blender(mid, 0.0, br["fixed"])
            rot_z = 0.0
        else:
            yA = max(1.3, sample_terrain_height(br["fixed"], br["a"]))
            yB = max(1.3, sample_terrain_height(br["fixed"], br["b"]))
            origin = to_blender(br["fixed"], 0.0, mid)
            rot_z = -math.pi * 0.5

        grp = make_empty(f"Bridge_{br['id']}", origin, col)
        grp.rotation_euler = Euler((0.0, 0.0, rot_z), 'XYZ')

        def arch_y(t):
            return yA + (yB - yA) * t + math.sin(t * math.pi) * br["arch"]

        def arch_slope(t):
            return math.atan2(((yB - yA) + math.cos(t * math.pi) * math.pi * br["arch"]) / length, 1.0)

        planks = 32
        pstep = length / planks
        for i in range(planks):
            t = (i + 0.5) / planks
            lx = (t - 0.5) * length
            p = create_box(f"{br['id']}_Plank_{i}", (pstep * 1.06, width - 0.16, 0.18), Vector((lx, 0.0, arch_y(t))), deck_a if i % 2 == 0 else deck_b, col, parent=grp)
            p.rotation_euler.y = -arch_slope(t)

        for d_dir, end_y in ((-1, yA), (1, yB)):
            create_box(f"{br['id']}_Abut_{d_dir}", (1.8, width + 0.6, 2.6), Vector((d_dir * (length * 0.5 + 0.3), 0.0, end_y - 1.2)), stone_mat, col, parent=grp, bevel=0.06)

        for side in (-1, 1):
            sy = side * (br["halfW"] - 0.12)
            segs = 10
            for i in range(segs):
                t0, t1 = i / segs, (i + 1) / segs
                x0, z0 = (t0 - 0.5) * length, arch_y(t0)
                x1, z1 = (t1 - 0.5) * length, arch_y(t1)
                slen = math.hypot(x1 - x0, z1 - z0) + 0.05
                ang = math.atan2(z1 - z0, x1 - x0)
                mx, mz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
                s_beam = create_box(f"{br['id']}_Str_{side}_{i}", (slen, 0.24, 0.30), Vector((mx, sy, mz - 0.1)), beam_mat, col, parent=grp)
                s_beam.rotation_euler.y = -ang
                s_top = create_box(f"{br['id']}_Rail_{side}_{i}", (slen, 0.16, 0.15), Vector((mx, sy, mz + 1.0)), rail_mat, col, parent=grp)
                s_top.rotation_euler.y = -ang
                s_mid = create_box(f"{br['id']}_Mid_{side}_{i}", (slen, 0.10, 0.09), Vector((mx, sy, mz + 0.54)), beam_mat, col, parent=grp)
                s_mid.rotation_euler.y = -ang

            for i in range(9):
                t = i / 8.0
                lx, lz = (t - 0.5) * length, arch_y(t)
                is_end = i in (0, 4, 8)
                ph = 1.52 if is_end else 1.12
                pw = 0.24 if is_end else 0.15
                create_box(f"{br['id']}_Post_{side}_{i}", (pw, pw, ph), Vector((lx, sy, lz + ph * 0.5 - 0.05)), rail_mat if is_end else beam_mat, col, parent=grp)
                if is_end:
                    create_box(f"{br['id']}_Cap_{side}_{i}", (0.30, 0.30, 0.08), Vector((lx, sy, lz + ph)), brass_mat, col, parent=grp)
                    create_box(f"{br['id']}_Lamp_{side}_{i}", (0.24, 0.24, 0.30), Vector((lx, sy, lz + ph + 0.18)), lamp_mat, col, parent=grp)
            for pt in (0.2, 0.5, 0.8):
                lx = (pt - 0.5) * length
                create_box(f"{br['id']}_Pile_{side}_{pt:.1f}", (0.36, 0.36, 4.4), Vector((lx, sy * 0.9, arch_y(pt) - 2.1)), beam_mat, col, parent=grp)

    # Grand Vermilion Torii Gate at East Sakura Island entrance (x=124, z=0)
    ty = sample_terrain_height(124.0, 0.0)
    torii = make_empty("Landmark_ToriiGate", to_blender(124.0, ty, 0.0), col)
    for sz in (-2.4, 2.4):
        create_box(f"Torii_Col_{sz}", (0.44, 0.44, 5.2), Vector((0.0, -sz, 2.55)), rail_mat, col, parent=torii, bevel=0.06)
        create_box(f"Torii_Base_{sz}", (0.72, 0.72, 0.65), Vector((0.0, -sz, 0.3)), stone_mat, col, parent=torii, bevel=0.05)
    create_box("Torii_Kasagi", (0.62, 6.8, 0.42), Vector((0.0, 0.0, 5.1)), rail_mat, col, parent=torii, bevel=0.06)
    create_box("Torii_Nuki", (0.40, 5.4, 0.28), Vector((0.0, 0.0, 4.15)), rail_mat, col, parent=torii, bevel=0.04)
    create_box("Torii_Plaque", (0.24, 0.9, 0.72), Vector((0.0, 0.0, 4.6)), brass_mat, col, parent=torii, bevel=0.03)

    # West Harbor Wooden Pier (-106 to -84, z=36)
    pier = make_empty("Harbor_WestPier", to_blender(-95.0, 1.54, 36.0), col)
    create_box("Pier_Deck", (22.0, 6.2, 0.28), Vector((0.0, 0.0, 0.0)), deck_a, col, parent=pier, bevel=0.04)
    for lx in (-9.5, -5.0, 0.0, 5.0, 9.5):
        for ly in (-2.7, 2.7):
            create_box(f"Pier_Pile_{lx}_{ly}", (0.42, 0.42, 4.2), Vector((lx, ly, -1.9)), beam_mat, col, parent=pier)

    # Cozy Hanging Lantern Garlands framing the Alun-Alun, Balai Agung avenue & Market streets!
    build_lantern_garland("Garland_HallFront", -7.5, -17.5, 7.5, -17.5, col, post_h=5.2, lamps=5)
    build_lantern_garland("Garland_PlazaSouth", -7.5, 22.0, 7.5, 22.0, col, post_h=5.2, lamps=5)
    build_lantern_garland("Garland_EastRoad", 15.0, -4.8, 15.0, 4.8, col, post_h=4.9, lamps=4)
    build_lantern_garland("Garland_WestRoad", -15.0, -4.8, -15.0, 4.8, col, post_h=4.9, lamps=4)
    build_lantern_garland("Garland_RamenStreet", 27.0, -5.0, 37.0, -5.0, col, post_h=4.8, lamps=4)
    build_lantern_garland("Garland_SakuraEntry", 145.0, -5.0, 159.0, -5.0, col, post_h=5.0, lamps=5)

    # Scenic Cliff Waterfall & Turquoise Mountain Pond!
    build_cliff_waterfall_and_pond(col, boulder_mesh)


# =========================================================================
# 4. KAYKIT MEDIEVAL VILLAGE + GHIBLI LUSH TREES, BUSHES & MOSSY ROCKS
# =========================================================================
def build_village_and_lush_nature(lib, archetypes, village_col, nature_col):
    def med_b(color, fname):
        return os.path.join(MEDIEVAL, "buildings", color, fname)

    def med_n(fname):
        return os.path.join(MEDIEVAL, "decoration", "nature", fname)

    def med_p(fname):
        return os.path.join(MEDIEVAL, "decoration", "props", fname)

    stone_mat = make_pbr_material("Mat_VillageFoundation", 0x8F887A, roughness=0.92)

    def place_building(color, fname, name, tx, tz, ry=0.0, scale=5.6, plinth_w=5.2):
        gy = sample_terrain_height(tx, tz) - 0.14
        holder = lib.place(med_b(color, fname), name, tx, tz, village_col, ty=gy, ry=ry, scale=scale, center_xy=True)
        create_box(f"{name}_Plinth", (plinth_w, plinth_w, 3.2), to_blender(tx, gy - 1.52, tz), stone_mat, village_col, rot_z=ry, bevel=0.06)
        return holder

    buildings = [
        ("red", "building_windmill_red.gltf", "Windmill_NW", -24, -44, 0.3, 6.2, 5.4),
        ("yellow", "building_tavern_yellow.gltf", "Tavern_NE", 24, -46, -0.35, 5.6, 6.0),
        ("green", "building_home_A_green.gltf", "Cottage_NW2", -46, -44, 0.45, 5.8, 4.8),
        ("yellow", "building_windmill_yellow.gltf", "Windmill_NE2", 46, -54, -0.45, 6.4, 5.4),
        ("red", "building_home_B_red.gltf", "Cottage_SW", -24, 46, 0.35, 5.8, 4.8),
        ("green", "building_market_green.gltf", "Market_SE", 24, 46, -0.35, 5.6, 6.2),
        ("red", "building_tavern_red.gltf", "Tavern_East", 48, -20, -0.4, 5.5, 6.0),
        ("yellow", "building_home_A_yellow.gltf", "Cottage_EastFar", 64, -32, -0.6, 5.8, 4.8),
        ("green", "building_home_B_green.gltf", "Cottage_SE", 52, 26, -2.4, 5.6, 4.8),
        ("red", "building_home_A_red.gltf", "Cottage_SE2", 60, 48, -2.2, 5.6, 4.8),
        ("blue", "building_watermill_blue.gltf", "Watermill_West", -50, 28, 0.55, 5.8, 5.8),
        ("blue", "building_home_B_blue.gltf", "Cottage_West1", -52, -22, 0.35, 5.7, 4.8),
        ("yellow", "building_blacksmith_yellow.gltf", "Blacksmith_West", -68, -34, 0.65, 5.5, 5.6),
        ("blue", "building_home_A_blue.gltf", "Cottage_SW2", -56, 50, 2.3, 5.6, 4.8),
        ("red", "building_windmill_red.gltf", "Windmill_NorthIsle", 0, -162, 0.0, 6.6, 5.8),
        ("yellow", "building_home_A_yellow.gltf", "Cottage_NorthL", -16, -148, 0.4, 5.6, 4.8),
        ("green", "building_home_B_green.gltf", "Cottage_NorthR", 16, -148, -0.4, 5.6, 4.8),
        ("yellow", "building_market_yellow.gltf", "HarborMarket_SL", -16, 156, 0.4, 5.6, 6.0),
        ("red", "building_tavern_red.gltf", "HarborTavern_SR", 16, 156, -0.4, 5.5, 6.0),
        ("red", "building_home_B_red.gltf", "Cottage_Sakura", 164, 16, -0.8, 5.7, 4.8),
        ("blue", "building_home_A_blue.gltf", "Cottage_Obs", -144, 18, 0.6, 5.7, 4.8),
        ("blue", "building_castle_blue.gltf", "Observatory_Castle", -164, -12, 0.55, 6.4, 7.6),
        ("blue", "building_tower_A_blue.gltf", "Observatory_Tower", -156, -22, 0.2, 5.2, 4.6),
        ("red", "building_well_red.gltf", "Well_South", 14, 24, 0.2, 5.0, 3.0),
        ("green", "building_well_green.gltf", "Well_North", -16, -54, 0.5, 5.0, 3.0),
    ]
    for col_name, fn, bname, bx, bz, bry, bsc, pw in buildings:
        place_building(col_name, fn, bname, bx, bz, ry=bry, scale=bsc, plinth_w=pw)

    decor_props = [
        ("tent.gltf", "Tent_South1", 15, 36, -0.5, 4.6),
        ("tent.gltf", "Tent_South2", -17, 38, 0.4, 4.6),
        ("tent.gltf", "Tent_Harbor", -12, 138, 0.3, 4.8),
        ("wheelbarrow.gltf", "Barrow_Market", 39, -12, 0.7, 4.4),
        ("barrel.gltf", "Barrel_Pier", -82, 33, 0.0, 4.2),
        ("crate_A_big.gltf", "Crate_Pier", -84, 38.5, 0.3, 4.2),
        ("resource_lumber.gltf", "Lumber_West", -45, 22, 0.4, 4.4),
        ("flag_red.gltf", "Flag_PlazaNE", 11.5, -11.5, 0.4, 5.2),
        ("flag_green.gltf", "Flag_PlazaNW", -11.5, -11.5, -0.4, 5.2),
        ("flag_yellow.gltf", "Flag_HallE", 11.5, -22.0, 0.0, 5.4),
        ("flag_red.gltf", "Flag_HallW", -11.5, -22.0, 0.0, 5.4),
    ]
    for fn, pname, px, pz, pry, psc in decor_props:
        lib.place(med_p(fn), pname, px, pz, village_col, y_offset=-0.06, ry=pry, scale=psc, center_xy=True)

    # Low stone plaza retaining border curbs & cozy wooden picket fences framing the village roads
    fence_wood = os.path.join(MEDIEVAL, "buildings", "neutral", "fence_wood_straight.gltf")
    fence_stone = os.path.join(MEDIEVAL, "buildings", "neutral", "fence_stone_straight.gltf")
    fences = [
        (fence_stone, 12.5, -24, 0.0, 3.8), (fence_stone, -12.5, -24, 0.0, 3.8),
        (fence_stone, 12.5, -16, 0.0, 3.8), (fence_stone, -12.5, -16, 0.0, 3.8),
        (fence_wood, 22, 10, 0.2, 3.6), (fence_wood, -22, 10, -0.2, 3.6),
        (fence_wood, 34, 18, 0.5, 3.6), (fence_wood, -34, 18, -0.5, 3.6),
        (fence_wood, 136, -6, 0.0, 3.6), (fence_wood, 136, 6, 0.0, 3.6),
    ]
    for idx, (ff, fx, fz, fry, fsc) in enumerate(fences):
        lib.place(ff, f"Fence_{idx}", fx, fz, village_col, y_offset=-0.05, ry=fry, scale=fsc, center_xy=True)

    # --- LUSH GHIBLI / LANTERN-VALLEY MULTI-SPECIES TREES (ZERO TOY CONES!) ---
    # Format: (species, x, z, scale)
    tree_specs = [
        # Framing the Central Alun-Alun & Balai Agung (Oaks, Warm Golden Maples, & Pink Sakura!)
        ("sakura", 17.5, -14.0, 1.35),
        ("oak", -17.5, -14.0, 1.40),
        ("maple", 18.0, -34.0, 1.45),
        ("oak", -18.0, -34.0, 1.45),
        ("oak", 19.5, 16.0, 1.30),
        ("maple", -19.5, 16.0, 1.32),
        ("sakura", 28.0, -28.0, 1.45),
        ("cedar", -30.0, -28.0, 1.42),
        # NW Waterfall Cliff & Highland Forests (Tall Layered Cedars + Oaks + Maples)
        ("cedar", -42.0, -68.0, 1.65),
        ("cedar", -52.0, -60.0, 1.55),
        ("oak", -34.0, -68.0, 1.45),
        ("maple", -16.0, -62.0, 1.42),
        ("cedar", -64.0, -48.0, 1.55),
        ("oak", -62.0, -18.0, 1.45),
        ("cedar", -74.0, -14.0, 1.50),
        # NE Windmill Ridge & Sakura Slopes
        ("cedar", 44.0, -68.0, 1.62),
        ("maple", 56.0, -60.0, 1.48),
        ("oak", 34.0, -68.0, 1.45),
        ("sakura", 16.0, -62.0, 1.42),
        ("sakura", 54.0, -16.0, 1.48),
        ("sakura", 72.0, -16.0, 1.45),
        ("cedar", 66.0, -48.0, 1.55),
        # South & Mid Meadows
        ("oak", 42.0, 32.0, 1.40),
        ("maple", 66.0, 16.0, 1.42),
        ("oak", 74.0, 34.0, 1.45),
        ("oak", -48.0, 44.0, 1.40),
        ("cedar", -72.0, 22.0, 1.48),
        ("maple", 46.0, 56.0, 1.38),
        ("oak", -34.0, 66.0, 1.42),
        ("oak", 34.0, 66.0, 1.42),
        ("sakura", 14.0, 68.0, 1.32),
        ("maple", -14.0, 68.0, 1.35),
        # Coastal Palms along sunny sandy beaches!
        ("palm", 84.0, 18.0, 1.25),
        ("palm", 86.0, -14.0, 1.20),
        ("palm", -86.0, 16.0, 1.28),
        ("palm", -82.0, -24.0, 1.22),
        ("palm", 38.0, 82.0, 1.25),
        ("palm", -38.0, 82.0, 1.22),
        ("palm", 24.0, 134.0, 1.26),
        ("palm", -24.0, 134.0, 1.22),
        # East Sakura Island (Lush Pink Blossom Sanctuary!)
        ("sakura", 136.0, -18.0, 1.52),
        ("sakura", 168.0, -14.0, 1.56),
        ("sakura", 164.0, 22.0, 1.50),
        ("sakura", 138.0, 20.0, 1.42),
        ("sakura", 176.0, 4.0, 1.48),
        ("maple", 144.0, -26.0, 1.38),
        ("sakura", 160.0, -28.0, 1.45),
        ("palm", 132.0, 26.0, 1.18),
        # West Observatory Island (Alpine Cedars & Golden Maples)
        ("cedar", -138.0, -20.0, 1.55),
        ("oak", -168.0, 16.0, 1.45),
        ("maple", -142.0, 22.0, 1.40),
        ("cedar", -174.0, 4.0, 1.58),
        ("cedar", -154.0, -30.0, 1.52),
        # North Windmill Island
        ("cedar", -20.0, -152.0, 1.55),
        ("cedar", 20.0, -152.0, 1.55),
        ("maple", -18.0, -130.0, 1.38),
        ("oak", 18.0, -130.0, 1.38),
        # South Silk Road Harbor Island
        ("palm", -26.0, 146.0, 1.28),
        ("palm", 26.0, 146.0, 1.25),
        ("oak", -22.0, 162.0, 1.38),
        ("maple", 22.0, 162.0, 1.38),
    ]
    for idx, (sp, tx, tz, tsc) in enumerate(tree_specs):
        place_stylized_tree(archetypes, sp, f"Tree_{idx:02d}", tx, tz, nature_col, scale=tsc, ry=idx * 1.17)

    # Lush flowering bushes tucked around plaza edges, cottages, Balai Agung & pathways!
    bush_spots = [
        (11.5, -24.5, False, 1.35), (-11.5, -24.5, False, 1.35),
        (12.2, -31.0, True, 1.25), (-12.2, -31.0, False, 1.25),
        (11.0, 8.0, False, 1.15), (-11.0, 8.0, False, 1.15),
        (11.0, -8.0, True, 1.15), (-11.0, -8.0, False, 1.15),
        (22.0, -6.0, False, 1.20), (-22.0, -6.0, False, 1.20),
        (36.0, -13.0, True, 1.20), (-36.0, -13.0, False, 1.20),
        (132.0, -8.0, True, 1.30), (132.0, 8.0, True, 1.30),
        (142.0, -15.0, True, 1.25), (162.0, -15.0, True, 1.25),
        (-132.0, -8.0, False, 1.25), (-132.0, 8.0, False, 1.25),
        (8.0, -126.0, False, 1.20), (-8.0, -126.0, False, 1.20),
        (8.0, 126.0, False, 1.20), (-8.0, 126.0, False, 1.20),
    ]
    for idx, (bx, bz, is_sak, bsc) in enumerate(bush_spots):
        bobj = bpy.data.objects.new(f"Bush_{idx:02d}", archetypes["bush_sakura" if is_sak else "bush"])
        bobj.location = to_blender(bx, sample_terrain_height(bx, bz) - 0.12, bz)
        bobj.rotation_euler = Euler((0, 0, idx * 0.9), 'XYZ')
        bobj.scale = Vector((bsc, bsc, bsc))
        nature_col.objects.link(bobj)

    # Mossy stratified cliff & coastal boulders!
    boulder_spots = [
        (16, -14, 1.3), (-16, -14, 1.4), (72, 38, 2.2), (-76, 14, 2.3),
        (176, -6, 2.4), (-176, 6, 2.6), (22, -162, 2.1), (-22, 162, 2.2),
        (48, -62, 3.2), (-48, -62, 3.4), (96, 16, 2.8), (94, -18, 2.6),
        (-96, -18, 2.7), (26, 94, 2.5), (-54, -66, 3.8), (54, -66, 3.6),
        (78, -32, 3.2), (-78, -32, 3.2), (-172, -16, 3.8), (172, 18, 3.0),
    ]
    for idx, (rx, rz, rsc) in enumerate(boulder_spots):
        robj = bpy.data.objects.new(f"Boulder_{idx:02d}", archetypes["boulder"])
        robj.location = to_blender(rx, sample_terrain_height(rx, rz) - 0.25, rz)
        robj.rotation_euler = Euler((0, 0, idx * 1.05), 'XYZ')
        robj.scale = Vector((rsc, rsc * 0.88, rsc * 0.82))
        nature_col.objects.link(robj)

    # Waterlilies floating in sheltered coves
    for idx, (fn, lx, lz, lsc) in enumerate([
        ("waterlily_A.gltf", 104, 12, 3.8), ("waterlily_B.gltf", 108, -11, 3.6),
        ("waterlily_A.gltf", -104, -12, 3.8), ("waterlily_B.gltf", 14, -104, 3.6),
        ("waterlily_A.gltf", -14, 104, 3.8),
    ]):
        lib.place(med_n(fn), f"WaterLily_{idx}", lx, lz, nature_col, ty=-0.04, ry=idx * 1.4, scale=lsc, center_xy=True)


# =========================================================================
# 5. BLENDER VIEWPORT WATER PREVIEW, GOLDEN LIGHTING & CAMERA
# =========================================================================
def build_blender_preview_extras(water_col, light_col):
    mesh = bpy.data.meshes.new("Blender_Water_Preview_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=40, y_segments=40, size=480.0)
    bm.to_mesh(mesh)
    bm.free()
    water_obj = bpy.data.objects.new("Blender_Ocean_Preview", mesh)
    water_obj.location = Vector((0.0, 0.0, -0.06))
    wmat = make_pbr_material("Mat_Blender_Ocean_Preview", 0x1D85B8, roughness=0.14)
    wmat.node_tree.nodes.get("Principled BSDF").inputs["Alpha"].default_value = 0.84
    water_obj.data.materials.append(wmat)
    water_col.objects.link(water_obj)

    sun_data = bpy.data.lights.new(name="Sun_Golden", type='SUN')
    sun_data.energy = 3.8
    sun_data.color = (1.0, 0.95, 0.86)
    sun_obj = bpy.data.objects.new("Sun_Golden", sun_data)
    sun_obj.location = Vector((60.0, -60.0, 90.0))
    sun_obj.rotation_euler = Euler((math.radians(48), math.radians(15), math.radians(38)), 'XYZ')
    light_col.objects.link(sun_obj)

    world = bpy.data.worlds.new("World_FestivalSky")
    bpy.context.scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        sr, sg, sb = hex_to_lin(0xB8DDF2)
        bg.inputs["Color"].default_value = (sr, sg, sb, 1.0)
        bg.inputs["Strength"].default_value = 1.15

    cam_data = bpy.data.cameras.new("Cam_FestivalOverview")
    cam_data.lens = 36.0
    cam_data.clip_end = 1200.0
    cam_obj = bpy.data.objects.new("Cam_FestivalOverview", cam_data)
    cam_obj.location = to_blender(44.0, 32.0, 56.0)
    direction = to_blender(0.0, 4.0, -24.0) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    light_col.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj


def export_world_glb(export_cols):
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    export_set = set()
    for col in export_cols:
        for obj in col.all_objects:
            obj.select_set(True)
            export_set.add(obj)
    print(f"[EXPORT] Exporting {len(export_set)} objects to {OUT_GLB}...")
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_lights=False,
        export_cameras=False,
    )
    print(f"[EXPORT] Done -> {OUT_GLB} ({os.path.getsize(OUT_GLB) / (1024 * 1024):.2f} MB)")


def main():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)

    col_terrain = make_collection("01_Terrain_Archipelago")
    col_balai_int = make_collection("02_BalaiAgung_Interior")
    col_balai_cut = make_collection("02_BalaiAgung_RoofCutout")
    col_sakura_int = make_collection("03_RumahTehSakura_Interior")
    col_sakura_cut = make_collection("03_RumahTehSakura_RoofCutout")
    col_village = make_collection("04_Village_Buildings")
    col_bridges = make_collection("05_Bridges_Piers")
    col_nature = make_collection("06_Nature_Forest_Rocks")
    col_water = make_collection("07_Water_Preview")
    col_lights = make_collection("08_Lighting_Camera")
    col_templates = make_collection("_KayKit_Templates")

    for lc in bpy.context.view_layer.layer_collection.children:
        if lc.collection == col_templates:
            lc.exclude = True

    lib = KayKitLibrary(col_templates)
    print("[BUILD] 1/5 Sculpting dramatic Lantern-Valley highlands & archipelago terrain...")
    build_terrain_mesh(col_terrain)

    print("[BUILD] 2/5 Crafting Ghibli/Lantern-Valley multi-branch trees, bushes & mossy boulders...")
    archetypes = build_stylized_tree_archetypes()

    print("[BUILD] 3/5 Building KayKit walk-in Balai Agung & Rumah Teh Sakura (open timber portals)...")
    build_kaykit_grand_hall(lib, GRAND_HALLS[0], col_balai_int, col_balai_cut)
    build_kaykit_grand_hall(lib, GRAND_HALLS[1], col_sakura_int, col_sakura_cut)

    print("[BUILD] 4/5 Adding arched bridges, Torii gate, hanging lantern garlands & cliff waterfall...")
    build_bridges_and_landmarks(col_bridges, archetypes["boulder"])

    print("[BUILD] 5/5 Populating KayKit village, multi-species lush forests, palms & mossy cliffs...")
    build_village_and_lush_nature(lib, archetypes, col_village, col_nature)
    build_blender_preview_extras(col_water, col_lights)

    bpy.ops.file.pack_all()
    os.makedirs(os.path.dirname(OUT_BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND)
    print(f"[SAVE] Saved -> {OUT_BLEND}")

    export_world_glb([
        col_terrain, col_balai_int, col_balai_cut, col_sakura_int,
        col_sakura_cut, col_village, col_bridges, col_nature,
    ])


if __name__ == "__main__":
    main()
