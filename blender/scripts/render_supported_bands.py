import bpy,gzip,math,os
from pathlib import Path
from mathutils import Vector,Matrix
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text(encoding='utf-8')
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
inspection=ROOT/'blender/supported-band-checks'
output=ROOT/'blender/renders/supported-bands';output.mkdir(parents=True,exist_ok=True)
projects=ROOT/'blender/projects/supported-bands';projects.mkdir(parents=True,exist_ok=True)
for name in ['Tapered','Split-shank','Twisted','Rope','Bypass','Open','Sculpted-organic']:
    if os.environ.get('CHECK_BAND') and name!=os.environ['CHECK_BAND'].replace(' ','-'):continue
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    temporary=inspection/'render-temp.obj';temporary.write_bytes(gzip.decompress((inspection/(name+'-Solitaire.obj.gz')).read_bytes()))
    bpy.ops.wm.obj_import(filepath=str(temporary));temporary.unlink()
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    # OBJ's Y-up coordinates are converted into Blender's Z-up axes by the importer.
    for o in objects:
        o.data.materials.clear();o.data.materials.append(gem if '-gem-' in o.name else metal)
        for p in o.data.polygons:p.use_smooth='-gem-' not in o.name
    studio();scene=bpy.context.scene;scene.cycles.samples=24;scene.render.resolution_x=600;scene.render.resolution_y=560
    scene.camera.data.ortho_scale=29
    scene.camera.location=(22,-35,22);scene.camera.rotation_euler=(Vector((0,0,2))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(output/(name+'.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(projects/(name+'.blend')),compress=True)
    if os.environ.get('SKIP_RENDER')!='1':bpy.ops.render.render(write_still=True)
    print('RENDERED',name,flush=True)
