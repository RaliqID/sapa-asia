r"""Optimize and harmonize selected CC BY 4.0 Asia 3D Assets for Sapa Asia WebGL preload.

Usage:
  & "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --python scripts\blender\optimize_asia3d.py
"""
import os
import bpy

ROOT = r"C:\projects\sapa-asia"
SRC_DIR = os.path.join(ROOT, "assets", "blender", "asia3d")
WORLD_OUT = os.path.join(ROOT, "landing", "media", "minigame", "world")
PROPS_OUT = os.path.join(ROOT, "landing", "media", "minigame", "props")

# (src_name, out_dir, out_name, decimate_ratio, min_roughness, tex_max)
TARGETS = [
    ("split_gate.glb", WORLD_OUT, "asia-split-gate.glb", 1.0, 0.72, 512),
    ("joglo.glb", WORLD_OUT, "asia-joglo.glb", 1.0, 0.68, 512),
    ("monas.glb", WORLD_OUT, "asia-monas.glb", 0.55, 0.58, 512),
    ("volcano.glb", WORLD_OUT, "asia-volcano.glb", 0.16, 0.92, 512),
    ("gong.glb", PROPS_OUT, "asia-gong.glb", 0.22, 0.42, 512),
    ("gambang.glb", PROPS_OUT, "asia-gambang.glb", 1.0, 0.55, 512),
    ("saron.glb", PROPS_OUT, "asia-saron.glb", 1.0, 0.48, 512),
    ("bubble_tea_stand.glb", PROPS_OUT, "asia-bubble-tea.glb", 1.0, 0.60, 512),
    ("becak.glb", PROPS_OUT, "asia-becak.glb", 0.45, 0.58, 512),
]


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
            except Exception:
                pass


def optimize_one(src_name, out_dir, out_name, decimate_ratio, min_roughness, tex_max):
    src_path = os.path.join(SRC_DIR, src_name)
    if not os.path.exists(src_path):
        print(f"[SKIP] Missing {src_path}")
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src_path)
    bpy.context.view_layer.update()

    # Decimate high-poly meshes safely while preserving silhouettes and UVs
    if decimate_ratio < 0.999:
        for obj in bpy.data.objects:
            if obj.type != 'MESH' or not obj.data.polygons:
                continue
            if len(obj.data.polygons) < 400:
                continue
            bpy.ops.object.select_all(action='DESELECT')
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            mod = obj.modifiers.new(name="OptDec", type='DECIMATE')
            mod.ratio = decimate_ratio
            mod.use_collapse_triangulate = False
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                obj.modifiers.remove(mod)

    # Harmonize material roughness with Sapa Asia PBR lighting
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if not bsdf:
            continue
        metal_in = bsdf.inputs.get("Metallic")
        is_metal = metal_in and not metal_in.is_linked and metal_in.default_value > 0.45
        r_in = bsdf.inputs.get("Roughness")
        if r_in and not r_in.is_linked and not is_metal:
            r_in.default_value = max(min_roughness, r_in.default_value)

    resize_images(tex_max)

    os.makedirs(out_dir, exist_ok=True)
    out_path = os.path.join(out_dir, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_lights=False,
        export_cameras=False,
    )
    tris = sum(max(0, len(p.vertices) - 2) for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[ASIA3D] {out_name}: {mb:.2f} MB | tris={tris}")


def main():
    for row in TARGETS:
        optimize_one(*row)
    print("[ASIA3D] ALL COMPLETE.")


if __name__ == "__main__":
    main()
