import bpy,sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
ids=['accents-pave','accents-micro-pave','accents-shared-prong','accents-channel','accents-bar','accents-bezel-accents','accents-flush-accents','accents-scalloped-u-cut','layouts-three-stone','layouts-five-stone']
out=ROOT/'blender/renders/accent-details';out.mkdir(parents=True,exist_ok=True)
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for slug in ids:
    if only and slug not in only:continue
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'blender/projects/variations'/(slug+'.blend')))
    scene=bpy.context.scene;scene.cycles.samples=32;scene.cycles.use_denoising=True
    scene.camera.location=(20,-32,22);target=Vector((4.3,0,9))
    scene.camera.rotation_euler=(target-scene.camera.location).to_track_quat('-Z','Y').to_euler();scene.camera.data.ortho_scale=12
    scene.render.resolution_x=800;scene.render.resolution_y=650
    scene.render.filepath=str(out/(slug+'.png'));bpy.ops.render.render(write_still=True)
    print('DETAIL_COMPLETE',slug,flush=True)
