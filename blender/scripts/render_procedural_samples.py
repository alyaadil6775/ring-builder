import bpy,json,re,sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text()
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
samples=json.loads((ROOT/'blender/procedural-samples/manifest.json').read_text())
out=ROOT/'blender/renders/procedural-samples';out.mkdir(exist_ok=True)
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for sample in samples:
 if only and sample['shape'] not in only:continue
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 bpy.ops.wm.obj_import(filepath=str(ROOT/'blender/procedural-samples'/(sample['id']+'.obj')),forward_axis='Y',up_axis='Z')
 holders=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for o in holders:o.data.materials.clear();o.data.materials.append(metal)
 bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models/components/bands-rounded.glb'))
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models'/(sample['id']+'-stone.glb')))
 for o in set(bpy.context.scene.objects)-before:o.location.z+=sample['girdle']-12.8
 bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/procedural-samples'/(sample['shape'].lower()+'.blend')))
 studio();scene=bpy.context.scene;scene.cycles.samples=24;scene.render.resolution_x=384;scene.render.resolution_y=384
 camera=scene.camera;camera.location=(0,-12,32);target=Vector((0,0,sample['girdle']-.1));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=max(12,sample['lengthMm']+3)
 scene.render.filepath=str(out/(sample['shape'].lower()+'.png'));bpy.ops.render.render(write_still=True)
 if sample['shape']=='Pear':
  camera.location=(18,-32,30);target=Vector((0,0,3));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=32;scene.render.resolution_x=640;scene.render.resolution_y=600
  scene.render.filepath=str(out/'pear-full-ring.png');bpy.ops.render.render(write_still=True)
 print('PROCEDURAL_RENDER',sample['shape'],flush=True)
print('PROCEDURAL_RENDERS_COMPLETE',flush=True)
