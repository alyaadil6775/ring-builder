"""Generate, export and render one representative base for each design family.
All models are display concepts. Numeric scene units are millimeters.
"""
import bpy, math, json, sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
# Reuse only the original material/mesh helpers, without executing its generation loop.
source=(ROOT/'blender/scripts/build_models.py').read_text()
exec(compile(source.split('\nbands={}')[0],str(ROOT/'blender/scripts/build_models.py'),'exec'))
OUT=ROOT/'public/models/variations';OUT.mkdir(parents=True,exist_ok=True)
PROJECTS=ROOT/'blender/projects/variations';PROJECTS.mkdir(parents=True,exist_ok=True)
RENDERS=ROOT/'blender/renders/variations';RENDERS.mkdir(parents=True,exist_ok=True)

def sphere(name,pos,r=.2,material=metal):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=pos)
    obj=bpy.context.object;obj.name=name;obj.data.materials.append(material)
    for p in obj.data.polygons:p.use_smooth=True
    return obj

def curve(name,controls,r=.23):
    c=[Vector(p) for p in controls]
    points=[]
    for i in range(25):
        t=i/24
        points.append((1-t)**3*c[0]+3*(1-t)**2*t*c[1]+3*(1-t)*t*t*c[2]+t**3*c[3])
    return tube(name,points,r)

def outline(shape,n=24):
    if shape=='Emerald':return [(-.7,-1),(.7,-1),(1,-.7),(1,.7),(.7,1),(-.7,1),(-1,.7),(-1,-.7)]
    if shape=='Princess':return [(-1,-1),(1,-1),(1,1),(-1,1)]
    if shape=='Pear':
        return [(math.cos(a)*(.78+.22*math.sin(a)), math.sin(a)) for a in [math.pi*2*i/n for i in range(n)]]
    return [(math.cos(math.pi*2*i/n),math.sin(math.pi*2*i/n)) for i in range(n)]

def stone(width=6.5,length=None,z=12.2,shape='Round',depth=None):
    length=length or width;depth=depth or width*.6
    profile=outline(shape);n=len(profile);verts=[];faces=[]
    for scale,height in [(.02,z-depth*.76),(.98,z-.09),(1,z),(.56,z+depth*.24)]:
        verts.extend([(x*width/2*scale,y*length/2*scale,height) for x,y in profile])
    for k in range(3):
        for i in range(n):
            a=k*n+i;b=k*n+(i+1)%n
            if shape in ['Emerald','Princess']:faces.append((a,b,b+n,a+n))
            else:faces.extend([(a,b,a+n),(b,b+n,a+n)])
    faces.extend([tuple(reversed(range(n))),tuple(3*n+i for i in range(n))])
    return mesh('Gem',verts,faces,gem)

def border(width,length,z,shape='Round',radius=.23,partial=False):
    if partial:
        for center in [0,math.pi]:
            pts=[((width/2+.15)*math.cos(a),(length/2+.15)*math.sin(a),z) for a in [center-.65+1.3*i/32 for i in range(33)]]
            tube('Partial bezel',pts,radius)
    else:
        pts=[(x*(width/2+.12),y*(length/2+.12),z) for x,y in outline(shape,64)];pts.append(pts[0]);tube('Bezel rim',pts,radius)

def bezel_wall(width,length,z,shape='Round',partial=False):
    f=min(1,width/6.5)
    segments=[]
    if partial:
        for center in [0,math.pi]:segments.append([(math.cos(center-.65+1.3*i/24),math.sin(center-.65+1.3*i/24)) for i in range(25)])
    else:
        points=outline(shape,64);segments.append(points+[points[0]])
    for points in segments:
        verts=[];faces=[]
        for x,y in points:
            verts.extend([(x*(width/2+.3*math.sqrt(f)),y*(length/2+.3*math.sqrt(f)),z+.08*f),(x*(width/2+.3*math.sqrt(f)),y*(length/2+.3*math.sqrt(f)),z-f),(x*(width/2-.04*f),y*(length/2-.04*f),z+.08*f),(x*(width/2-.04*f),y*(length/2-.04*f),z-f)])
        for i in range(len(points)-1):
            a=i*4;b=a+4
            faces.extend([(a,b,b+1,a+1),(a+2,a+3,b+3,b+2),(a,a+2,b+2,b),(a+1,b+1,b+3,a+3)])
        faces.extend([(0,1,3,2),tuple((len(points)-1)*4+j for j in [0,2,3,1])])
        mesh('Bezel wall',verts,faces,metal,shape not in ['Princess','Emerald'])

