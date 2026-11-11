"""Run with Blender --background --python this_file. All outputs stay in ring-builder."""
import bpy, bmesh, math, json
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'models'
PROJECTS = ROOT / 'blender' / 'projects'
RENDERS = ROOT / 'blender' / 'renders'
for p in (OUT, PROJECTS, RENDERS): p.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
metal=bpy.data.materials.new('Metal'); metal.diffuse_color=(.65,.42,.14,1);metal.use_nodes=True
bs=metal.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.65,.42,.14,1);bs.inputs['Metallic'].default_value=.85;bs.inputs['Roughness'].default_value=.22
gem=bpy.data.materials.new('Gem');gem.use_nodes=True
bs=gem.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.92,.97,1,1);bs.inputs['Roughness'].default_value=.025;bs.inputs['Transmission Weight'].default_value=1;bs.inputs['IOR'].default_value=2.42

def mesh(name,verts,faces,material,smooth=False):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],faces);data.update()
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(data);bm.free();data.update()
    obj=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(obj);obj.data.materials.append(material)
    for face in data.polygons:face.use_smooth=smooth
    return obj

def tube(name,points,radius=.25):
    verts=[];faces=[];n=12
    for i,p in enumerate(points):
        tangent=Vector(points[min(i+1,len(points)-1)])-Vector(points[max(i-1,0)])
        tangent.normalize();axis=Vector((0,1,0))
        if abs(tangent.dot(axis))>.95:axis=Vector((1,0,0))
        u=tangent.cross(axis).normalized();v=tangent.cross(u).normalized()
        for j in range(n):verts.append(Vector(p)+radius*(math.cos(j*2*math.pi/n)*u+math.sin(j*2*math.pi/n)*v))
    for i in range(len(points)-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;faces.append((a,b,b+n,a+n))
    if (Vector(points[0])-Vector(points[-1])).length>.00001:faces.extend([tuple(reversed(range(n))),tuple((len(points)-1)*n+j for j in range(n))])
    return mesh(name,verts,faces,metal,True)

def export(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:obj.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT / (name+'.glb')),export_format='GLB',use_selection=True)
    for obj in objects:obj.hide_render=True;obj.hide_set(True)

bands={}
for style in ['Plain','Tapered','Split shank']:
    verts=[];faces=[];N=192;M=20
    for i in range(N):
        a=2*math.pi*i/N
        half_width=1.1 if style=='Plain' else 1.1-.45*max(0,math.sin(a))**4
        for j in range(M):
            b=2*math.pi*j/M;r=9.15+.65*math.cos(b)
            verts.append((r*math.cos(a),half_width*math.sin(b),r*math.sin(a)))
    for i in range(N):
        for j in range(M):faces.append((i*M+j,((i+1)%N)*M+j,((i+1)%N)*M+(j+1)%M,i*M+(j+1)%M))
    if style=='Split shank':
        # Two continuous branches separate toward the head and merge at the base.
        objs=[]
        for sign in [-1,1]:
            points=[(9.15*math.cos(a),sign*(.3+1.1*max(0,math.sin(a))**4),9.15*math.sin(a)) for a in [2*math.pi*i/N for i in range(N+1)]]
            objs.append(tube('Band',points,.48))
    else:objs=[mesh('Band',verts,faces,metal,True)]
    bands[style]=objs;export(objs,'band-'+style.lower().replace(' ','-'))

