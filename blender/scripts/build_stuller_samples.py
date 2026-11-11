"""Approximate shape previews at the selected database measurements, not exact cut replicas."""
import bpy,math,json,sys
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[2]
base=(ROOT/'blender/scripts/build_models.py').read_text()
exec(compile(base.split('\nbands={}')[0],str(ROOT/'blender/scripts/build_models.py'),'exec'))
samples=json.loads((ROOT/'blender/stuller-samples.json').read_text())
def outline(shape):
 if shape in ['Emerald','Radiant','Asscher']:
  c=.7 if shape=='Emerald' else .62
  return [(-c,-1),(c,-1),(1,-c),(1,c),(c,1),(-c,1),(-1,c),(-1,-c)]
 if shape=='Princess':return [(-1,-1),(1,-1),(1,1),(-1,1)]
 points=[]
 for i in range(64):
  t=2*math.pi*i/64;x=math.cos(t);y=math.sin(t)
  if shape=='Cushion':x=math.copysign(abs(x)**.55,x);y=math.copysign(abs(y)**.55,y)
  if shape=='Pear':x=math.sin(t)*(.85-.3*math.cos(t));y=math.cos(t)
  if shape=='Marquise':x=math.copysign(abs(math.sin(t))**1.4,math.sin(t));y=math.cos(t)
  if shape=='Heart':x=16*math.sin(t)**3;y=13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
  points.append((x,y))
 lo=[min(p[k] for p in points) for k in [0,1]];hi=[max(p[k] for p in points) for k in [0,1]]
 return [tuple((2*p[k]-lo[k]-hi[k])/(hi[k]-lo[k]) for k in [0,1]) for p in points]
def boundary(points,angle):
 return min(points,key=lambda p:abs(math.atan2(math.sin(math.atan2(p[1],p[0])-angle),math.cos(math.atan2(p[1],p[0])-angle))))
def wall(points,w,l,z):
 verts=[];faces=[];n=len(points)
 for x,y in points:
  for scale,height in [(1.045,z-.55),(1.045,z+.12),(.985,z+.12),(.985,z-.55)]:verts.append((x*w*scale,y*l*scale,height))
 for i in range(n):
  a=i*4;b=(i+1)%n*4
  for j in range(4):faces.append((a+j,b+j,b+(j+1)%4,a+(j+1)%4))
 return mesh('Metal',verts,faces,metal,True)
for record in samples:
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 sid=record['id'];shape=record['shape'];w=record['widthMm']/2;l=record['lengthMm']/2;depth=record['depthMm'];z=12.8;bottom=z-depth*.78
 points=outline(shape);n=len(points);verts=[];faces=[]
 rings=[(.04,bottom),(.52,bottom+depth*.32),(.98,z-.08),(1,z),(.58,z+depth*.22)]
 for scale,height in rings:verts.extend([(x*w*scale,y*l*scale,height) for x,y in points])
 for k in range(len(rings)-1):
  for i in range(n):
   a=k*n+i;b=k*n+(i+1)%n
   if shape in ['Emerald','Asscher']:faces.append((a,b,b+n,a+n))
   else:faces.extend([(a,b,a+n),(b,b+n,a+n)])
 faces.extend([tuple(reversed(range(n))),tuple((len(rings)-1)*n+i for i in range(n))])
 stone=mesh('Gem',verts,faces,gem);export([stone],sid+'-stone')
 for kind in ([] if '--stones-only' in sys.argv else ['4 prong','6 prong','Bezel']):
  objects=[tube('Metal',[(0,0,9.2),(0,0,bottom+.7)],.6)]
  gallery=[(x*w*.58,y*l*.58,bottom+.7) for x,y in points];gallery.append(gallery[0]);objects.append(tube('Metal',gallery,.20))
  for angle in [0,math.pi/2,math.pi,3*math.pi/2]:
   x,y=boundary(points,angle);objects.append(tube('Metal',[(0,0,bottom+.7),(x*w*.58,y*l*.58,bottom+.7)],.23))
  count=4 if kind=='Bezel' else int(kind[0]);angles=[2*math.pi*(i+.5)/count for i in range(count)]
  if kind=='Bezel':objects.append(wall(points,w,l,z))
  if shape=='Pear':angles.append(math.pi/2)
  if shape=='Marquise':angles.extend([math.pi/2,3*math.pi/2])
  if shape=='Heart':angles.append(3*math.pi/2)
  for angle in angles:
   x,y=boundary(points,angle)
   controls=[Vector(p) for p in [(x*w*.58,y*l*.58,bottom+.7),(x*(w+.25),y*(l+.25),z-.45),(x*(w+.17),y*(l+.17),z+.15),(x*(w-.09),y*(l-.09),z+.24)]]
   curve=[sum((controls[k]*factor for k,factor in enumerate([(1-t)**3,3*(1-t)**2*t,3*(1-t)*t*t,t**3])),Vector()) for t in [i/32 for i in range(33)]]
   objects.append(tube('Metal',curve,.19 if kind=='Bezel' else .23))
   if kind!='Bezel' and ((shape in ['Pear','Marquise','Heart'] and abs(x)<.05) or shape=='Princess'):
    tip=Vector((x*w,y*l,z+.05));tangent=Vector((-y,x,0)).normalized()
    objects.append(tube('Protective tip', [tip+tangent*.23,tip+Vector((x*.10,y*.10,.08)),tip-tangent*.23],.13))
  export(objects,sid+'-'+kind.replace(' ','-').lower())
 print('SAMPLE_BUILT',shape,sid,flush=True)
print('STULLER_SAMPLE_MODELS_COMPLETE',len(samples),flush=True)
