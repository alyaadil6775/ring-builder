import bpy,json,gzip
from pathlib import Path
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1]/'supported-band-checks'
previous=json.loads((root/'results.json').read_text()) if (root/'results.json').exists() else []
results=[]
for case in json.loads((root/'manifest.json').read_text()):
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.data.orphans_purge(do_recursive=True)
    temp=root/'inspection-temp.obj';temp.write_bytes(gzip.decompress((root/(case['id']+'.obj.gz')).read_bytes()))
    bpy.ops.wm.obj_import(filepath=str(temp));temp.unlink()
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    def tree(o):return BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
    trees={o.name:tree(o) for o in objects}
    band=next(o for o in objects if o.name.startswith('band-metal'))
    holder=next(o for o in objects if o.name.startswith('setting-metal'))
    errors=[]
    if not trees[band.name].overlap(trees[holder.name]):errors.append('No center-holder/band contact')
    layouts=[o for o in objects if o.name.startswith('layout-metal')]
    for o in layouts:
        if not trees[band.name].overlap(trees[o.name]):errors.append('No layout/band contact')
    gems=[o for o in objects if '-gem-' in o.name]
    for i,a in enumerate(gems):
        if trees[band.name].overlap(trees[a.name]):errors.append('Band intersects '+a.name)
        if a.name.startswith('accents') and trees[holder.name].overlap(trees[a.name]):errors.append('Holder intersects '+a.name)
        for b in gems[i+1:]:
            if trees[a.name].overlap(trees[b.name]):errors.append('Gem overlap '+a.name+'/'+b.name)
    accent_metal=next((o for o in objects if o.name.startswith('accents-metal')),None)
    if accent_metal and not trees[band.name].overlap(trees[accent_metal.name]):errors.append('No accent seat/band contact')
    results.append({'case':case['id'],'errors':errors});print('CHECKED',case['id'],errors,flush=True)
combined={r['case']:r for r in previous}
combined.update({r['case']:r for r in results})
(root/'results.json').write_text(json.dumps(list(combined.values()),indent=2))
print('CHECKED',len(results),'FAILURES',sum(bool(r['errors']) for r in results),flush=True)
