import * as THREE from 'three';
import {NURBSCurve} from 'three/addons/curves/NURBSCurve.js';

export function smoothProngPath(points){
 const knots=[0,0,0,0],spans=points.length-3;
 for(let i=1;i<spans;i++)knots.push(i/spans);knots.push(1,1,1,1);
 return new NURBSCurve(3,knots,points.map(p=>new THREE.Vector4(...p,1)));
}

// Build within the stone's meridian instead of pushing global handles outward.
// Monotone height and the convex hull of these controls prevent hanging loops.
export function boundedProngPath(prong,stone,girdle,radius,definition,planes,sectionRadius,index){
 const start=new THREE.Vector3(prong.controls[0][0],prong.controls[0][2],-prong.controls[0][1]),end=new THREE.Vector3(prong.controls[3][0],prong.controls[3][2],-prong.controls[3][1]);
 const points=[],count=28,rootY=start.y,startR=Math.hypot(start.x,start.z),baseAngle=Math.atan2(end.z/(stone.lengthMm/2),end.x/(stone.widthMm/2)),bottom=girdle-stone.depthMm*.78;
 const smooth=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*x*(x*(x*6-15)+10);};
 for(let j=0;j<=count;j++){
  const t=j/count,y=THREE.MathUtils.lerp(rootY,end.y,t),twist=definition.construction==='trellis'?(index%2?1:-1)*.9*(1-smooth(t/.72)):0;
  const direction=new THREE.Vector3(Math.cos(baseAngle+twist)*stone.widthMm/2,0,Math.sin(baseAngle+twist)*stone.lengthMm/2).normalize();
  let boundary=Infinity;
  for(const [nx,ny,nz,d] of planes){const outward=nx*direction.x+nz*direction.z;if(outward>.025)boundary=Math.min(boundary,(d-ny*y)/outward);}
  boundary=Math.max(0,boundary);
  const section=sectionRadius(t),bearing=1-smooth((t-.80)/.20),offset=section*.55*bearing*smooth((y-bottom+.30)/.65);
  let reach=boundary+offset;
  if(definition.construction==='post'||definition.construction==='trellis')reach=Math.max(reach,THREE.MathUtils.lerp(startR,Math.hypot(end.x,end.z),smooth(t)));
  else reach=THREE.MathUtils.lerp(THREE.MathUtils.lerp(startR,Math.hypot(end.x,end.z),t),reach,smooth(t/.65));
  points.push(direction.multiplyScalar(reach).setY(y).toArray());
 }
 if(definition.construction!=='trellis')points[0]=start.toArray();
 points[count]=end.toArray();return points;
}
