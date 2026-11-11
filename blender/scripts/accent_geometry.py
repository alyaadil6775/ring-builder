"""Display geometry inspired by GIA bead/channel setting references.
Installed into build_variations.py; coordinates remain numeric millimeters.
"""
import bpy,math
from mathutils import Vector,Matrix

def accent_spec(kind,coverage=.48,center=True,clearance=.40):
    size=1.15 if kind=='Micro-pave' else 1.65
    radius=9.60 if kind=='Flush accents' else 9.75
    step=(size+.09)/radius
    span=coverage*math.pi
    if center:
        start=clearance+step/2+.035
        count=max(1,int((span-start)/step)+1)
        angles=[sign*(start+i*step) for sign in [-1,1] for i in range(count)]
    else:
        count=max(2,round(2*span/step));step=2*span/count
        angles=[-span+step*(i+.5) for i in range(count)]
    return size,radius,step,angles

def radial_objects(objects,a,radius):
    # Transform local tangent/axial/normal coordinates onto the shank.
    for obj in objects:
        obj.data.transform(obj.matrix_local);obj.matrix_local=Matrix.Identity(4)
        for vertex in obj.data.vertices:
            x,y,z=vertex.co
            vertex.co=(math.cos(a)*x+math.sin(a)*(z+radius),y,-math.sin(a)*x+math.cos(a)*(z+radius))

def socket_cutter(size,a,radius,name='Stone seat cutter',cross=False):
    verts=[];faces=[];N=32
    # Blind bearing and pavilion pocket: retain a continuous metal floor.
    rings=[(.025*size,-.52*size),(.13*size,-.46*size),(.50*size,-.04),(.515*size,.65)]
    for r,z in rings:
        for i in range(N):
            t=2*math.pi*i/N
            if cross:verts.append((r*math.cos(t),z,r*math.sin(t)))
            else:verts.append((r*math.cos(t),r*math.sin(t),z))
    for k in range(3):
        for i in range(N):faces.append((k*N+i,k*N+(i+1)%N,(k+1)*N+(i+1)%N,(k+1)*N+i))
    faces.extend([tuple(reversed(range(N))),tuple(3*N+i for i in range(N))])
    meshdata=bpy.data.meshes.new(name);meshdata.from_pydata(verts,[],faces);meshdata.update()
    obj=bpy.data.objects.new(name,meshdata);bpy.context.collection.objects.link(obj)
    radial_objects([obj],a,radius)
    return obj