stones=[('demo-round-1',6.5,6.5,4,'Round'),('demo-round-2',8.2,8.2,5,'Round'),('demo-oval',6.5,9,4.2,'Oval'),('demo-emerald',6,8,4,'Emerald')]
assemblies={}
for sid,width,length,depth,shape in stones:
    z=12.8;w=width/2;l=length/2
    if shape=='Emerald':outline=[(-.7,-1),(.7,-1),(1,-.7),(1,.7),(.7,1),(-.7,1),(-1,.7),(-1,-.7)]
    else:outline=[(math.cos(2*math.pi*i/32),math.sin(2*math.pi*i/32)) for i in range(32)]
    n=len(outline);verts=[];faces=[]
    for scale,height in [(.04,z-depth*.78),(.98,z-.08),(1,z),(.56,z+depth*.22)]:
        verts.extend([(x*w*scale,y*l*scale,height) for x,y in outline])
    for k in range(3):
        for i in range(n):
            a=k*n+i;b=k*n+(i+1)%n
            if shape=='Emerald':faces.append((a,b,b+n,a+n))
            else:faces.extend([(a,b,a+n),(b,b+n,a+n)])
    faces.extend([tuple(reversed(range(n))),tuple(3*n+i for i in range(n))])
    stone=mesh('Gem',verts,faces,gem);export([stone],sid+'-stone')
    for setting in ['4 prong','6 prong','Bezel']:
        objs=[]
        # Stem links the band to a supporting lower gallery beneath the pavilion.
        bottom=z-depth*.78
        objs.append(tube('Metal',[(0,0,9.2),(0,0,bottom+.35)],.65))
        for x,y in [(1,0),(-1,0),(0,1),(0,-1)]:
            objs.append(tube('Metal',[(0,0,bottom+.35),(x*w*.58,y*l*.58,bottom+.7)],.24))
        pts=[(x*w*.58,y*l*.58,bottom+.7) for x,y in outline];pts.append(pts[0]);objs.append(tube('Metal',pts,.2))
        if setting=='Bezel':
            pts=[(x*(w+.12),y*(l+.12),z) for x,y in outline];pts.append(pts[0]);objs.append(tube('Metal',pts,.25))
        count=4 if setting=='Bezel' else int(setting[0])
        for i in range(count):
            a=2*math.pi*(i+.5)/count;cx=math.cos(a);cy=math.sin(a)
            if shape=='Emerald':
                edge=max(abs(cx),abs(cy),(abs(cx)+abs(cy))/1.7);cx/=edge;cy/=edge
            points=[(cx*w*.58,cy*l*.58,bottom+.7),(cx*(w+.25),cy*(l+.25),z-.4),(cx*(w+.25),cy*(l+.25),z+.2),(cx*(w-.12),cy*(l-.12),z+.35)]
            # Sample a cubic curve to remove hard elbows from the claws.
            controls=[Vector(p) for p in points]
            curved=[]
            for step in range(25):
                t=step/24
                curved.append((1-t)**3*controls[0]+3*(1-t)**2*t*controls[1]+3*(1-t)*t*t*controls[2]+t**3*controls[3])
            objs.append(tube('Metal',curved,.23 if setting!='Bezel' else .17))
        export(objs,sid+'-'+setting.replace(' ','-').lower())
        assemblies[(sid,setting)]=[stone]+objs

# Save a clean editable assembly, and render two views for inspection.
for obj in bands['Plain']+assemblies[('demo-round-1','4 prong')]:obj.hide_render=False;obj.hide_set(False)
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=48
scene.render.resolution_x=1000;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.world.color=(.3,.3,.3)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-10))
floor=bpy.context.object;floor.name='Studio floor'
mat=bpy.data.materials.new('Backdrop');mat.diffuse_color=(.82,.79,.73,1);floor.data.materials.append(mat)
for loc,power,size in [((15,-15,30),18000,18),((-15,-5,10),12000,12),((5,20,20),22000,15)]:
    bpy.ops.object.light_add(type='AREA',location=loc);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size
    light.rotation_euler=(Vector((0,0,3))-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(25,-35,24));camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=31
for name,loc in [('round-solitaire',(25,-35,24)),('round-solitaire-side',(30,-18,10))]:
    camera.location=loc;camera.rotation_euler=(Vector((0,0,2))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(RENDERS/(name+'.png'));bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(PROJECTS/'ring-library.blend'))
(OUT/'manifest.json').write_text(json.dumps({'units':'millimeters','bandInnerDiameter':17,'stoneGirdleHeight':12.8,'files':sorted(p.name for p in OUT.glob('*.glb'))},indent=2))
print('RING_BUILD_COMPLETE',ROOT)
