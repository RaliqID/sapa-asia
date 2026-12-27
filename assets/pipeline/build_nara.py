"""Original Nara greeting sculpture; execute inside Blender through MCP.

Author: Raliq Hidayat BM3. No external character meshes or textures.
"""
import bpy
import bmesh
import math
import json
import sys
from pathlib import Path
from mathutils import Vector

ROOT = Path(r'C:\Users\raso8\projects\Sapa Asia\assets')
SCENE = bpy.data.scenes.new('SapaAsia_Nara_Greeting_v001')
bpy.context.window.scene = SCENE
SCENE.unit_settings.system = next(i.identifier for i in SCENE.unit_settings.bl_rna.properties['system'].enum_items if i.identifier == 'METRIC')
SCENE.unit_settings.scale_length = 1.0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'source'/'nara-greeting-v001.blend'))
GEO = bpy.data.collections.new('COL_Nara_Geo')
SCENE.collection.children.link(GEO)
RIG = bpy.data.collections.new('COL_Nara_Studio')
SCENE.collection.children.link(RIG)


def material(name, color, roughness=.65, metal=0):
    mat = bpy.data.materials.new('MAT_Nara_'+name)
    mat.use_nodes = True
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value = (*color, 1)
    node.inputs['Roughness'].default_value = roughness
    node.inputs['Metallic'].default_value = metal
    mat.diffuse_color = (*color, 1)
    return mat


SKIN = material('Skin', (.72,.405,.265), .78)
HAIR = material('Midnight_Hair', (.018,.038,.064), .36)
CREAM = material('Canvas', (.79,.705,.50), .83)
TEAL = material('Petrol_Cloth', (.025,.16,.17), .8)
INK = material('Ink', (.009,.018,.027), .57)
AMBER = material('Saffron', (.94,.40,.055), .65)
LEATHER = material('Leather', (.16,.068,.035), .73)
WHITE = material('Eye_Light', (.97,.93,.81), .3)
IRIS = material('Jade_Iris', (.018,.33,.30), .33)
GOLD = material('Brass', (.68,.40,.13), .35, .7)


def mesh(name, verts, faces, mat, subdiv=0):
    data = bpy.data.meshes.new(name+'_mesh')
    data.from_pydata(verts, [], faces)
    data.update()
    obj = bpy.data.objects.new('SM_Nara_'+name, data)
    GEO.objects.link(obj)
    obj.data.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    for poly in data.polygons:
        poly.use_smooth = True
    if subdiv:
        mod = obj.modifiers.new('Surface_refinement', 'SUBSURF')
        mod.levels = subdiv
        mod.render_levels = subdiv
    return obj


def loft(name, rings, mat, segments=24, subdiv=1):
    """rings = (x,y,z,width,depth); welded closed caps, no pole duplicates."""
    verts = []
    for x,y,z,w,d in rings:
        verts.extend((x+w*math.cos(2*math.pi*j/segments), y+d*math.sin(2*math.pi*j/segments), z) for j in range(segments))
    faces = []
    for k in range(len(rings)-1):
        for j in range(segments):
            a=k*segments+j; b=k*segments+(j+1)%segments
            faces.append((a,b,b+segments,a+segments))
    faces += [tuple(reversed(range(segments))), tuple((len(rings)-1)*segments+j for j in range(segments))]
    return mesh(name,verts,faces,mat,subdiv)


def tube(name, points, radii, mat, flatten=1, segments=12, subdiv=1):
    verts=[]
    for i,point in enumerate(points):
        p=Vector(point)
        tangent=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(0,i-1)])
        tangent.normalize()
        side=tangent.cross(Vector((0,1,0)))
        if side.length < .01:
            side=tangent.cross(Vector((1,0,0)))
        side.normalize()
        other=tangent.cross(side).normalized()
        for j in range(segments):
            t=2*math.pi*j/segments
            verts.append(tuple(p+radii[i]*(side*math.cos(t)+other*math.sin(t)*flatten)))
    faces=[]
    for k in range(len(points)-1):
        for j in range(segments):
            a=k*segments+j; b=k*segments+(j+1)%segments
            faces.append((a,b,b+segments,a+segments))
    faces += [tuple(reversed(range(segments))),tuple((len(points)-1)*segments+j for j in range(segments))]
    return mesh(name,verts,faces,mat,subdiv)


