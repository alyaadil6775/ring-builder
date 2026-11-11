import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {taperedSweep,roundedRail} from './jewelryGeometry.js';
import {headDefinition} from './settingDefinitions.js';
import {stoneContactGeometry,cutStoneSeat,seatHookTips,fittedProngCurve,prongSectionRadius} from './stoneContact.js';
const TAU=Math.PI*2;
const planCache=new Map();
export function stoneOutline(shape){
 if(['Emerald','Radiant','Asscher'].includes(shape)){
  const c=shape==='Emerald'?.7:.62;return [[-c,-1],[c,-1],[1,-c],[1,c],[c,1],[-c,1],[-1,c],[-1,-c]];
 }
 if(shape==='Hexagon')return [[-1,-.65],[0,-1],[1,-.65],[1,.65],[0,1],[-1,.65]];
 if(shape==='Lozenge')return [[0,-1],[1,0],[0,1],[-1,0]];
 if(shape==='Octagon')return [[-.6,-1],[.6,-1],[1,-.6],[1,.6],[.6,1],[-.6,1],[-1,.6],[-1,-.6]];
 if(shape==='Baguette')return [[-1,-1],[1,-1],[1,1],[-1,1]];
 if(shape==='Tapered baguette'||shape==='Trapezoid')return [[-1,-1],[1,-1],[.55,1],[-.55,1]];
 if(shape==='Trillion')return [[-1,-1],[1,-1],[0,1]];
 if(shape==='Half-moon')return Array.from({length:33},(_,i)=>{const t=Math.PI*i/32;return [Math.cos(t),2*Math.sin(t)-1];});
 if(shape==='Princess')return [[-1,-1],[1,-1],[1,1],[-1,1]];
 const points=Array.from({length:64},(_,i)=>{
  const t=TAU*i/64;let x=Math.cos(t),y=Math.sin(t);
  if(shape==='Cushion'){x=Math.sign(x)*Math.abs(x)**.55;y=Math.sign(y)*Math.abs(y)**.55;}
  if(shape==='Pear'){x=Math.sin(t)*(.85-.3*Math.cos(t));y=Math.cos(t);}
  if(shape==='Marquise'){x=Math.sign(Math.sin(t))*Math.abs(Math.sin(t))**1.4;y=Math.cos(t);}
  if(shape==='Heart'){x=16*Math.sin(t)**3;y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);}
  return [x,y];
 });
 const lo=[0,1].map(k=>Math.min(...points.map(p=>p[k]))),hi=[0,1].map(k=>Math.max(...points.map(p=>p[k])));
 return points.map(p=>p.map((v,k)=>(2*v-lo[k]-hi[k])/(hi[k]-lo[k])));
}
function boundary(points,angle){
 const direction=[Math.cos(angle),Math.sin(angle)],cross=(a,b)=>a[0]*b[1]-a[1]*b[0];let hit=null,distance=Infinity;
 for(let i=0;i<points.length;i++){
  const p=points[i],next=points[(i+1)%points.length],edge=[next[0]-p[0],next[1]-p[1]],den=cross(direction,edge);
  if(Math.abs(den)<1e-9)continue;
  const r=cross(p,edge)/den,u=cross(p,direction)/den;
  if(r>=0&&u>=-1e-8&&u<=1+1e-8&&r<distance){distance=r;hit=direction.map(v=>v*r);}
 }
 if(!hit)throw new Error('Stone outline does not contain its setting origin');return hit;
}
export function settingPlan(stone,setting='4 prong',thicknessMm=1.3,bandRadius=9.15,minGirdle=12.8){
 const {widthMm:width,lengthMm:length,depthMm:depth,shape}=stone;
 if(![width,length,depth,thicknessMm].every(v=>Number.isFinite(v)&&v>0))throw new Error('A setting requires positive millimeter dimensions.');
 const cacheKey=JSON.stringify([shape,width,length,depth,setting,thicknessMm,bandRadius,minGirdle]);if(planCache.has(cacheKey))return planCache.get(cacheKey);
 const definition=headDefinition(setting),isBezel=!!definition.bezel;
 const outline=stoneOutline(shape),w=width/2,l=length/2;
 const girdle=Math.max(minGirdle,bandRadius+thicknessMm/2+depth*.78+.85),bottom=girdle-depth*.78;
 const root=bottom-.45,galleryHeight=definition.construction==='petal'?girdle-depth*.35:bottom+Math.min(.65,depth*.19);
 const radius=Math.max(.30,Math.min(.48,.36*Math.sqrt(Math.max(width,length)/6.5)))*(definition.paired?.78:1)*(definition.gaugeScale??1);
 const count=definition.count,angles=Array.from({length:count},(_,i)=>TAU*(i+.5)/count);
 if(shape==='Princess'&&count===6)angles.splice(0,angles.length,...[1,2,3,5,6,7].map(n=>n*Math.PI/4));
 if(shape==='Pear')angles.push(Math.PI/2);
 if(shape==='Trillion')angles.splice(0,angles.length,Math.PI/2,Math.PI*5/4,Math.PI*7/4);
 if(shape==='Marquise')angles.push(Math.PI/2,3*Math.PI/2);
 if(shape==='Heart')angles.push(3*Math.PI/2);
 let unique=angles.filter((a,i)=>angles.findIndex(b=>Math.abs(a-b)<1e-6)===i);
 if(definition.paired){const spread=Math.min(.10,.28/Math.max(w,l));unique=unique.flatMap(a=>[a-spread,a+spread]);}
 const prongs=unique.map(a=>{
  const [x,y]=boundary(outline,a),gap=radius*.9;
  const flowing=!isBezel&&!definition.upperGallery&&!definition.trellis;
  const controls=flowing?[[x*w*.025,y*l*.025,root-.14],[x*w*.48,y*l*.48,bottom+.08],[x*(w+gap*.7)*1.10,y*(l+gap*.7)*1.10,girdle+.35],[x*w*.97,y*l*.97,girdle+.24]]:[[x*w*.58,y*l*.58,galleryHeight],[x*(w+gap),y*(l+gap),girdle-.45],[x*(w+gap*.7),y*(l+gap*.7),girdle+.15],[x*w*.97,y*l*.97,girdle+.24]];
  if(definition.tip==='claw'){
   // Carry the hook farther over the crown, with enough height to keep the
   // longer point visible instead of burying it in the gemstone surface.
   controls[2][2]=girdle+.46;
   controls[3]=[x*w*.90,y*l*.90,girdle+.34];
  }
  return {point:[x,y],protective:!isBezel&&(definition.tip==='v'||(shape==='Princess'&&Math.abs(x)>.98&&Math.abs(y)>.98)||(['Pear','Marquise','Heart','Trillion'].includes(shape)&&Math.abs(x)<.05)),controls};
 });
 const spokes=[0,Math.PI/2,Math.PI,3*Math.PI/2].map(a=>{
  const [x,y]=boundary(outline,a);return [[0,0,root],[x*w*.58,y*l*.58,galleryHeight]];
 });
 seatHookTips(prongs,stone,girdle,radius,definition);
 const result={stone:{shape,widthMm:width,lengthMm:length,depthMm:depth},outline,width,length,depth,girdle,bottom,root,galleryHeight,radius,setting,definition,prongs,spokes,stem:[[0,0,bandRadius],[0,0,root]],stemRadius:Math.max(.45,Math.min(.65,width*.085))};
 if(planCache.size>=512)planCache.delete(planCache.keys().next().value);planCache.set(cacheKey,result);return result;
}
// Blender coordinates (x, axial y, height z) -> the viewer's glTF coordinates.
const vector=p=>new THREE.Vector3(p[0],p[2],-p[1]);
export function createSetting(plan,{includeStem=true}={}){
 const group=new THREE.Group();group.name='Procedural center setting';
 const material=new THREE.MeshStandardMaterial({name:'Metal'});
 const cutter=stoneContactGeometry(plan.stone,plan.girdle);
 function add(geometry,name){const fitted=cutStoneSeat(geometry,cutter);geometry.dispose();const mesh=new THREE.Mesh(fitted,material.clone());mesh.name=name;group.add(mesh);}
 function tube(points,radius,name,closed=false,cubic=false,flatCaps=false){
  const v=points.map(vector);
  const curve=cubic?new THREE.CubicBezierCurve3(...v):v.length===2?new THREE.LineCurve3(...v):new THREE.CatmullRomCurve3(v,closed,'centripetal');
  const geometry=new THREE.TubeGeometry(curve,cubic?40:Math.max(16,points.length*2),radius,12,closed);add(geometry,name);
  if(flatCaps){
   const positions=geometry.attributes.position;
   for(const [offset,endpoint] of [[0,v[0]],[positions.count-13,v.at(-1)]]){
    const capVertices=[...endpoint.toArray()],indices=[];
    for(let i=0;i<12;i++)capVertices.push(positions.getX(offset+i),positions.getY(offset+i),positions.getZ(offset+i));
    for(let i=0;i<12;i++)indices.push(0,i+1,(i+1)%12+1);
    const cap=new THREE.BufferGeometry();cap.setAttribute('position',new THREE.Float32BufferAttribute(capVertices,3));cap.setIndex(indices);cap.computeVertexNormals();add(cap,name+' cap');
   }
  }
  if(!closed&&!flatCaps)for(const endpoint of [v[0],v.at(-1)]){const cap=new THREE.SphereGeometry(radius,12,8);cap.translate(...endpoint.toArray());add(cap,name+' joint');}
 }
 if(includeStem){const stem=plan.stem.map(vector),stemCurve=new THREE.LineCurve3(...stem);add(taperedSweep(stemCurve,t=>plan.stemRadius*(1-.16*Math.sin(Math.PI*t)),{segments:24,sides:24}),'Contoured center stem');}
 const gallery=plan.outline.map(([x,y])=>[x*plan.width*.29,y*plan.length*.29,plan.galleryHeight]);
 add(roundedRail(gallery.map(vector),.18),'Continuous softened gallery');
 if(plan.definition.upperGallery)add(roundedRail(plan.outline.map(([x,y])=>vector([x*plan.width*.50,y*plan.length*.50,plan.girdle-.55])),.14),'Upper basket rail');
 for(const spoke of plan.definition.bezel||plan.definition.upperGallery||plan.definition.trellis?plan.spokes:[]){
  const [a,b]=spoke.map(vector),middle=a.clone().lerp(b,.5);middle.y-=.10;
  const curve=plan.definition.trellis?new THREE.CubicBezierCurve3(a,a.clone().add(new THREE.Vector3(-b.x*.55,-.12,-b.z*.55)),b.clone().add(new THREE.Vector3(-b.z*.3,-.35,b.x*.3)),b):new THREE.QuadraticBezierCurve3(a,middle,b);
  add(taperedSweep(curve,t=>plan.radius*(1.18-.30*t),{segments:32,sides:18}),'Tapered basket bridge');
 }
 for(const prong of plan.prongs){
  if(!plan.definition.bezel){
   const controls=prong.controls.map(vector);
   // Narrow the hooked bearing into a claw; flatten the section slightly to
   // avoid the round-wire appearance without changing the stone's fit plan.
   const curve=fittedProngCurve(prong);
   const profile=t=>prongSectionRadius(plan,t);
   add(taperedSweep(curve,profile,{segments:72,sides:20,flatten:.82}),'Sculpted tapered claw');
   if(plan.definition.tip==='round'){const dome=new THREE.SphereGeometry(plan.radius*.65,20,12);dome.translate(...controls[3].toArray());add(dome,'Rounded bearing tip');}
  }else{
   const controls=prong.controls.map(vector);
   controls[2].y=plan.girdle-.55;
   controls[3]=vector([prong.point[0]*plan.width*.502,prong.point[1]*plan.length*.502,plan.girdle-.30]);
   add(taperedSweep(new THREE.CubicBezierCurve3(...controls),t=>plan.radius*(1.05-.20*t),{segments:56,sides:18,flatten:.85}),'Bezel support rib');
  }
  if(prong.protective){
   const [x,y]=prong.point,p=[x*plan.width/2,y*plan.length/2,plan.girdle+.05],t=new THREE.Vector2(-y,x).normalize().multiplyScalar(.23);
   tube([[p[0]+t.x,p[1]+t.y,p[2]],[p[0]+x*.10,p[1]+y*.10,p[2]+.08],[p[0]-t.x,p[1]-t.y,p[2]]],.13,'Protective tip');
  }
 }
 if(plan.definition.bezel){
  const contour=plan.outline.map(([x,y])=>new THREE.Vector2(x*plan.width/2,y*plan.length/2));
  if(THREE.ShapeUtils.area(contour)<0)contour.reverse();
  const shapes=[];
  if(plan.definition.bezel==='full'){
   const outer=new THREE.Shape(contour.map(p=>p.clone().multiplyScalar(1.07)));outer.holes.push(new THREE.Path([...contour].reverse().map(p=>p.clone().multiplyScalar(.985))));shapes.push(outer);
  }else for(const center of [0,Math.PI]){
   const arc=Array.from({length:41},(_,i)=>{const [x,y]=boundary(plan.outline,center+(i/40-.5)*Math.PI*.72);return new THREE.Vector2(x*plan.width/2,y*plan.length/2);});
   shapes.push(new THREE.Shape([...arc.map(p=>p.clone().multiplyScalar(1.07)),...arc.reverse().map(p=>p.clone().multiplyScalar(.985))]));
  }
  const geometry=new THREE.ExtrudeGeometry(shapes,{depth:.53,steps:1,bevelEnabled:true,bevelThickness:.055,bevelSize:.035,bevelSegments:4,curveSegments:32});
  geometry.rotateX(-Math.PI/2);geometry.translate(0,plan.girdle-.47,0);add(geometry,'Soft edged bezel wall');
 }
 // Pack the visual metal into one draw call; merging meshes does not fuse CAD solids.
 const pieces=group.children.map(o=>{const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geometry.deleteAttribute('uv');return geometry;});
 const merged=mergeGeometries(pieces,false),finalMaterial=material.clone();
 for(const piece of pieces)piece.dispose();
 for(const mesh of group.children){mesh.geometry.dispose();mesh.material.dispose();}
 group.clear();const holder=new THREE.Mesh(merged,finalMaterial);holder.name='Fitted center metal';group.add(holder);group.userData.settingPlan=plan;
 material.dispose();cutter.dispose();return group;
}
