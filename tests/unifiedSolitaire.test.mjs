import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {initialConfig} from '../src/designStorage.js';
import {settingPlan} from '../src/proceduralSetting.js';
import {ringDimensions} from '../src/sizing.js';
import {createUnifiedSolitaire,usesUnifiedSolitaire} from '../src/unifiedSolitaire.js';

function surfaceComponents(p){
 const vertices=new Map(),parent=[];
 const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 function vertex(i){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(',');if(!vertices.has(key)){vertices.set(key,parent.length);parent.push(parent.length);}return vertices.get(key);}
 for(let i=0;i<p.count;i+=3){const a=vertex(i),b=vertex(i+1),c=vertex(i+2);parent[find(b)]=find(a);parent[find(c)]=find(a);}
 return new Set(parent.map((_,i)=>find(i))).size;
}

test('thick solitaire band, gallery and prongs form one connected surface with a preserved finger bore',()=>{
 for(const [setting,shape,size,orientationDeg] of [['4 prong','Round',7,0],['6 prong','Oval',3,90],['Rounded prong','Round',13,0]]){
  const c={...initialConfig(),band:'Rounded',layout:'Solitaire',accents:'None',setting,ringSize:size,orientationDeg};
  c.stone={...c.stone,shape,lengthMm:shape==='Oval'?9:6.5};
  const dimensions=ringDimensions(c),plan=settingPlan(c.stone,setting,c.thicknessMm,dimensions.centerRadiusMm);
  assert.ok(usesUnifiedSolitaire(c));assert.ok(plan.radius>=.28);
  const g=createUnifiedSolitaire(c,plan),mesh=g.children[0],p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal;
  assert.equal(g.children.length,1);assert.equal(surfaceComponents(p),1,'no detached basket or intersecting separate shells');
  assert.ok(p.array.every(Number.isFinite));assert.ok(n.array.every(Number.isFinite));
  let inner=Infinity;for(let i=0;i<p.count;i++)if(p.getY(i)<0)inner=Math.min(inner,Math.hypot(p.getX(i),p.getY(i)));
  assert.ok(Math.abs(inner*2-dimensions.innerDiameterMm)<.08,'surface extraction preserves the bore within 0.08 mm');
  mesh.updateMatrixWorld();mesh.material.side=THREE.DoubleSide;
  const hits=new THREE.Raycaster(new THREE.Vector3(0,plan.bottom,0),new THREE.Vector3(0,-1,0)).intersectObject(mesh);
  assert.ok(hits.length&&hits[0].distance>.02&&hits[0].distance<1,'the shared foot has clearance below the culet');
  const clone=createUnifiedSolitaire(c,plan);assert.notEqual(mesh.geometry,clone.children[0].geometry);assert.equal(clone.children[0].geometry.attributes.position.count,p.count);
  for(const group of [g,clone]){group.children[0].geometry.dispose();group.children[0].material.dispose();}
 }
});

test('protected pointed cuts and specialty constructions keep their dedicated geometry',()=>{
 const c={...initialConfig(),band:'Rounded',setting:'4 prong',layout:'Solitaire',accents:'None'};
 for(const shape of ['Pear','Marquise','Princess','Heart','Trillion'])assert.equal(usesUnifiedSolitaire({...c,stone:{...c.stone,shape}}),false);
 for(const change of [{setting:'Bezel'},{setting:'Cathedral'},{setting:'Double claw'},{setting:'Eight prong'},{band:'Split shank'},{accents:'Pave'},{layout:'Halo'}])assert.equal(usesUnifiedSolitaire({...c,...change}),false);
});