def oval(name, center, scale, mat, segments=24, rings=12):
    cx,cy,cz=center; sx,sy,sz=scale
    verts=[(cx,cy,cz+sz)]
    for k in range(1,rings):
        t=math.pi*k/rings
        for j in range(segments):
            a=2*math.pi*j/segments
            verts.append((cx+sx*math.sin(t)*math.cos(a),cy+sy*math.sin(t)*math.sin(a),cz+sz*math.cos(t)))
    verts.append((cx,cy,cz-sz))
    faces=[]
    for j in range(segments):
        faces.append((0,1+j,1+(j+1)%segments))
    for k in range(rings-2):
        for j in range(segments):
            a=1+k*segments+j; b=1+k*segments+(j+1)%segments
            faces.append((a,a+segments,b+segments,b))
    start=1+(rings-2)*segments
    for j in range(segments):
        faces.append((len(verts)-1,start+(j+1)%segments,start+j))
    return mesh(name,verts,faces,mat)


# Silhouette: tapered explorer jacket, long sleeves, full trousers and boots.
loft('Jacket',[(0,0,2.0,.37,.24),(0,0,2.05,.48,.29),(0,0,2.25,.47,.29),(0,0,2.83,.45,.27),(0,0,3.18,.60,.26),(0,0,3.30,.49,.24),(0,0,3.34,.23,.19)],CREAM)
loft('Teal_Tunic',[(0,-.252,2.04,.26,.045),(0,-.285,2.08,.28,.045),(0,-.28,3.04,.25,.045),(0,-.235,3.23,.27,.045)],TEAL)
loft('Neck',[(0,0,3.23,.19,.17),(0,0,3.62,.18,.16)],SKIN)
for s in [-1,1]:
    loft('Trouser_'+str(s),[(s*.235,0,.38,.18,.19),(s*.24,0,.47,.19,.20),(s*.255,0,1.1,.19,.20),(s*.245,0,1.7,.23,.24),(s*.21,0,2.10,.27,.25)],TEAL)
    loft('Boot_'+str(s),[(s*.24,-.06,.08,.215,.29),(s*.24,-.08,.14,.24,.35),(s*.24,-.1,.30,.23,.34),(s*.24,0,.44,.19,.23),(s*.24,0,.66,.195,.21)],LEATHER)
    loft('Boot_Sole_'+str(s),[(s*.24,-.08,.035,.22,.30),(s*.24,-.08,.07,.245,.35),(s*.24,-.08,.13,.245,.35)],INK,subdiv=1)
    tube('Boot_Stitch_'+str(s),[(s*.24-.15,-.255,.52),(s*.24,-.275,.50),(s*.24+.15,-.255,.52)],[.012,.012,.012],AMBER,segments=8)

# One hand waves; the other supports a rolled field map.
tube('Sleeve_Wave',[(.46,0,3.19),(.68,0,3.08),(.88,-.03,2.97),(1.03,-.07,3.17),(1.17,-.10,3.50)],[.27,.27,.23,.19,.17],CREAM,segments=16)
tube('Cuff_Wave',[(1.12,-.10,3.40),(1.18,-.10,3.53)],[.18,.17],TEAL,segments=16)
tube('Sleeve_Map',[(-.46,0,3.18),(-.65,0,3.00),(-.70,-.06,2.65),(-.76,-.23,2.43)],[.27,.25,.20,.17],CREAM,segments=16)
tube('Cuff_Map',[(-.72,-.17,2.52),(-.78,-.26,2.40)],[.18,.17],TEAL,segments=16)
oval('Palm_Wave',(1.21,-.10,3.71),(.16,.075,.22),SKIN)
for j,(dx,dz,length) in enumerate([(-.11,.10,.21),(-.04,.17,.25),(.04,.17,.23),(.11,.11,.18)]):
    x=1.21+dx
    tube('Greeting_Finger_'+str(j),[(x,-.10,3.72+dz),(x+dx*.25,-.11,3.72+dz+length*.65),(x+dx*.35,-.13,3.72+dz+length)],[.044,.040,.024],SKIN,segments=10)
tube('Greeting_Thumb',[(1.10,-.10,3.68),(.99,-.11,3.77),(.98,-.12,3.85)],[.065,.048,.026],SKIN,segments=10)
oval('Palm_Map',(-.80,-.29,2.26),(.145,.105,.19),SKIN)
tube('Field_Map',[(-.96,-.43,2.02),(-.97,-.44,2.30),(-.98,-.45,2.67)],[.105,.105,.105],CREAM,segments=20)
tube('Map_Ribbon',[(-.97,-.44,2.28),(-.97,-.44,2.36)],[.112,.112],AMBER,segments=20,subdiv=0)

