"""Split the visual library into band, accent, and layout GLBs (no center head)."""
import bpy,bmesh,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'public/models/components';OUT.mkdir(parents=True,exist_ok=True)
records=json.loads((ROOT/'public/models/variations/manifest.json').read_text())
layouts=['Solitaire','Three-stone','Five-stone','Halo','Double halo','Hidden halo','Graduated']
def is_band(name):return name.startswith(('Band','Milgrain','Gallery bead','Bypass head bridge'))
for record in records:
    category=record['category']
    if category not in ['bands','accents','layouts']:continue
    if category=='layouts' and record['name'] not in layouts:continue
    if record['name']=='Solitaire':continue
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models/variations'/record['model']))
    selected=[]
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH':continue
        name=obj.name
        bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(obj.data);bm.free()
        # Original center head is created first; numbered copies belong to satellites.
        center=name in ['Gem','Head stem','Lower gallery','Prong','Prong.001','Prong.002','Prong.003'] or name.startswith('Center gallery bridge')
        keep=is_band(name) if category=='bands' else not is_band(name) and not center
        # Open band endpoint stones are head components, not band geometry.
        obj.select_set(keep)
        if keep:selected.append(obj)
    if not selected:continue
    bpy.context.view_layer.objects.active=selected[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/record['model']),export_format='GLB',use_selection=True)
    print('COMPONENT',record['id'],len(selected),flush=True)
print('COMPONENT_EXTRACTION_COMPLETE')
