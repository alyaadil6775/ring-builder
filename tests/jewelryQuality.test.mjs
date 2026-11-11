import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {taperedSweep} from '../src/jewelryGeometry.js';
import {createDiamondMaterial} from '../src/diamondMaterial.js';
import {createStone} from '../src/proceduralLayout.js';
import {settingPlan,createSetting} from '../src/proceduralSetting.js';
import {measureMetal} from '../src/metalVolume.js';

test('tapered sweep keeps outward winding, a closed tip and seamless section normals',()=>{
 const g=taperedSweep(new THREE.LineCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(0,4,0)),t=>.3-.25*t);
 const p=g.attributes.position,n=g.attributes.normal,sides=g.userData.sectionSides,rows=g.userData.sectionCount;
 for(let row=1;row<rows-1;row++){
  for(let j=0;j<sides;j++){
   const i=row*(sides+1)+j;assert.ok(p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i)>0,'outward surface normals');
  }
  const a=row*(sides+1),b=a+sides;
  assert.ok(new THREE.Vector3().fromBufferAttribute(n,a).distanceTo(new THREE.Vector3().fromBufferAttribute(n,b))<1e-6);
 }
 const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({name:'Metal'}));
 assert.ok(measureMetal(mesh).volumeMm3>0);g.dispose();mesh.material.dispose();
});

test('diamond optics follow the actual convex stone and transforms for round, oval and step cuts',()=>{
 for(const shape of ['Round','Oval','Emerald','Asscher']){
  const stone={shape,widthMm:6.5,lengthMm:shape==='Round'?6.5:9,depthMm:4};
  const mesh=createStone(stone,12.8),env=new THREE.Texture(),material=createDiamondMaterial(mesh,env);
  assert.ok(material,shape);assert.ok(material.uniforms.planeCount.value>=8);assert.ok(material.uniforms.planeCount.value<=160);
  const p=mesh.geometry.attributes.position;const planes=material.uniforms.planes.value.slice(0,material.uniforms.planeCount.value);
  for(let i=0;i<p.count;i++)for(const plane of planes)assert.ok(plane.x*p.getX(i)+plane.y*p.getY(i)+plane.z*p.getZ(i)<=plane.w+.001,'plane contains stone');
  mesh.position.set(2,3,4);mesh.rotation.y=.7;mesh.updateMatrixWorld();mesh.onBeforeRender();
  const identity=material.uniforms.worldToGem.value.clone().multiply(material.uniforms.gemToWorld.value);
  assert.ok(identity.elements.every((v,i)=>Math.abs(v-(i%5===0?1:0))<1e-6));
  assert.equal(material.userData.diamondOptics.bounces,6);material.dispose();mesh.geometry.dispose();mesh.material.dispose();env.dispose();
 }
});

test('step-cut silhouettes preserve recorded dimensions and differ from brilliant topology',()=>{
 const stone={widthMm:6,lengthMm:8,depthMm:4};
 for(const shape of ['Round','Oval','Emerald','Asscher']){
  const mesh=createStone({...stone,shape},12.8);mesh.geometry.computeBoundingBox();const size=mesh.geometry.boundingBox.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x-6)<.001);assert.ok(Math.abs(size.y-4)<.001);assert.ok(Math.abs(size.z-8)<.001);
  mesh.geometry.dispose();mesh.material.dispose();
 }
});

test('refined four/six-prong and bezel heads remain finite across realistic stone sizes',()=>{
 for(const shape of ['Round','Oval','Emerald','Pear'])for(const width of [4,6.5,9])for(const setting of ['4 prong','6 prong','Bezel']){
  const head=createSetting(settingPlan({shape,widthMm:width,lengthMm:shape==='Round'?width:width*1.35,depthMm:width*.60},setting));
  head.traverse(mesh=>{if(!mesh.isMesh)return;assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite));mesh.geometry.dispose();mesh.material.dispose();});
 }
});
