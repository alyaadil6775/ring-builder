import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text()
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
for suffix,clearance in [('',.40),('-head',.70),('-wide',.90),('-multi',1.10)]:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 accents('Channel',clearance=clearance)
 bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=next(o for o in bpy.context.scene.objects if o.type=='MESH')
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/components'/('accents-channel'+suffix+'.glb')),export_format='GLB',use_selection=True)
print('CHANNEL_ROOTS_REPAIRED')
