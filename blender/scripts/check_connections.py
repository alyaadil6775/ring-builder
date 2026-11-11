"""Check mesh surface contact paths to the band; not a manufacturing certification."""
import bpy,re
from pathlib import Path
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[2]
def check(paths):
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for path in paths:bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models'/path))
 objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and not any(re.match(r'^Gem(?:\.\d+)?$',m.name) for m in o.data.materials if m)]
 trees=[BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[list(f.vertices) for f in o.data.polygons]) for o in objects]
 reached={i for i,o in enumerate(objects) if o.name.startswith('Band')}
 while True:
  added=set()
  for i in set(range(len(objects)))-reached:
   if any(trees[i].overlap(trees[j]) for j in reached):added.add(i)
  if not added:break
  reached.update(added)
 missing=[o.name for i,o in enumerate(objects) if i not in reached]
 print('CONTACT_CHECK',paths,'METAL',len(objects),'DISCONNECTED',missing,flush=True)
 return missing
failures=[]
for setting in ['4-prong','6-prong','bezel']:
 for stone in ['demo-round-1','demo-round-2','demo-oval','demo-emerald']:
  failures+=check(['components/bands-rounded.glb',stone+'-'+setting+'.glb'])
for layout in ['halo','double-halo','hidden-halo','three-stone','five-stone','graduated']:
 failures+=check(['components/bands-rounded.glb','components/layouts-'+layout+'.glb'])
for zone in ['', '-head', '-wide', '-multi']:
 for accent in ['pave','micro-pave','shared-prong','channel','bar','bezel-accents','flush-accents','scalloped-u-cut']:
  failures+=check(['components/fitted/rounded-'+accent+zone+'.glb','components/accents-'+accent+zone+'.glb'])
if failures:raise RuntimeError('Disconnected metal surfaces: '+str(failures))
print('ALL_METAL_CONTACT_PATHS_PASS',flush=True)
