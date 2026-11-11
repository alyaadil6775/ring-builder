import * as THREE from 'three';
import {MeshBVH,acceleratedRaycast} from 'three-mesh-bvh';
import {cutStoneSeat} from './stoneContact.js';
import outlines from './salehMonogram.js';

// Only the isolated upper monogram. Coordinates are normalized vector outlines,
// with their original counters preserved; no label text is part of the cutter.
export function monogramShapes(){
 return outlines.map(({outer,holes})=>{
  const shape=new THREE.Shape(outer.map(([x,y])=>new THREE.Vector2(x,y)));
  shape.holes=holes.map(points=>new THREE.Path(points.map(([x,y])=>new THREE.Vector2(x,y))));
  return shape;
 });
}

export function engraveBandLogo(object,config){
 object.updateMatrixWorld(true);
 const meshes=[];object.traverse(mesh=>{if(mesh.isMesh)meshes.push(mesh);});
 const ray=new THREE.Raycaster(),direction=new THREE.Vector3(0,-1,0);ray.firstHitOnly=true;
 const width=Number(config.widthMm??3),depth=Math.min(.10,Number(config.thicknessMm??1.3)*.08);
 for(const mesh of meshes){
  const world=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  world.computeBoundingBox();
  if(world.boundingBox.min.y>-3){world.dispose();continue;}
  const probeMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  world.boundsTree=new MeshBVH(world);
  const probe=new THREE.Mesh(world,probeMaterial);probe.raycast=acceleratedRaycast;probe.updateMatrixWorld();
  let cutter;
  // Split / twisted bands can have two rails at the bottom. Fit the complete
  // mark onto one continuous inner surface, without cutting across a gap.
  for(const scale of [1,.8,.6,.4]){
   for(const centerZ of [0,-width*.28,width*.28]){
    const height=Math.min(2.5,width*.64)*scale;
    const candidate=new THREE.ExtrudeGeometry(monogramShapes(),{depth:1,bevelEnabled:false,steps:1,curveSegments:12});
    const p=candidate.attributes.position,heights=new Map();let valid=true;
    for(let i=0;i<p.count;i++){
     const x=p.getX(i)*height,z=centerZ+p.getY(i)*height,key=`${x.toFixed(6)},${z.toFixed(6)}`;
     if(!heights.has(key)){
      ray.set(new THREE.Vector3(x,0,z),direction);
      const hit=ray.intersectObject(probe,false)[0];
      if(!hit||hit.point.y>-3){valid=false;break;}
      heights.set(key,hit.point.y);
     }
     // Rotation (x,y,z) -> (x,-z,y) preserves cutter winding.
     p.setXYZ(i,x,heights.get(key)+.08-p.getZ(i)*(.08+depth),z);
    }
    if(valid){p.needsUpdate=true;candidate.computeVertexNormals();cutter=candidate;break;}
    candidate.dispose();
   }
   if(cutter)break;
  }
  if(cutter){
   const engraved=cutStoneSeat(world,cutter);
   engraved.applyMatrix4(mesh.matrixWorld.clone().invert());
   engraved.userData={...mesh.geometry.userData,engraving:{mark:'Saleh monogram',location:'inside bottom',depthMm:depth}};
   mesh.geometry.dispose();mesh.geometry=engraved;cutter.dispose();
  }
  world.dispose();probeMaterial.dispose();
  if(cutter)return true;
 }
 return false;
}
