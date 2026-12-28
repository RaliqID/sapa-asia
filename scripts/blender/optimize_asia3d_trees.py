r"""Optimize CC BY 4.0 Asia 3D tree GLBs and generate a Sakura variant in Blender 5.2.

Usage:
  & "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --python scripts\blender\optimize_asia3d_trees.py
"""
import os
import bpy

ROOT = r"C:\projects\sapa-asia"
SRC_DIR = os.path.join(ROOT, "assets", "blender", "asia3d")
PROPS_OUT = os.path.join(ROOT, "landing", "media", "minigame", "props")


def resize_images(max_dim):
    for img in bpy.data.images:
        w, h = img.size[0], img.size[1]
        if w > max_dim or h > max_dim:
            scale = max_dim / max(w, h)
            nw = max(64, int(round(w * scale)))
            nh = max(64, int(round(h * scale)))
            try:
                img.scale(nw, nh)
                img.pack()
            except Exception as exc:
                print(f"[WARN] Could not resize {img.name}: {exc}")


def split_and_decimate(stem_ratio, leaf_ratio):
    mesh_objs = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.polygons]
    if not mesh_objs:
        return
    # Duplicate? No, separate directly by material so leaf cards never get shredded
    bpy.ops.object.select_all(action='DESELECT')
    for o in mesh_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mesh_objs[0]
    try:
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.separate(type='MATERIAL')
        bpy.ops.object.mode_set(mode='OBJECT')
    except Exception:
        pass

    parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.polygons]
    for obj in parts:
        mat_name = obj.material_slots[0].material.name.lower() if obj.material_slots and obj.material_slots[0].material else ""
        is_leaf = "leaf" in mat_name or "sakura" in mat_name
        ratio = leaf_ratio if is_leaf else stem_ratio
        if ratio < 0.999 and len(obj.data.polygons) >= 300:
            bpy.ops.object.select_all(action='DESELECT')
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            mod = obj.modifiers.new(name="TreeDec", type='DECIMATE')
            mod.ratio = ratio
            mod.use_collapse_triangulate = False
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                obj.modifiers.remove(mod)

    # Re-join into one clean object per tree GLB
    bpy.ops.object.select_all(action='DESELECT')
    parts = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.polygons]
    if len(parts) > 1:
        for o in parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()


def tint_image_to_sakura(img):
    w, h = img.size[0], img.size[1]
    if w == 0 or h == 0:
        return
    px = list(img.pixels[:])
    # Convert natural foliage luminance into cherry-blossom sakura pinks while keeping alpha exact
    for i in range(0, len(px), 4):
        r, g, b, a = px[i], px[i + 1], px[i + 2], px[i + 3]
        if a <= 0.02:
            continue
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        lift = min(1.0, lum * 1.45 + 0.18)
        px[i] = min(1.0, lift * 0.99)
        px[i + 1] = min(1.0, lift * 0.64 + 0.04)
        px[i + 2] = min(1.0, lift * 0.74 + 0.06)
    img.pixels.foreach_set(px)
    img.pack()


def harmonize_materials(sakura=False):
    for mat in bpy.data.materials:
        mat.use_backface_culling = False
        name_l = mat.name.lower()
        is_leaf = "leaf" in name_l or "sakura" in name_l
        if not mat.node_tree:
            continue
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            r_in = bsdf.inputs.get("Roughness")
            if r_in and not r_in.is_linked:
                r_in.default_value = max(0.68 if is_leaf else 0.78, r_in.default_value)
            spec_in = bsdf.inputs.get("Specular IOR Level")
            if spec_in and not spec_in.is_linked:
                spec_in.default_value = min(0.32 if is_leaf else 0.35, spec_in.default_value)
        if is_leaf:
            if hasattr(mat, 'blend_method'):
                mat.blend_method = 'CLIP'
            if hasattr(mat, 'alpha_threshold'):
                mat.alpha_threshold = 0.42
            if sakura:
                mat.name = "leaf_sakura"
                for node in mat.node_tree.nodes:
                    if node.type == 'TEX_IMAGE' and node.image:
                        tint_image_to_sakura(node.image)


def build_tree(src_name, out_name, stem_ratio, leaf_ratio, tex_max, sakura=False):
    src_path = os.path.join(SRC_DIR, src_name)
    if not os.path.exists(src_path):
        print(f"[SKIP] Missing {src_path}")
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src_path)
    bpy.context.view_layer.update()

    # Log initial per-material poly counts
    before = sum(max(0, len(p.vertices) - 2) for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    split_and_decimate(stem_ratio, leaf_ratio)
    harmonize_materials(sakura=sakura)
    resize_images(tex_max)

    os.makedirs(PROPS_OUT, exist_ok=True)
    out_path = os.path.join(PROPS_OUT, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=78,
        export_lights=False,
        export_cameras=False,
    )
    after = sum(max(0, len(p.vertices) - 2) for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    kb = os.path.getsize(out_path) / 1024
    print(f"[TREE] {out_name}: {kb:.0f} KB | tris {before} -> {after}")


def main():
    specs = [
        ("mango_tree.glb", "asia-mango-tree.glb", 0.35, 1.0, 512, False),
        ("rain_tree.glb", "asia-rain-tree.glb", 0.35, 1.0, 512, False),
        ("rain_tree.glb", "asia-sakura-tree.glb", 0.35, 1.0, 512, True),
        ("coconut_palm.glb", "asia-coconut-palm.glb", 0.38, 1.0, 512, False),
        ("bamboo_clump.glb", "asia-bamboo-clump.glb", 0.22, 1.0, 512, False),
    ]
    for s in specs:
        build_tree(*s)
    print("[TREE] ALL COMPLETE.")


if __name__ == "__main__":
    main()
