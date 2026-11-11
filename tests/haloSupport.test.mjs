import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {initialConfig} from '../src/designStorage.js';
import {assemblyParts} from '../src/assembly.js';
import {createLayout} from '../src/proceduralLayout.js';
import {stoneContactGeometry} from '../src/stoneContact.js';

test('halo rows attach to basket galleries without vertical shank stilts',()=>{
 for(const layout of ['Halo','Double halo','Hidden halo'])for(const shape of ['Round','Oval','Emerald'])for(const band of ['Rounded','Split shank']){
  const c={...initialConfig(),band,setting:'4 prong',layout,accents:'None',orientationDeg:shape==='Oval'?90:0};c.stone={...c.stone,shape,lengthMm:shape==='Round'?6.5:9};
  const part=assemblyParts(c).find(p=>p.id==='layout'),g=createLayout(part),contacts=g.userData.haloConnections;
  assert.equal(contacts.length,layout==='Double halo'?8:4);
  for(const contact of contacts){
   assert.ok(contact.root[1]>=Math.min(part.plan.galleryHeight,part.plan.girdle-.75)-1e-6,'root belongs to a head gallery rather than the shank');
   assert.ok(Math.abs(contact.target[1]-contact.root[1])<1,'a short gallery bridge replaces the tall vertical post');
   let distance=Infinity;g.traverse(mesh=>{if(mesh.isMesh&&mesh.material.name==='Metal'){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)distance=Math.min(distance,new THREE.Vector3().fromBufferAttribute(p,i).distanceTo(new THREE.Vector3(...contact.root)));}});
   assert.ok(distance<1e-5,'bridge root exists in the rendered metal');
  }
  g.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));o.geometry.dispose();o.material.dispose();}});
 }
});

test('hidden halo gems stay below the actual brilliant and step-cut pavilion',()=>{
 for(const shape of ['Round','Oval','Emerald','Asscher']){
  const c={...initialConfig(),band:'Rounded',setting:'4 prong',layout:'Hidden halo',accents:'None',orientationDeg:shape==='Oval'?90:0};c.stone={...c.stone,shape,lengthMm:['Round','Asscher'].includes(shape)?6.5:9};
  const part=assemblyParts(c).find(p=>p.id==='layout'),g=createLayout(part),cutter=stoneContactGeometry(part.plan.stone,part.plan.girdle,Number(c.orientationDeg)*Math.PI/180),p=cutter.attributes.position,n=cutter.attributes.normal;
  let gems=0;g.updateMatrixWorld(true);
  g.traverse(mesh=>{if(mesh.isMesh&&mesh.material.name==='Gem'){
   gems++;const vertices=mesh.geometry.attributes.position;
   for(let j=0;j<vertices.count;j++){
    const v=new THREE.Vector3().fromBufferAttribute(vertices,j).applyMatrix4(mesh.matrixWorld);let bottom=-Infinity;
    for(let i=0;i<p.count;i+=3)if(n.getY(i)<-.03){const d=n.getX(i)*p.getX(i)+n.getY(i)*p.getY(i)+n.getZ(i)*p.getZ(i);bottom=Math.max(bottom,(d-n.getX(i)*v.x-n.getZ(i)*v.z)/n.getY(i));}
    assert.ok(v.y<bottom-1e-5,shape+' hidden halo clears its pavilion');
   }
  }});
  assert.ok(gems>=8);cutter.dispose();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
 }
});
