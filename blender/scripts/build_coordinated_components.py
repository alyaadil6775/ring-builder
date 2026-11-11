"""Rebuild coordinated components with reserved head zones and attached galleries."""
import bpy,sys,math,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text()
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
from accent_geometry import cut_seats
OUT=ROOT/'public/models/components'
profiles=['Rounded','Flat','Soft square','Wide','Reverse tapered','Vintage','Knife edge']
zones={'standard':.40,'head':.70,'wide':.90,'multi':1.10}
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for data in list(bpy.data.meshes):
        if data.users==0:bpy.data.meshes.remove(data)
def save(path,objects=None):
    objects=objects or [o for o in bpy.context.scene.objects if o.type=='MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/(path+'.glb')),export_format='GLB',use_selection=True)
for zone,clearance in ([] if '--layouts-only' in sys.argv else zones.items()):
    suffix='' if zone=='standard' else '-'+zone
    for accent in ACCENTS:
        clear();accents(accent,clearance=clearance)
        save('accents-'+accent.lower().replace(' ','-')+suffix)
        for profile in profiles:
            clear();band(profile)
            for o in list(bpy.context.scene.objects):
                if o.name.startswith('Gallery bead') or (o.name.startswith('Milgrain') and sum((o.matrix_world@v.co).z for v in o.data.vertices)/len(o.data.vertices)>-.8):bpy.data.objects.remove(o,do_unlink=True)
            cut_seats(accent,clearance=clearance)
            save('fitted/'+profile.lower().replace(' ','-')+'-'+accent.lower().replace(' ','-')+suffix)
        print('ZONE_COMPLETE',zone,accent,flush=True)
for name in ['Three-stone','Five-stone','Graduated','Halo','Double halo','Hidden halo']:
    clear();build('layouts',name)
    center={'Gem','Head stem','Lower gallery','Prong','Prong.001','Prong.002','Prong.003'}
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.name.startswith(('Band','Center gallery bridge')) and o.name not in center]
    save('layouts-'+name.lower().replace(' ','-'),objects)
for name,zone in [('Halo','head'),('Five-stone','multi')]:
    clear()
    for path in ['components/fitted/rounded-pave-'+zone,'components/accents-pave-'+zone,'components/layouts-'+name.lower(),'demo-round-1-4-prong','demo-round-1-stone']:
        bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models'/(path+'.glb')))
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'blender/projects'/('connected-'+name.lower()+'.blend')))
    studio();scene=bpy.context.scene;scene.cycles.samples=32
    camera=scene.camera;camera.location=(0,-40,4);target=Vector((0,0,1));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=25
    scene.render.filepath=str(ROOT/'blender/renders'/('connected-'+name.lower()+'.png'));bpy.ops.render.render(write_still=True)
print('COORDINATED_COMPONENTS_COMPLETE',flush=True)
