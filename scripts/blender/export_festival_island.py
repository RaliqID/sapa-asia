"""Re-export assets/blender/festival-island.blend to landing/media/minigame/world/festival-island.glb.

Run after editing & saving festival-island.blend in Blender 5.2:
  "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b assets\blender\festival-island.blend --python scripts\blender\export_festival_island.py
"""
import bpy
import os

ROOT = r"C:\projects\sapa-asia"
OUT_GLB = os.path.join(ROOT, "landing", "media", "minigame", "world", "festival-island.glb")

EXPORT_COLLECTIONS = {
    "01_Terrain_Archipelago",
    "02_BalaiAgung_Interior",
    "02_BalaiAgung_RoofCutout",
    "03_RumahTehSakura_Interior",
    "03_RumahTehSakura_RoofCutout",
    "04_Village_Buildings",
    "05_Bridges_Piers",
    "06_Nature_Forest_Rocks",
}


def main():
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    count = 0
    for col in bpy.data.collections:
        if col.name in EXPORT_COLLECTIONS:
            for obj in col.all_objects:
                obj.select_set(True)
                count += 1
    print(f"[EXPORT] Exporting {count} objects -> {OUT_GLB}")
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
    print(f"[EXPORT] Done ({os.path.getsize(OUT_GLB) / (1024 * 1024):.2f} MB)")


if __name__ == "__main__":
    main()