def setting(width=6.5,length=None,z=12.2,kind='Basket',count=4,shape='Round',depth=None,stem=True):
    length=length or width;depth=depth or width*.6;w=width/2;l=length/2;bottom=z-depth*.76
    f=min(1,width/6.5)
    if stem:
        tube('Head stem',[(0,0,9.2),(0,0,bottom+.65*f)],.6)
        for a in [0,math.pi/2,math.pi,math.pi*1.5]:
            tube('Center gallery bridge',[(0,0,bottom+.65*f),(math.cos(a)*w*.56,math.sin(a)*l*.56,bottom+.65*f)],.22*math.sqrt(f))
    if kind=='Flush':return
    if kind in ['Full bezel','Partial bezel']:
        bezel_wall(width,length,z,shape,kind=='Partial bezel')
        border(width,length,z,shape,radius=.23*math.sqrt(f),partial=kind=='Partial bezel')
        border(width*.88,length*.88,z-.7*f,shape,radius=.17*math.sqrt(f),partial=kind=='Partial bezel')
    if kind=='Tension-style':return
    if kind not in ['Peg head','V-prong']:
        pts=[(math.cos(a)*w*.56,math.sin(a)*l*.56,bottom+.65*f) for a in [2*math.pi*i/48 for i in range(49)]];tube('Lower gallery',pts,.2*math.sqrt(f))
    if kind in ['Full bezel','Partial bezel']:
        for sign in [-1,1]:curve('Bezel support',[(sign*w*.56,0,bottom+.65),(sign*w*.8,0,z-1.3),(sign*w,0,z-1.1),(sign*w,0,z-.9)],.24)
        return
    for i in range(count):
        a=2*math.pi*(i+.5)/count
        offsets=[-.07,.07] if kind=='Double claw' else [0]
        for offset in offsets:
            angle=a+offset;cx=math.cos(angle);cy=math.sin(angle)
            if kind=='V-prong':cx=math.copysign(1,cx);cy=math.copysign(1,cy)
            points=[(cx*w*.56,cy*l*.56,bottom+.65*f),(cx*(w+.28*f),cy*(l+.28*f),z-.65*f),(cx*(w+.22*f),cy*(l+.22*f),z+.3*f),(cx*(w-.16*f),cy*(l-.16*f),z+.35*f)]
            if kind=='Trellis':points[0]=(-cy*w*.6,cx*l*.6,bottom+.5)
            r=(.16 if kind=='Double claw' else .22)*math.sqrt(f)
            curve('Prong',points,r)
            if kind=='Rounded prong':sphere('Rounded tip',points[-1],.29)
            elif kind in ['Claw prong','Double claw']:
                end=Vector(points[-1]);base=Vector(points[-2]);direction=(end-base).normalized()
                bpy.ops.mesh.primitive_cone_add(vertices=12,radius1=r*1.2,radius2=.035,depth=.5,location=end)
                tip=bpy.context.object;tip.name='Claw tip';tip.rotation_euler=direction.to_track_quat('Z','Y').to_euler();tip.data.materials.append(metal)
        if kind=='V-prong':
            p=(cx*(w-.05),cy*(l-.05),z+.32)
            tube('V tip',[(p[0]-.45,p[1],p[2]),p,(p[0],p[1]-.45,p[2])],.14)
    if kind=='Cathedral':
        for sign in [-1,1]:curve('Cathedral shoulder',[(sign*5,0,7.8),(sign*4,0,11),(sign*2,0,11.4),(sign*1.8,0,bottom+.7)],.5)

