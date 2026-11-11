import * as THREE from 'three';
import {MarchingCubes} from 'three/addons/objects/MarchingCubes.js';
import {ConvexHull} from 'three/addons/math/ConvexHull.js';
import {ringDimensions} from './sizing.js';
import {createStone} from './proceduralLayout.js';
import {stoneContactGeometry,cutStoneSeat,removeSeatSlivers,fittedProngCurve,prongSectionRadius} from './stoneContact.js';

// The baseline solitaire is one implicit surface. Smooth unions remove internal
// overlap faces and produce a real fillet at each metal junction, rather than
// hiding a seam with another mesh or an intersecting collar.
// Fine paired/eight-prong tips retain analytic sweeps; voxel extraction can
// disconnect features smaller than a grid cell. Do not remesh those styles.
const supported=['4 prong','6 prong','Claw prong','Rounded prong'];
export function usesUnifiedSolitaire(c){return c.band==='Rounded'&&(!c.accents||c.accents==='None')&&(!c.layout||c.layout==='Solitaire')&&supported.includes(c.setting)&&!['Pear','Marquise','Heart','Princess','Trillion'].includes(c.stone.shape);}
let cachedKey,cachedGeometry;
export function createUnifiedSolitaire(config,plan,{resolution=160}={}){
 const key=JSON.stringify([config.widthMm,config.thicknessMm,config.ringSize,config.ringSystem,config.orientationDeg,plan,resolution]);
 if(key===cachedKey)return groupFor(cachedGeometry.clone());
 const r=ringDimensions(config).centerRadiusMm,radial=config.thicknessMm/2,axial=config.widthMm/2;
 const min=new THREE.Vector3(-r-radial-1,-r-radial-1,-Math.max(axial+1,plan.length/2+1));
 const max=new THREE.Vector3(r+radial+1,plan.girdle+1.5,-min.z),size=max.clone().sub(min),step=size.clone().divideScalar(resolution);
 const material=new THREE.MeshStandardMaterial({name:'Metal'}),mc=new MarchingCubes(resolution,material,false,false,150000);
 mc.isolation=0;const field=mc.field,n=resolution,n2=n*n,blend=.20;
 // Signed distance to the elliptical band section, positive on the inside.
 for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const wx=min.x+x*step.x,wy=min.y+y*step.y,wz=min.z+z*step.z;
  field[x+y*n+z*n2]=(1-Math.hypot((Math.hypot(wx,wy)-r)/radial,wz/axial))*Math.min(radial,axial);
 }
 const angle=Number(config.orientationDeg??0)*Math.PI/180,axis=new THREE.Vector3(0,1,0);
 const vector=p=>new THREE.Vector3(p[0],p[2],-p[1]).applyAxisAngle(axis,angle);
 const scratch=new Float32Array(field.length),touched=[];
 function unionPath(points,radii,k=blend){
  scratch.fill(-Infinity);touched.length=0;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=dx*dx+dy*dy+dz*dz,pad=Math.max(radii[i],radii[i+1])+k;
   const lo=[0,1,2].map(j=>Math.max(1,Math.floor((Math.min(a.getComponent(j),b.getComponent(j))-pad-min.getComponent(j))/step.getComponent(j))));
   const hi=[0,1,2].map(j=>Math.min(n-2,Math.ceil((Math.max(a.getComponent(j),b.getComponent(j))+pad-min.getComponent(j))/step.getComponent(j))));
   for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
    const px=min.x+x*step.x-a.x,py=min.y+y*step.y-a.y,pz=min.z+z*step.z-a.z,t=THREE.MathUtils.clamp((px*dx+py*dy+pz*dz)/(len||1),0,1);
    const value=THREE.MathUtils.lerp(radii[i],radii[i+1],t)-Math.hypot(px-dx*t,py-dy*t,pz-dz*t),index=x+y*n+z*n2;
    if(scratch[index]===-Infinity)touched.push(index);scratch[index]=Math.max(scratch[index],value);
   }
  }
  for(const i of touched){const a=field[i],b=scratch[i],h=Math.max(k-Math.abs(a-b),0)/k;field[i]=Math.max(a,b)+h*h*k*.25;}
 }
 // A broad, low foot supplies the concave fillet between the four claw roots
 // and the shank. It is unioned into the same field, so no collar edge survives.
 const foot=[new THREE.Vector3(0,r+radial-.26,0),new THREE.Vector3(0,plan.root-.16,0)];
 unionPath(foot,[Math.min(.72,axial*.85),Math.min(.46,axial*.65)],.40);
 for(const prong of plan.prongs){
  const curve=fittedProngCurve(prong),points=curve.getSpacedPoints(96).map(p=>p.applyAxisAngle(axis,angle)),radii=points.map((_,i)=>prongSectionRadius(plan,i/96));
  unionPath(points,radii);
 }
 const gallery=plan.outline.map(([x,y])=>vector([x*plan.width*.29,y*plan.length*.29,plan.galleryHeight]));gallery.push(gallery[0].clone());
 unionPath(gallery,gallery.map(()=>.22),.13);
 // Cut the lower stone's actual convex envelope out of the shared root. This
 // preserves culet clearance as more prongs meet at the same filleted foot.
 const gem=createStone(config.stone,plan.girdle),positions=gem.geometry.attributes.position,unique=new Map();
 for(let i=0;i<positions.count;i++){const p=new THREE.Vector3().fromBufferAttribute(positions,i).applyAxisAngle(axis,angle);unique.set(p.toArray().map(v=>v.toFixed(5)).join(','),p);}
 const hull=new ConvexHull().setFromPoints([...unique.values()]),planes=new Map();
 for(const face of hull.faces){const normal=face.normal,constant=face.constant;planes.set([...normal.toArray(),constant].map(v=>v.toFixed(5)).join(','),[normal.x,normal.y,normal.z,constant]);}
 const faces=[...planes.values()],bounds=new THREE.Box3().setFromPoints([...unique.values()]).expandByScalar(.12);
 for(let z=Math.max(1,Math.floor((bounds.min.z-min.z)/step.z));z<=Math.min(n-2,Math.ceil((bounds.max.z-min.z)/step.z));z++)
 for(let y=Math.max(1,Math.floor((bounds.min.y-min.y)/step.y));y<n-1&&min.y+y*step.y<plan.girdle-.3;y++)
 for(let x=Math.max(1,Math.floor((bounds.min.x-min.x)/step.x));x<=Math.min(n-2,Math.ceil((bounds.max.x-min.x)/step.x));x++){
  const wx=min.x+x*step.x,wy=min.y+y*step.y,wz=min.z+z*step.z;let distance=-Infinity;
  for(const [nx,ny,nz,d] of faces)distance=Math.max(distance,nx*wx+ny*wy+nz*wz-d);
  const index=x+y*n+z*n2;field[index]=Math.min(field[index],distance-.06);
 }
 gem.geometry.dispose();gem.material.dispose();
 mc.update();const count=mc.geometry.drawRange.count;
 if(count>=150000*3)throw new Error('Unified solitaire exceeds its surface budget');
 let geometry=new THREE.BufferGeometry();
 for(const name of ['position','normal'])geometry.setAttribute(name,new THREE.Float32BufferAttribute(mc.geometry.attributes[name].array.slice(0,count*3),3));
 geometry.scale(size.x/2,size.y/2,size.z/2);geometry.translate(...min.clone().add(max).multiplyScalar(.5).toArray());
 // Seat the upper hooks as well as the pavilion. The boolean splits contact
 // triangles at the stone facets, avoiding interpolation through the gemstone.
 const cutter=stoneContactGeometry(config.stone,plan.girdle,angle),fitted=cutStoneSeat(geometry,cutter);geometry.dispose();cutter.dispose();geometry=removeSeatSlivers(fitted);
 geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.unifiedSolitaire={resolution,filletMm:blend};
 mc.geometry.dispose();material.dispose();cachedGeometry?.dispose();cachedGeometry=geometry.clone();cachedKey=key;
 return groupFor(geometry);
}
function groupFor(geometry){const group=new THREE.Group();group.name='Single blended solitaire metal';const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({name:'Metal'}));mesh.name='Continuous band and basket';group.add(mesh);return group;}
