import bpy,json,gzip
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[2]/'blender'/'layout-checks'
results=[]
for name in json.loads((root/'manifest.json').read_text()):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.data.orphans_purge(do_recursive=True)
    temporary=root/'inspection-temp.obj'
    temporary.write_bytes(gzip.decompress((root/(name+'.obj.gz')).read_bytes()))
    bpy.ops.wm.obj_import(filepath=str(temporary))
    temporary.unlink()
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    def tree(o):
        return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons],all_triangles=False)
    center=next(o for o in meshes if o.name.startswith('center-metal'))
    center_gem=next(o for o in meshes if o.name.startswith('center-gem'))
    head=tree(center);gem=tree(center_gem)
    satellites=[o for o in meshes if o.name.startswith('layout-gem')]
    hits=[]
    for o in satellites:
        other=tree(o)
        if head.overlap(other):hits.append('holder/'+o.name)
        if gem.overlap(other):hits.append('center/'+o.name)
    for i,a in enumerate(satellites):
        ta=tree(a)
        for b in satellites[i+1:]:
            if ta.overlap(tree(b)):hits.append(a.name+'/'+b.name)
    results.append({'case':name,'collisions':hits})
    print('INSPECTED',name,'COLLISIONS',len(hits),flush=True)
(root/'results.json').write_text(json.dumps(results,indent=2))
bad=[r for r in results if r['collisions']]
print('CHECKED',len(results),'COLLISION CASES',len(bad))
for row in bad:print(row)
