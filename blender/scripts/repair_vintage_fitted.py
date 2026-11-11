import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
for suffix in ['', '-head', '-wide', '-multi']:
 for accent in ['pave','micro-pave','shared-prong','channel','bar','bezel-accents','flush-accents','scalloped-u-cut']:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  path=ROOT/'public/models/components/fitted'/('vintage-'+accent+suffix+'.glb')
  bpy.ops.import_scene.gltf(filepath=str(path))
  for o in list(bpy.context.scene.objects):
   if o.name.startswith('Gallery bead') or (o.name.startswith('Milgrain') and sum((o.matrix_world@v.co).z for v in o.data.vertices)/len(o.data.vertices)>-.8):bpy.data.objects.remove(o,do_unlink=True)
  bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=next(o for o in bpy.context.scene.objects if o.type=='MESH')
  bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True)
print('VINTAGE_FITTED_REPAIRED')