def band(style='Rounded',gap=False):
    N=128;M=16;verts=[];faces=[]
    if style in ['Twisted','Rope','Split shank']:
        for sign in [-1,1]:
            pts=[]
            for i in range(N+1):
                a=2*math.pi*i/N
                if style=='Split shank':offset=sign*(.28+1.15*max(0,math.sin(a))**4);r=9.15
                else:offset=sign*.65*math.cos(a*(12 if style=='Rope' else 3));r=9.15+sign*.55*math.sin(a*(12 if style=='Rope' else 3))
                pts.append((r*math.cos(a),offset,r*math.sin(a)))
            tube('Band strand',pts,.5)
        return
    start=.26 if gap or style in ['Open','Bypass'] else 0
    # Start at top and sweep around; an open band has a top gap.
    for i in range(N+1):
        a=math.pi/2+start+(2*math.pi-2*start)*i/N
        top=max(0,math.sin(a))**4
        width={'Wide':2.2,'Flat':1.15,'Soft square':1.15}.get(style,1.05)
        if style=='Tapered':width-=.5*top
        if style=='Reverse tapered':width+=.85*top
        offset=0;r=9.15
        if style=='Bypass':offset=1.1*math.cos(a);r+=.5*math.cos(a)
        if style=='Sculpted organic':r+=.3*math.sin(5*a);offset=.25*math.sin(3*a);width*=1+.15*math.sin(4*a)
        for j in range(M):
            b=math.pi*2*j/M
            if style in ['Flat','Soft square','Wide']:
                c=math.copysign(abs(math.cos(b))**.35,math.cos(b));s=math.copysign(abs(math.sin(b))**.35,math.sin(b))
            elif style=='Knife edge':c=1-abs(math.sin(b));c=c if math.cos(b)>0 else -.7;s=math.sin(b)
            else:c=math.cos(b);s=math.sin(b)
            rr=r+.65*c;verts.append((rr*math.cos(a),offset+width*s,rr*math.sin(a)))
    for i in range(N):
        for j in range(M):faces.append((i*M+j,(i+1)*M+j,(i+1)*M+(j+1)%M,i*M+(j+1)%M))
    if start>0:faces.extend([tuple(reversed(range(M))),tuple(N*M+j for j in range(M))])
    mesh('Band',verts,faces,metal,True)
    if style=='Bypass':
        for sign in [-1,1]:curve('Bypass head bridge',[(sign*2.5,sign*.28,8.8),(sign*2,sign*.6,9.4),(sign*1,sign*.6,9.8),(0,0,9.5)],.45)
    if style=='Vintage':
        for side in [-1,1]:
            for i in range(100):
                a=2*math.pi*i/100;sphere('Milgrain',(9.45*math.cos(a),side*1,9.45*math.sin(a)),.11)
        for sign in [-1,1]:
            for k in range(4):
                a=math.pi/2+sign*(.5+k*.18);sphere('Gallery bead',(9.9*math.cos(a),0,9.9*math.sin(a)),.23)

def head(width=6.5,length=None,kind='Basket',shape='Round',z=12.2,count=4,depth=None,stem=True):
    stone(width,length,z,shape,depth);setting(width,length,z,kind,count,shape,depth,stem)

def moved_head(x=0,y=0,z=0,width=2,length=None,kind='Basket',shape='Round',tilt=0):
    before=set(bpy.context.scene.objects)
    # Local origin is the girdle; rotate the assembly onto the shoulder.
    head(width,length,kind,shape,0,4,stem=False)
    for obj in set(bpy.context.scene.objects)-before:
        for v in obj.data.vertices:
            xx,yy,zz=v.co;v.co=(math.cos(tilt)*xx+math.sin(tilt)*zz+x,yy+y,-math.sin(tilt)*xx+math.cos(tilt)*zz+z)
    if abs(y)<1.2 and 1<abs(x)<9 and z>8 and width>=1.5 and kind=='Basket':
        base=math.sqrt(max(0,9.15**2-x*x))+.35
        bottom=z-width*.6*.76+.65*min(1,width/6.5)
        if bottom>base:
            end=(x+math.sin(tilt)*(-width*.6*.76+.65*min(1,width/6.5)),y,z+math.cos(tilt)*(-width*.6*.76+.65*min(1,width/6.5)))
            tube('Side head support',[(x,y,base),end],.3)
            for direction in [-1,1]:
                localx=direction*width*.28;localz=-width*.6*.76+.65*min(1,width/6.5)
                tube('Side gallery bridge',[end,(x+math.cos(tilt)*localx+math.sin(tilt)*localz,y,z-math.sin(tilt)*localx+math.cos(tilt)*localz)],.18)

