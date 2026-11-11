import bpy,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'blender/renders/band-seams'
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=16
scene.render.resolution_x=360;scene.render.resolution_y=240;scene.render.resolution_percentage=100
scene.world.color=(.35,.35,.35)
metal=bpy.data.materials.new('Inspection gold');metal.use_nodes=True
bs=metal.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.65,.42,.14,1)
bs.inputs['Metallic'].default_value=1;bs.inputs['Roughness'].default_value=.2
for loc,power,size in [((0,-8,16),1000,5),((-6,0,12),800,4),((6,4,14),1000,5)]:
 bpy.ops.object.light_add(type='AREA',location=loc)
 light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size
 light.rotation_euler=(Vector((0,0,9))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(1.3,-9,13.8))
camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=6.5
camera.rotation_euler=(Vector((0,0,9.15))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.image_settings.file_format='PNG'
for path in sorted(OUT.glob('*.obj')):
 for obj in list(scene.objects):
  if obj.type=='MESH':bpy.data.objects.remove(obj,do_unlink=True)
 bpy.ops.wm.obj_import(filepath=str(path))
 for obj in scene.objects:
  if obj.type=='MESH':
   obj.data.materials.clear();obj.data.materials.append(metal)
   # Preserve OBJ normals exported from the actual viewer geometry.
 scene.render.filepath=str(path.with_suffix('.png'));bpy.ops.render.render(write_still=True)
 print('SEAM_RENDER',path.stem,flush=True)
