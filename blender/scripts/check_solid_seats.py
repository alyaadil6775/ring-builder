"""Ray-check that blind stone seats retain opaque metal beneath their centers."""
import bpy,math,sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'blender/scripts'))
from accent_geometry import accent_spec
checks=0
profiles=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['rounded','knife-edge','wide']
for zone,clearance in {'standard':.40,'head':.70,'wide':.90,'multi':1.10}.items():
    suffix='' if zone=='standard' else '-'+zone
    for profile in profiles:
        for kind in ['Pave','Micro-pave','Channel','Flush accents','Scalloped U-cut']:
            bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
            slug=profile+'-'+kind.lower().replace(' ','-')+suffix
            bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/models/components/fitted'/(slug+'.glb')))
            vertices=[];faces=[]
            for obj in bpy.context.scene.objects:
                if obj.type!='MESH' or not obj.name.startswith('Band'):continue
                offset=len(vertices);vertices.extend([obj.matrix_world@v.co for v in obj.data.vertices]);faces.extend([tuple(offset+i for i in p.vertices) for p in obj.data.polygons])
            tree=BVHTree.FromPolygons(vertices,faces)
            _,radius,_,angles=accent_spec(kind,clearance=clearance)
            for a in angles:
                normal=Vector((math.sin(a),0,math.cos(a)));origin=normal*8
                first,_,_,distance=tree.ray_cast(origin,normal,3)
                assert first is not None,(slug,a,'missing metal beneath stone')
                second,_,_,thickness=tree.ray_cast(first+normal*.001,normal,3)
                assert second is not None and thickness>.015,(slug,a,'seat breaks through metal floor',thickness)
                checks+=1
print('SOLID_SEAT_CHECKS_PASSED',checks,'rays across',len(profiles)*5*4,'matched bands')