def halo(radius=4.3,z=12.2,size=1.05):
    count=round(2*math.pi*radius/(size*1.15))
    for i in range(count):
        a=2*math.pi*i/count;moved_head(radius*math.cos(a),radius*math.sin(a),z,size)
        tube('Halo basket link',[(radius*math.cos(a),radius*math.sin(a),z-.7),(radius*math.cos(a)+size*.28,radius*math.sin(a),z-size*.6*.76+.65*min(1,size/6.5))],.13)
    border(radius*2,radius*2,z-.7,radius=.2)
    for sign in [-1,1]:
        x=sign*radius;base=math.sqrt(max(0,9.15**2-x*x))
        tube('Halo shoulder support',[(x,0,base),(x,0,z-.7)],.32)

def accents(kind='Pave',coverage=1,center=True):
    size=1.15 if kind=='Micro-pave' else 1.65
    span=coverage*math.pi;step=size/10.2*1.18
    angles=[];a=-span
    while a<=span:
        if not center or abs(a)>.4:angles.append(a)
        a+=step
    for a in angles:
        x=10*math.sin(a);z=10*math.cos(a)
        moved_head(x,0,z,size,kind='Full bezel' if kind=='Bezel accents' else 'Flush',tilt=a)
        if kind in ['Pave','Micro-pave','Shared prong','Scalloped U-cut']:
            support_angle=a+step/2 if kind=='Shared prong' else a
            sx=10*math.sin(support_angle);sz=10*math.cos(support_angle)
            for side in [-1,1]:sphere('Accent bead',(sx,side*size*.46,sz+.06),.11 if kind=='Micro-pave' else .16)
        if kind=='Bar':
            sx=10*math.sin(a+step/2);sz=10*math.cos(a+step/2)
            tube('Setting bar',[(sx, -1,sz+.14),(sx,1,sz+.14)],.15)
        if kind=='Scalloped U-cut':
            pts=[(x+math.sin(t)*.55,0,z-.4-math.cos(t)*.45) for t in [math.pi*i/16 for i in range(17)]];tube('Scalloped gallery',pts,.12)
    if kind=='Channel':
        for side in [-1,1]:
            pts=[(10.05*math.sin(a),side*1.03,10.05*math.cos(a)) for a in [(-span+2*span*i/100) for i in range(101)]];tube('Channel wall',pts,.25)

SETTINGS=['Four prong','Six prong','Eight prong','Claw prong','Double claw','Rounded prong','V-prong','Full bezel','Partial bezel','Basket','Cathedral','Peg head','Trellis','Tension-style','Flush']
LAYOUTS=['Solitaire','Three-stone','Five-stone','Halo','Double halo','Hidden halo','Cluster','Toi et moi','Side-stone','Graduated','Half eternity','Three-quarter eternity','Full eternity','East-west','North-south','Bypass','Asymmetric']
ACCENTS=['Pave','Micro-pave','Shared prong','Channel','Bar','Bezel accents','Flush accents','Scalloped U-cut']
BANDS=['Rounded','Flat','Knife edge','Soft square','Tapered','Reverse tapered','Split shank','Twisted','Rope','Bypass','Open','Wide','Sculpted organic','Vintage']