# Authored cheek/jaw profile; not a sphere head with emoji features.
loft('Face',[(0,-.025,3.50,.085,.11),(0,-.035,3.55,.19,.18),(0,-.025,3.65,.32,.28),(0,0,3.83,.46,.39),(0,.015,4.06,.51,.455),(0,.02,4.29,.51,.45),(0,.035,4.51,.48,.39),(0,.04,4.70,.36,.29),(0,.04,4.79,.15,.14)],SKIN,segments=40,subdiv=2)
for s in [-1,1]:
    oval('Ear_'+str(s),(s*.50,.015,4.0),(.105,.09,.15),SKIN)
    oval('Ear_Inner_'+str(s),(s*.54,-.055,4.0),(.047,.02,.077),LEATHER)


def eye(s):
    x=s*.235; z=4.115
    # Almond lens perimeter has a lifted outer corner and a curved lower lid.
    outline=[(-.19,0),(-.12,.105),(0,.135),(.12,.10),(.19,.035),(.11,-.075),(-.02,-.095),(-.14,-.055)]
    verts=[(x,-.494,z+.015)]
    verts.extend((x+s*dx,-.447,z+dz) for dx,dz in outline)
    verts.append((x,-.425,z+.01))
    faces=[]
    for j in range(8):
        faces += [(0,1+j,1+(j+1)%8),(9,1+(j+1)%8,1+j)]
    mesh('Eye_White_'+str(s),verts,faces,WHITE,2)
    oval('Iris_'+str(s),(x,-.510,z+.015),(.087,.024,.114),IRIS,32,16)
    oval('Pupil_'+str(s),(x,-.533,z+.022),(.043,.012,.079),INK)
    oval('Eye_Glint_'+str(s),(x-.029,-.546,z+.071),(.027,.007,.032),WHITE,16,8)
    oval('Eye_Glint_Small_'+str(s),(x+.025,-.544,z-.024),(.012,.006,.014),WHITE,12,8)
    lid=[(x+s*dx,-.482,z+dz) for dx,dz in outline[:5]]
    tube('Upper_Lash_'+str(s),lid,[.016,.029,.032,.028,.012],INK,segments=8)
    tube('Outer_Lash_'+str(s),[(x+s*.12,-.475,z+.10),(x+s*.225,-.46,z+.13),(x+s*.215,-.46,z+.105)],[.02,.012,.006],INK,segments=8)
    tube('Brow_'+str(s),[(x-s*.14,-.411,z+.265),(x,-.449,z+.29),(x+s*.14,-.395,z+.26)],[.017,.024,.013],HAIR,segments=8)


eye(-1); eye(1)
mesh('Nose',[(0,-.43,4.07),(-.048,-.43,3.945),(0,-.533,3.955),(.048,-.43,3.945),(0,-.425,3.915)],[(0,1,2),(0,2,3),(1,4,2),(2,4,3),(0,3,4,1)],SKIN,1)
tube('Smile',[(-.13,-.385,3.795),(-.075,-.411,3.766),(0,-.423,3.755),(.075,-.411,3.766),(.13,-.385,3.795)],[.010,.013,.014,.013,.010],LEATHER,segments=8)

# Smooth dark bob shell plus individually shaped, flattened tapered locks.
verts=[(0,.06,4.91)]; seg=48; nr=12
for k in range(1,nr+1):
    for j in range(seg):
        a=2*math.pi*j/seg
        front=max(0,-math.sin(a))
        t=(1.93-.70*front)*k/nr
        verts.append((.565*math.sin(t)*math.cos(a),.07+.505*math.sin(t)*math.sin(a),4.24+.70*math.cos(t)))
faces=[(0,1+j,1+(j+1)%seg) for j in range(seg)]
for k in range(nr-1):
    for j in range(seg):
        a=1+k*seg+j; b=1+k*seg+(j+1)%seg
        faces.append((a,a+seg,b+seg,b))
faces.append(tuple(reversed([1+(nr-1)*seg+j for j in range(seg)])))
mesh('Bob_Crown',verts,faces,HAIR,1)
locks=[([(-.38,-.26,4.70),(-.29,-.43,4.64),(-.10,-.49,4.49),(.02,-.48,4.37)],[.14,.14,.09,.008]),
       ([(-.13,-.38,4.78),(.04,-.47,4.68),(.20,-.49,4.54),(.28,-.46,4.43)],[.17,.15,.09,.008]),
       ([(.14,-.34,4.78),(.34,-.40,4.64),(.45,-.38,4.45),(.48,-.32,4.27)],[.15,.14,.09,.008]),
       ([(-.42,-.13,4.65),(-.53,-.23,4.38),(-.54,-.25,4.04),(-.47,-.21,3.78)],[.16,.16,.12,.008]),
       ([(.43,-.12,4.64),(.54,-.20,4.36),(.55,-.19,4.05),(.47,-.13,3.79)],[.16,.16,.12,.008])]
