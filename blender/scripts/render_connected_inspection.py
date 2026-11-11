import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
source=(ROOT/'blender/scripts/build_variations.py').read_text()
exec(compile(source.split('\nmanifest=[]')[0],str(ROOT/'blender/scripts/build_variations.py'),'exec'))
for name in ['halo','five-stone']:
 bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/projects'/('connected-'+name+'.blend')))
 studio();scene=bpy.context.scene;scene.cycles.samples=24
 camera=scene.camera;camera.location=(0,-40,4);target=Vector((0,0,2));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.ortho_scale=29
 scene.render.filepath=str(ROOT/'blender/renders'/('connected-'+name+'.png'));bpy.ops.render.render(write_still=True)
