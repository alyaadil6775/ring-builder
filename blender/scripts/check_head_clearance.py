import bpy
from pathlib import Path
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[2]
def load(path):
 before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models'/(path+'.glb')))
 return [o for o in set(bpy.context.scene.objects)-before if o.type=='MESH']
def tree(o):return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[list(f.vertices) for f in o.data.polygons])
checks=0
for layout,zone in [('halo','head'),('hidden-halo','head'),('double-halo','wide'),('three-stone','wide'),('five-stone','multi'),('graduated','multi'),('', ''),('', 'head')]:
 for accent in ['pave','micro-pave','shared-prong','channel','bar','bezel-accents','flush-accents','scalloped-u-cut']:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  heads=load(('demo-round-2' if not layout and zone else 'demo-round-1')+'-4-prong')
  if layout:heads+=load('components/layouts-'+layout)
  overlays=load('components/accents-'+accent+('-'+zone if zone else ''))
  ht=[tree(o) for o in heads]
  for o in overlays:
   t=tree(o)
   assert not any(t.overlap(h) for h in ht),(layout,accent,o.name,'head overlaps shoulder accent')
  checks+=1
print('HEAD_CLEARANCE_CHECKS_PASS',checks,flush=True)
