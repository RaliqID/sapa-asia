r"""Pre-render crisp transparent 256x256 portrait PNGs for all 6 Lemari Karakter avatars.

Usage:
  & "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --python scripts\blender\render_character_portraits.py
"""
import math
import os
import bpy
from mathutils import Vector

ROOT = r"C:\projects\sapa-asia"
CHARS_DIR = os.path.join(ROOT, "landing", "media", "minigame", "chars")
OUT_DIR = os.path.join(ROOT, "landing", "media", "minigame", "portraits")

CHARACTERS = [
    ("explorer", "char-player.glb"),
    ("nara", "char-nara.glb"),
    ("merchant", "char-witness-0.glb"),
    ("captain", "char-witness-1.glb"),
    ("guardian", "char-witness-2.glb"),
    ("curator", "char-witness-3.glb"),
]


def setup_studio(scene, target_z, full_h):
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 28
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 256
    scene.render.resolution_y = 256
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = 0.2

    world = bpy.data.worlds.new("PortraitWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.76, 0.84, 0.88, 1.0)
        bg.inputs["Strength"].default_value = 0.78

    def add_area(name, loc, energy, color, size, look_at):
        ldata = bpy.data.lights.new(name, type='AREA')
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        obj = bpy.data.objects.new(name, ldata)
        obj.location = Vector(loc)
        scene.collection.objects.link(obj)
        d = Vector(look_at) - obj.location
        obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

    aim = (0.0, 0.0, target_z)
    add_area("KeyLight", (1.65, -2.15, target_z + full_h * 0.8), 28.0, (1.0, 0.96, 0.88), 2.2, aim)
    add_area("FillLight", (-2.1, -1.6, target_z + full_h * 0.25), 12.0, (0.82, 0.91, 1.0), 2.6, aim)
    add_area("RimLight", (-1.4, 2.0, target_z + full_h * 0.65), 22.0, (1.0, 0.84, 0.58), 1.8, aim)

    cdata = bpy.data.cameras.new("PortraitCam")
    cdata.lens = 52.0
    cam = bpy.data.objects.new("PortraitCam", cdata)
    dist = max(1.15, full_h * 1.82)
    cam.location = Vector((dist * 0.22, -dist, target_z + full_h * 0.16))
    scene.collection.objects.link(cam)
    cam.rotation_euler = (Vector(aim) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam


def apply_idle_pose(scene):
    # Apply the 'idle' action if present so arms relax naturally instead of T-pose
    idle_act = next((a for a in bpy.data.actions if "idle" in a.name.lower()), None)
    if not idle_act:
        return
    for obj in bpy.data.objects:
        if obj.type == 'ARMATURE':
            if not obj.animation_data:
                obj.animation_data_create()
            obj.animation_data.action = idle_act
            scene.frame_set(4)
            bpy.context.view_layer.update()
            break


def render_portrait(char_id, glb_name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    glb_path = os.path.join(CHARS_DIR, glb_name)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    apply_idle_pose(scene)
    bpy.context.view_layer.update()

    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    xs, ys, zs = [], [], []
    for m in meshes:
        for corner in m.bound_box:
            w = m.matrix_world @ Vector(corner)
            xs.append(w.x); ys.append(w.y); zs.append(w.z)
    if not zs:
        raise RuntimeError(f"No mesh vertices in {glb_name}")

    min_z, max_z = min(zs), max(zs)
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    h = max(0.5, max_z - min_z)

    for o in bpy.data.objects:
        if o.parent is None and o.type in ('EMPTY', 'ARMATURE', 'MESH'):
            o.location.x -= cx
            o.location.y -= cy
            o.location.z -= min_z
    bpy.context.view_layer.update()

    focus_z = h * 0.52
    setup_studio(scene, focus_z, h)

    os.makedirs(OUT_DIR, exist_ok=True)
    out_path = os.path.join(OUT_DIR, f"{char_id}.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    kb = os.path.getsize(out_path) / 1024.0
    print(f"[PORTRAIT] {char_id} <- {glb_name} ({kb:.1f} KB)")


def main():
    for cid, fname in CHARACTERS:
        render_portrait(cid, fname)
    print("[PORTRAIT] ALL 6 PORTRAITS COMPLETE.")


if __name__ == "__main__":
    main()
