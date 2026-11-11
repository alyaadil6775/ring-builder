import * as THREE from 'three';

// Sweep a variable section along a curve. A single rounded end replaces the
// overlapping tube/sphere joints used by the original preview components.
export function taperedSweep(curve,profile,{segments=64,sides=20,flatten=1}={}){
 const frames=curve.computeFrenetFrames(segments,false),positions=[],indices=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,p=curve.getPointAt(t),radius=profile(t);
  for(let j=0;j<=sides;j++){
   const a=j/sides*Math.PI*2;
   const point=p.clone().addScaledVector(frames.normals[i],Math.cos(a)*radius).addScaledVector(frames.binormals[i],Math.sin(a)*radius*flatten);
   positions.push(...point.toArray());
  }
 }
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
  const a=i*(sides+1)+j,b=a+sides+1;indices.push(a,a+1,b,b,a+1,b+1);
 }
 // Caps have their own center; the tip stays small but non-degenerate.
 for(const [row,reverse] of [[0,true],[segments,false]]){
  const center=positions.length/3;positions.push(...curve.getPointAt(row/segments).toArray());
  for(let j=0;j<sides;j++){
   const a=row*(sides+1)+j,b=a+1;indices.push(...(reverse?[center,b,a]:[center,a,b]));
  }
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 // Average the duplicate section seam so a highlight cannot expose the wrap.
 const normals=geometry.attributes.normal;
 for(let i=0;i<=segments;i++){
  const first=i*(sides+1),last=first+sides,n=new THREE.Vector3().fromBufferAttribute(normals,first).add(new THREE.Vector3().fromBufferAttribute(normals,last)).normalize();
  normals.setXYZ(first,n.x,n.y,n.z);normals.setXYZ(last,n.x,n.y,n.z);
 }
 geometry.userData.sectionCount=segments+1;geometry.userData.sectionSides=sides;
 return geometry;
}

export function roundedRail(points,radius=.16){
 const curve=new THREE.CurvePath();
 const corners=points.map((p,i)=>{
  const before=points[(i+points.length-1)%points.length],after=points[(i+1)%points.length];
  const trim=Math.min(radius*1.6,p.distanceTo(before)*.3,p.distanceTo(after)*.3);
  return {p,a:p.clone().add(before.clone().sub(p).normalize().multiplyScalar(trim)),b:p.clone().add(after.clone().sub(p).normalize().multiplyScalar(trim))};
 });
 for(let i=0;i<corners.length;i++){
  const c=corners[i],next=corners[(i+1)%corners.length];
  curve.add(new THREE.QuadraticBezierCurve3(c.a,c.p,c.b));curve.add(new THREE.LineCurve3(c.b,next.a));
 }
 curve.autoClose=true;
 return new THREE.TubeGeometry(curve,Math.max(128,points.length*4),radius,16,true);
}