for i,(points,radii) in enumerate(locks):
    tube('Sculpted_Hair_Lock_'+str(i),points,radii,HAIR,flatten=.45,segments=12)
tube('Saffron_Hair_Clip',[(.40,-.435,4.55),(.48,-.377,4.42)],[.035,.035],AMBER,flatten=.40,segments=12)

# Scarf and practical field accessories form the original explorer identity.
loft('Scarf_Collar',[(0,0,3.27,.26,.24),(0,0,3.34,.285,.255),(0,0,3.43,.24,.215),(0,0,3.47,.22,.20)],AMBER,segments=32)
tube('Scarf_Tail',[(.12,-.24,3.34),(.23,-.33,3.15),(.17,-.35,2.91),(.27,-.34,2.82)],[.12,.13,.115,.035],AMBER,flatten=.26,segments=12)
tube('Satchel_Strap',[(-.40,-.18,3.23),(-.23,-.34,2.94),(.06,-.36,2.62),(.34,-.32,2.29),(.45,-.18,2.11)],[.055]*5,LEATHER,flatten=.32,segments=8)
loft('Satchel',[(.48,-.02,1.63,.19,.13),(.48,-.02,1.70,.26,.17),(.48,-.02,2.04,.27,.18),(.48,-.02,2.16,.22,.14)],LEATHER,segments=20)
loft('Satchel_Flap',[(.48,-.16,1.92,.22,.04),(.48,-.16,2.14,.235,.05)],CREAM,segments=20)
oval('Satchel_Buckle',(.48,-.221,1.99),(.047,.018,.065),GOLD)
for z in [2.26,2.55,2.83]:
    oval('Jacket_Button_'+str(z),(-.30,-.305,z),(.028,.018,.028),GOLD,12,8)
oval('Compass_Case',(-.33,-.30,3.04),(.11,.037,.11),GOLD,32,12)
oval('Compass_Face',(-.33,-.339,3.04),(.083,.012,.083),TEAL,24,12)
mesh('Compass_Needle',[(-.33,-.357,3.105),(-.358,-.357,3.023),(-.33,-.357,3.04),(-.302,-.357,3.023),(-.33,-.367,3.04)],[(0,1,2),(0,2,3),(0,4,1),(0,3,4),(1,4,2),(2,4,3)],AMBER)


def aim(obj, target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()


cam_data=bpy.data.cameras.new('Nara_Portrait_Lens')
cam=bpy.data.objects.new('CAM_Nara_Greeting',cam_data)
RIG.objects.link(cam)
cam.location=(2.0,-12,6.0)
aim(cam,(.15,0,2.52))
cam_data.type=next(i.identifier for i in cam_data.bl_rna.properties['type'].enum_items if i.identifier=='ORTHO')
cam_data.ortho_scale=5.65
SCENE.camera=cam
for name,loc,power,size,color in [('Key',(-4,-6,8),700,5,(1,.89,.72)),('Fill',(4,-4,5),400,4,(.69,.84,1)),('Rim',(2,3,7),900,3,(1,.69,.32))]:
    data=bpy.data.lights.new('Nara_'+name,type='AREA')
    data.energy=power; data.shape='DISK'; data.size=size; data.color=color
    ob=bpy.data.objects.new('LGT_Nara_'+name,data); RIG.objects.link(ob); ob.location=loc; aim(ob,(0,0,2.8))
SCENE.world=bpy.data.worlds.new('World_Nara_Studio')
SCENE.world.use_nodes=True
next(n for n in SCENE.world.node_tree.nodes if n.type=='BACKGROUND').inputs['Color'].default_value=(.14,.19,.24,1)
next(n for n in SCENE.world.node_tree.nodes if n.type=='BACKGROUND').inputs['Strength'].default_value=.4
SCENE.render.engine='CYCLES'
SCENE.cycles.samples=32
SCENE.cycles.use_denoising=True
SCENE.render.resolution_x=1000; SCENE.render.resolution_y=1200; SCENE.render.resolution_percentage=100
SCENE.render.film_transparent=True
SCENE.render.image_settings.file_format='PNG'; SCENE.render.image_settings.color_mode='RGBA'
SCENE.render.filepath=str(ROOT/'renders'/'nara-greeting-v001.png')
SCENE['authorship']='Original procedural sculpture for Sapa Asia; Author: Raliq Hidayat BM3'
SCENE['pose']='Greeting only; static, no rig/animation claims'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'source'/'nara-greeting-v001.blend'))
sys.stdout.write(json.dumps({'asset':'Nara','objects':len(GEO.objects),'source':str(ROOT/'source'/'nara-greeting-v001.blend'),'materials':10,'render_ready':True}) + '\n')
