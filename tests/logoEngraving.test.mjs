import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPlainBand} from '../src/plainBand.js';
import {createBand} from '../src/proceduralBand.js';
import {engraveBandLogo} from '../src/logoEngraving.js';

function volume(g){const p=g.attributes.position,idx=g.index;let v=0;const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<(idx?.count??p.count);i+=3){a.fromBufferAttribute(p,idx?idx.getX(i):i);b.fromBufferAttribute(p,idx?idx.getX(i+1):i+1);c.fromBufferAttribute(p,idx?idx.getX(i+2):i+2);v+=a.dot(b.cross(c))/6;}return Math.abs(v);}
for(const band of ['Rounded','Split shank','Twisted','Rope','Open'])test(`${band}: logo removes metal only at the inner bottom`,()=>{
 const config={band,widthMm:2.1,thicknessMm:1.3,ringSize:7,setting:null};
 const group=band==='Rounded'?createPlainBand({config}):createBand({config});
 const before=group.children[0].geometry.clone(),oldVolume=volume(before);
 assert.equal(engraveBandLogo(group,config),true);
 const after=group.children[0].geometry,removed=oldVolume-volume(after);
 assert.ok(removed>.00001&&removed<.5,`shallow recessed cut, removed ${removed} mm3`);
 const p=after.attributes.position;for(const n of p.array)assert.ok(Number.isFinite(n));
 // Upper-band vertices remain present exactly: no accidental lettering/cuts elsewhere.
 const keys=new Set();for(let i=0;i<p.count;i++)keys.add([p.getX(i),p.getY(i),p.getZ(i)].join(','));
 const q=before.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>0)assert.ok(keys.has([q.getX(i),q.getY(i),q.getZ(i)].join(',')));
 before.dispose();after.dispose();group.children[0].material.dispose();
});
