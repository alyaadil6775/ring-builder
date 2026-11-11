import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {initialConfig,serializeDesign,restoreDesign} from '../src/designStorage.js';
import {adjustableSettings} from '../src/settingDefinitions.js';
import {assemblyParts} from '../src/assembly.js';
import {fitSelection,validateDesign} from '../src/designRules.js';
import {referenceModel} from '../src/referenceOptions.js';
import {headConnectionPlan,createHeadConnection} from '../src/headConnection.js';
import {createPlainBand} from '../src/plainBand.js';
import {createSetting} from '../src/proceduralSetting.js';
import {bandAnchors,createBand} from '../src/proceduralBand.js';
import {ringDimensions} from '../src/sizing.js';

const base=()=>({...initialConfig(),band:'Rounded',setting:'4 prong',accents:'None',layout:'Solitaire',showStone:true});
function dispose(group){group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}

test('all adjustable heads survive sizing, shape, orientation, band and multi-stone selection',()=>{
 for(const setting of adjustableSettings)for(const ringSize of [3,7,13])for(const shape of ['Round','Oval','Emerald','Pear'])for(const orientationDeg of [0,90])for(const band of ['Rounded','Split shank','Open','Bypass'])for(const layout of ['Solitaire','Halo','Three-stone']){
  const c=fitSelection({...base(),setting,ringSize,band,layout,orientationDeg,stone:{...base().stone,shape,widthMm:5,lengthMm:shape==='Round'?5:7,depthMm:3}});
  assert.deepEqual(validateDesign(c),[],`${setting}/${band}/${layout}/${shape}/${ringSize}`);
  assert.ok(!referenceModel(c));
  const parts=assemblyParts(c),holder=parts.find(p=>p.id==='setting'),contact=parts.find(p=>p.id==='connection');
  assert.ok(holder&&contact);assert.equal(holder.plan.setting,setting);
  const connection=headConnectionPlan(c,holder.plan,contact.footprint);
  for(const path of connection.connections){
   assert.ok(path.controls.flat().every(Number.isFinite));
   assert.ok(bandAnchors(c,path.angle).some(p=>p.distanceTo(new THREE.Vector3(...path.anchor))<1e-8),'attachment starts in an actual band rail');
   assert.ok(path.rootRadius>0&&path.tipRadius>0);
   if(connection.mode!=='cathedral')assert.deepEqual(path.target,[0,holder.plan.root,0]);
  }
 }
});

test('continuous solitaire crown preserves finger gauge and reaches the head without exterior arms',()=>{
 for(const setting of adjustableSettings.filter(s=>!['Cathedral','Peg head'].includes(s)))for(const ringSize of [3,13]){
  const c={...base(),setting,ringSize},parts=assemblyParts(c),band=createPlainBand(parts[0]),headPart=parts.find(p=>p.id==='setting'),connection=createHeadConnection(parts.find(p=>p.id==='connection'));
  assert.equal(connection.children.length,0,'band loft carries the connection');
  const p=band.children[0].geometry.attributes.position;let inner=Infinity,crown=-Infinity;
  for(let i=0;i<p.count;i++){inner=Math.min(inner,Math.hypot(p.getX(i),p.getY(i)));if(Math.abs(p.getX(i))<.001)crown=Math.max(crown,p.getY(i));}
  assert.ok(Math.abs(inner*2-ringDimensions(c).innerDiameterMm)<1e-4,'inner finger clearance remains unchanged');
  assert.ok(crown>=headPart.plan.root+.19,'crown overlaps the basket root');
  const head=createSetting(headPart.plan,{includeStem:false});
  head.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite));}});
  dispose(band);dispose(head);dispose(connection);
 }
});

test('each head has a distinct rendered form and persisted selection',()=>{
 const fingerprints=new Map();
 for(const setting of adjustableSettings){
  const c={...base(),setting};assert.equal(restoreDesign(serializeDesign(c)).setting,setting);
  const part=assemblyParts(c).find(p=>p.id==='setting'),head=createSetting(part.plan,{includeStem:part.includeStem}),p=head.children[0].geometry.attributes.position;
  const fingerprint=p.count+':'+Array.from(p.array).reduce((sum,x,i)=>sum+x*((i%17)+1),0).toFixed(4);
  // Four prong and Claw prong intentionally share the same traditional claw construction.
  if(!['4 prong','Claw prong'].includes(setting)){assert.ok(!fingerprints.has(fingerprint),`${setting} duplicates ${fingerprints.get(fingerprint)}`);fingerprints.set(fingerprint,setting);}
  dispose(head);
 }
});

test('open and bypass ends sweep continuously into the basket without separate capped links',()=>{
 for(const band of ['Open','Bypass'])for(const setting of ['4 prong','Bezel','Trellis']){
  const c={...base(),band,setting},parts=assemblyParts(c),part=parts.find(p=>p.id==='connection'),connection=createHeadConnection(part),body=createBand(parts[0]);
  assert.equal(connection.children.length,0);
  const p=body.children[0].geometry.attributes.position;let left=Infinity,right=Infinity;
  for(let i=0;i<p.count;i++){assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));const vertex=new THREE.Vector3().fromBufferAttribute(p,i);left=Math.min(left,vertex.distanceTo(new THREE.Vector3(-.12,part.plan.root,0)));right=Math.min(right,vertex.distanceTo(new THREE.Vector3(.12,part.plan.root,0)));}
  assert.ok(left<.4&&right<.4,'both swept band ends reach the basket root');dispose(body);dispose(connection);
 }
});

test('specialist fixed heads reject incompatible layouts without throwing',()=>{
 for(const setting of ['Flush','Tension-style']){
  const invalid={...base(),setting,layout:'Three-stone'};
  assert.ok(validateDesign(invalid).length);assert.deepEqual(assemblyParts(invalid),[]);
  const fitted=fitSelection(invalid);assert.equal(fitted.layout,'Solitaire');
  assert.equal(assemblyParts(fitted)[0].id,'reference');
 }
});