def build(category,name):
    if category=='bands':
        band(name)
        if name=='Open':
            moved_head(-2.5,0,9.6,2);moved_head(2.5,0,9.6,2)
        else:head()
    elif category=='settings':
        band('Wide' if name=='Flush' else 'Rounded',gap=name=='Tension-style')
        if name=='Flush':
            target=next(o for o in bpy.context.scene.objects if o.name.startswith('Band'))
            bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=1.62,depth=1.5,location=(0,0,9.55))
            cutter=bpy.context.object
            modifier=target.modifiers.new('Stone seat','BOOLEAN');modifier.operation='DIFFERENCE';modifier.object=cutter
            bpy.context.view_layer.objects.active=target;bpy.ops.object.modifier_apply(modifier=modifier.name);bpy.data.objects.remove(cutter,do_unlink=True)
            head(3.2,kind=name,z=9.55,depth=1.1,stem=False)
        elif name=='Tension-style':
            stone(5,z=10.4)
            for sign in [-1,1]:curve('Tension shoulder',[(sign*4.5,0,8),(sign*3.5,0,10.6),(sign*2.8,0,10.4),(sign*2.45,0,10.4)],.85)
        else:head(kind=name,count={'Six prong':6,'Eight prong':8}.get(name,4),shape='Princess' if name=='V-prong' else 'Round')
    elif category=='accents':
        band('Wide' if name=='Flush accents' else 'Rounded');head();accents(name)
    else:
        band('Bypass' if name=='Bypass' else 'Rounded')
        if name in ['Half eternity','Three-quarter eternity','Full eternity']:
            accents('Shared prong',{'Half eternity':.5,'Three-quarter eternity':.75,'Full eternity':1}[name],False)
        elif name=='Cluster':
            head(3.5,z=11.6)
            for i in range(6):a=math.pi*2*i/6;moved_head(3.05*math.cos(a),3.05*math.sin(a),11.5,2.4)
            border(6.1,6.1,10.4,radius=.2)
            for a in [0,math.pi/2,math.pi,math.pi*1.5]:tube('Cluster gallery spoke',[(0,0,10.4),(3.05*math.cos(a),3.05*math.sin(a),10.4)],.18)
        elif name in ['Toi et moi','Asymmetric']:
            moved_head(-2.7,-.8,11.8,4.5,6,shape='Oval');moved_head(2.5,.8,11.8,4 if name=='Toi et moi' else 2.7,shape='Emerald')
        elif name in ['Three-stone','Five-stone','Graduated']:
            head(6.5)
            for sign in [-1,1]:
                moved_head(sign*4.85,0,10.6,3.2,tilt=sign*.5)
                if name!='Three-stone':moved_head(sign*7.25,0,8.3,2.0 if name=='Five-stone' else 1.65,tilt=sign*.8)
        else:
            if name=='East-west':head(8,5,shape='Oval')
            elif name=='North-south':head(5,8,shape='Oval')
            else:head()
            if name in ['Halo','Double halo']:halo()
            if name=='Double halo':halo(5.7,12.1,1.05)
            if name=='Hidden halo':halo(2.6,10.65,.75)
            if name=='Side-stone':accents('Shared prong',.45)

def studio():
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=16;scene.cycles.use_denoising=True
    scene.render.resolution_x=640;scene.render.resolution_y=600;scene.render.resolution_percentage=100
    scene.world.color=(.35,.35,.35)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-10.05))
    floor=bpy.context.object;floor.name='Studio floor';mat=bpy.data.materials.get('Backdrop') or bpy.data.materials.new('Backdrop');mat.diffuse_color=(.82,.79,.73,1);floor.data.materials.append(mat)
    for loc,power,size in [((15,-15,30),18000,18),((-15,-5,10),12000,12),((5,20,20),22000,15)]:
        bpy.ops.object.light_add(type='AREA',location=loc);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.rotation_euler=(Vector((0,0,3))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(20,-34,27));camera=bpy.context.object;scene.camera=camera;camera.data.type='ORTHO';camera.data.ortho_scale=32;camera.rotation_euler=(Vector((0,0,2))-camera.location).to_track_quat('-Z','Y').to_euler()
    return scene

sys.path.insert(0,str(ROOT/'blender/scripts'))
from accent_geometry import install
install(globals())
manifest=[]
only=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for category,names in [('settings',SETTINGS),('layouts',LAYOUTS),('accents',ACCENTS),('bands',BANDS)]:
    for name in names:
        slug=category+'-'+name.lower().replace(' ','-')
        record={'id':slug,'category':category,'name':name,'model':slug+'.glb','render':slug+'.png','project':slug+'.blend'};manifest.append(record)
        if only and slug not in only:continue
        bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
        for data in list(bpy.data.meshes):
            if data.users==0:bpy.data.meshes.remove(data)
        build(category,name)
        models=list(bpy.context.scene.objects)
        bpy.ops.object.select_all(action='DESELECT')
        for obj in models:obj.select_set(True)
        bpy.context.view_layer.objects.active=models[0]
        bpy.ops.export_scene.gltf(filepath=str(OUT/(slug+'.glb')),export_format='GLB',use_selection=True)
        scene=studio()
        # A lower angle exposes the hidden halo, trellis, and gallery architecture.
        if name in ['Hidden halo','Trellis','Cathedral','Basket','Peg head']:
            scene.camera.location=(25,-35,15);scene.camera.rotation_euler=(Vector((0,0,2))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(RENDERS/(slug+'.png'));bpy.ops.render.render(write_still=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(PROJECTS/(slug+'.blend')))
        print('VARIATION_COMPLETE',slug,flush=True)
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2))
print('ALL_VARIATIONS_COMPLETE',len(manifest),flush=True)
