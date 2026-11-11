"""Generate matching recessed bands for the supported accent/profile combinations."""
import bpy,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text()
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
from accent_geometry import cut_seats
out=ROOT/'public/models/components/fitted';out.mkdir(parents=True,exist_ok=True)
profiles=['Rounded','Flat','Soft square','Wide','Reverse tapered','Vintage','Knife edge']
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for profile in profiles:
    for accent in ACCENTS:
        if only and accent not in only:continue
        bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
        for data in list(bpy.data.meshes):
            if data.users==0:bpy.data.meshes.remove(data)
        band(profile)
        for o in list(bpy.context.scene.objects):
            if o.name.startswith('Gallery bead') or (o.name.startswith('Milgrain') and sum((o.matrix_world@v.co).z for v in o.data.vertices)/len(o.data.vertices)>-.8):bpy.data.objects.remove(o,do_unlink=True)
        cut_seats(accent)
        bpy.ops.object.select_all(action='SELECT')
        bpy.context.view_layer.objects.active=next(o for o in bpy.context.scene.objects if o.type=='MESH')
        slug=profile.lower().replace(' ','-')+'-'+accent.lower().replace(' ','-')
        bpy.ops.export_scene.gltf(filepath=str(out/(slug+'.glb')),export_format='GLB',use_selection=True)
        print('FITTED_BAND',slug,flush=True)
print('FITTED_BANDS_COMPLETE',len(profiles)*len(ACCENTS),flush=True)