def cut_seats(kind,coverage=.48,center=True,clearance=.40):
    size,radius,step,angles=accent_spec(kind,coverage,center,clearance)
    targets=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('Band')]
    cutters=[socket_cutter(size,a,radius) for a in angles]
    if kind=='Scalloped U-cut':
        for a in angles:
            for side in [-1,1]:
                bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=size*.25,location=(0,side*1.18,-.30))
                cutter=bpy.context.object;cutter.name='Blind scalloped relief cutter'
                radial_objects([cutter],a,radius);cutters.append(cutter)
    if not cutters:return
    bpy.ops.object.select_all(action='DESELECT')
    for c in cutters:c.select_set(True)
    bpy.context.view_layer.objects.active=cutters[0];bpy.ops.object.join();cutter=bpy.context.object
    for target in targets:
        mod=target.modifiers.new('Recessed stone seats','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
        bpy.context.view_layer.objects.active=target;bpy.ops.object.modifier_apply(modifier=mod.name)
        bevel=target.modifiers.new('Seat edge polish','BEVEL');bevel.width=.035;bevel.segments=2
        bpy.ops.object.modifier_apply(modifier=bevel.name)
    bpy.data.objects.remove(cutter,do_unlink=True)

def install(namespace):
    stone=namespace['stone'];sphere=namespace['sphere'];curve=namespace['curve'];tube=namespace['tube'];mesh=namespace['mesh'];metal=namespace['metal']
    def post(a,radius,x,y,size,bead=False,reach=0):
        before=set(bpy.context.scene.objects)
        r=.075 if size<1.3 else .105
        curve('Accent prong',[(x*1.07,y*1.07,-.33),(x*1.04,y*1.04,-.12),(x+reach*.7,y,.09),(x*.92+reach,y*.92,.10)],r)
        if bead:sphere('Setting bead',(x*.92+reach,y*.92,.10),r*1.12)
        radial_objects(set(bpy.context.scene.objects)-before,a,radius)
    def rim(size):
        N=48;verts=[];faces=[]
        for i in range(N):
            t=2*math.pi*i/N
            for r,z in [(size/2+.12,-.35),(size/2+.12,.10),(size/2-.035,.10),(size/2-.035,-.35)]:verts.append((r*math.cos(t),r*math.sin(t),z))
        for i in range(N):
            a=i*4;b=((i+1)%N)*4
            for j in range(4):faces.append((a+j,b+j,b+(j+1)%4,a+(j+1)%4))
        mesh('Accent bezel',verts,faces,metal,True)
    def rails(angles,radius,size,step):
        groups=[[a for a in angles if a<0],[a for a in angles if a>=0]]
        for group in groups:
            if not group:continue
            lo=min(group)-step/2;hi=max(group)+step/2
            for side in [-1,1]:
                verts=[];faces=[]
                for i in range(81):
                    a=lo+(hi-lo)*i/80
                    for y,r in [(side*(size/2-.025),radius-.72),(side*(size/2-.025),radius+.14),(side*(size/2+.27),radius+.14),(side*(size/2+.27),radius-.72)]:verts.append((r*math.sin(a),y,r*math.cos(a)))
                for i in range(80):
                    for j in range(4):a=i*4+j;b=(i+1)*4+j;faces.append((a,b,(i+1)*4+(j+1)%4,i*4+(j+1)%4))
                faces.extend([tuple(reversed(range(4))),tuple(320+j for j in range(4))]);obj=mesh('Channel wall',verts,faces,metal)
                bevel=obj.modifiers.new('Soft wall edges','BEVEL');bevel.width=.045;bevel.segments=3;bpy.context.view_layer.objects.active=obj;bpy.ops.object.modifier_apply(modifier=bevel.name)
    def accents(kind='Pave',coverage=.48,center=True,clearance=.40):
        size,radius,step,angles=accent_spec(kind,coverage,center,clearance)
        cut_seats(kind,coverage,center,clearance)
        for a in angles:
            before=set(bpy.context.scene.objects)
            stone(size,z=0,depth=size*.61)
            if kind=='Bezel accents':rim(size)
            if kind=='Flush accents':
                # Fine burnished lip surrounding a recessed stone.
                points=[((size/2-.025)*math.cos(t),(size/2-.025)*math.sin(t),.025) for t in [2*math.pi*i/48 for i in range(49)]];tube('Burnished rim',points,.045)
            radial_objects(set(bpy.context.scene.objects)-before,a,radius)
            if kind in ['Pave','Micro-pave','Scalloped U-cut']:
                for x in [-size*.36,size*.36]:
                    for y in [-size*.34,size*.34]:post(a,radius,x,y,size,True)
        if kind in ['Shared prong','Scalloped U-cut','Bar']:
            for group in [[a for a in angles if a<0],[a for a in angles if a>=0]]:
                if not group:continue
                ordered=sorted(group);boundaries=[ordered[0]-step/2]+[(ordered[i]+ordered[i+1])/2 for i in range(len(ordered)-1)]+[ordered[-1]+step/2]
                for a in boundaries:
                    if kind=='Bar':
                        before=set(bpy.context.scene.objects)
                        bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.08));obj=bpy.context.object;obj.name='Setting bar';obj.scale=(.20,size+.3,.55);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);obj.data.materials.append(metal)
                        bevel=obj.modifiers.new('Rounded bar','BEVEL');bevel.width=.045;bevel.segments=3;bpy.ops.object.modifier_apply(modifier=bevel.name)
                        radial_objects(set(bpy.context.scene.objects)-before,a,radius)
                    elif kind=='Shared prong':
                        for y in [-size*.18,size*.18]:
                            for direction in [-1,1]:post(a,radius,0,y,size,True,direction*size*.11)
        if kind=='Channel':rails(angles,radius,size,step)
    namespace['accents']=accents
