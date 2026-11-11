import * as THREE from 'three';
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js';
import {Brush,Evaluator,SUBTRACTION} from 'three-bvh-csg';
import {createStone} from './proceduralLayout.js';
import {smoothProngPath,boundedProngPath} from './prongPath.js';

// Build the cutter from the same physical facet vertices as the displayed gem.
// No scale padding: matching seat faces meet the stone exactly.
export function stoneContactGeometry(stone,girdle,rotation=0){
 const gem=createStone(stone,girdle),p=gem.geometry.attributes.position,points=new Map(),axis=new THREE.Vector3(0,1,0);
 for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyAxisAngle(axis,rotation);points.set(v.toArray().map(x=>x.toFixed(6)).join(','),v);}
 const geometry=new ConvexGeometry([...points.values()]);gem.geometry.dispose();gem.material.dispose();return geometry;
}

export function cutStoneSeat(geometry,cutter){
 geometry.computeBoundingBox();if(!cutter.boundingBox)cutter.computeBoundingBox();
 if(!geometry.boundingBox.intersectsBox(cutter.boundingBox))return geometry.clone();
 const a=new Brush(geometry),b=new Brush(cutter.clone());a.updateMatrixWorld();b.updateMatrixWorld();
 const evaluator=new Evaluator();evaluator.attributes=['position','normal'];evaluator.useGroups=false;
 const result=evaluator.evaluate(a,b,SUBTRACTION),fitted=result.geometry;
 // CSG can allocate capacity beyond drawRange; keep only active triangles.
 const packed=new THREE.BufferGeometry(),count=fitted.drawRange.count,index=fitted.index;
 for(const name of ['position','normal']){
  const source=fitted.attributes[name],values=[];
  for(let i=0;i<count;i++){const j=index?index.getX(fitted.drawRange.start+i):fitted.drawRange.start+i;values.push(source.getX(j),source.getY(j),source.getZ(j));}
  packed.setAttribute(name,new THREE.Float32BufferAttribute(values,3));
 }
 packed.computeBoundingBox();packed.computeBoundingSphere();
 fitted.dispose();a.disposeCacheData();b.disposeCacheData();b.geometry.dispose();a.material.dispose();b.material.dispose();
 return packed;
}

const pathCache=new Map();
export function seatHookTips(prongs,stone,girdle,radius,definition){
 if(definition.bezel)return;
 const key=JSON.stringify([stone.shape,stone.widthMm,stone.lengthMm,stone.depthMm,girdle,radius,definition,prongs.map(p=>p.controls)]),cached=pathCache.get(key);
 if(cached){prongs.forEach((p,i)=>{p.controls=cached[i].controls.map(v=>[...v]);p.pathControls=cached[i].pathControls.map(v=>[...v]);});return;}
 const cutter=stoneContactGeometry(stone,girdle),p=cutter.attributes.position,n=cutter.attributes.normal;
 const planes=[];for(let i=0;i<p.count;i+=3)planes.push([n.getX(i),n.getY(i),n.getZ(i),n.getX(i)*p.getX(i)+n.getY(i)*p.getY(i)+n.getZ(i)*p.getZ(i)]);
 for(const [index,prong] of prongs.entries()){
  const tip=prong.controls[3],x=tip[0],z=-tip[1];let top=Infinity,topNormalY=1;
  for(let i=0;i<p.count;i+=3){
   const ny=n.getY(i);if(ny<.05)continue;
   const d=n.getX(i)*p.getX(i)+ny*p.getY(i)+n.getZ(i)*p.getZ(i),height=(d-n.getX(i)*x-n.getZ(i)*z)/ny;
   if(height<top){top=height;topNormalY=ny;}
  }
  const endRadius=prongSectionRadius({radius,definition},1);
  tip[2]=top+endRadius*.45/topNormalY;
  prong.pathControls=boundedProngPath(prong,stone,girdle,radius,definition,planes,t=>prongSectionRadius({radius,definition},t),index);

 }
 cutter.dispose();
 if(pathCache.size>=256)pathCache.delete(pathCache.keys().next().value);
 pathCache.set(key,prongs.map(p=>({controls:p.controls.map(v=>[...v]),pathControls:p.pathControls.map(v=>[...v])})));
}

export function prongSectionRadius(plan,t){
 const end=plan.definition.tip==='round'?.70:plan.definition.tip==='claw'?.24:.38,u=THREE.MathUtils.clamp(t,0,1);
 // One C2-continuous profile: a gentle body taper followed by a faster crown
 // taper. There is no piecewise join to expose as a shoulder or knuckle.
 const smooth=x=>x*x*x*(x*(x*6-15)+10),taper=.16*smooth(u)+.84*smooth(u*u*u);
 return plan.radius*THREE.MathUtils.lerp(plan.definition.base??1.45,end,taper);
}
export function fittedProngCurve(prong){if(prong.pathControls)return smoothProngPath(prong.pathControls);return new THREE.CubicBezierCurve3(...prong.controls.map(v=>new THREE.Vector3(v[0],v[2],-v[1])));}

// Surface extraction/boolean splitting can leave sub-pixel detached tip crumbs.
// Discard only tiny components; a detached structural component remains an error.
export function removeSeatSlivers(geometry){
 const p=geometry.attributes.position,vertices=new Map(),parent=[],ids=[];
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(',');
  if(!vertices.has(key)){vertices.set(key,parent.length);parent.push(parent.length);}ids.push(vertices.get(key));
  if(i%3===2){const a=ids[i-2];parent[find(ids[i-1])]=find(a);parent[find(ids[i])]=find(a);}
 }
 const counts=new Map();for(let i=0;i<p.count;i+=3){const root=find(ids[i]);counts.set(root,(counts.get(root)??0)+3);}
 const largest=[...counts].sort((a,b)=>b[1]-a[1])[0];if(counts.size<=1)return geometry;
 const removed=p.count-largest[1];if(removed>p.count*.005)throw new Error('Detached seat components: '+JSON.stringify([...counts.values()]));
 const fitted=new THREE.BufferGeometry();
 for(const name of ['position','normal']){const source=geometry.attributes[name],values=[];for(let i=0;i<p.count;i+=3)if(find(ids[i])===largest[0])for(let j=i;j<i+3;j++)values.push(source.getX(j),source.getY(j),source.getZ(j));fitted.setAttribute(name,new THREE.Float32BufferAttribute(values,3));}
 fitted.userData.seatSliversRemoved=removed/3;geometry.dispose();return fitted;
}
