import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ConvexHull} from 'three/addons/math/ConvexHull.js';
import {createStone} from '../src/proceduralLayout.js';
import {settingPlan,createSetting} from '../src/proceduralSetting.js';
import {createUnifiedSolitaire} from '../src/unifiedSolitaire.js';
import {initialConfig} from '../src/designStorage.js';
import {ringDimensions} from '../src/sizing.js';
import {adjustableSettings} from '../src/settingDefinitions.js';

function stonePlanes(stone,girdle,angle){
 const gem=createStone(stone,girdle),p=gem.geometry.attributes.position,axis=new THREE.Vector3(0,1,0),unique=new Map();
 for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i).applyAxisAngle(axis,angle);unique.set(v.toArray().map(x=>x.toFixed(6)).join(','),v);}
 const planes=new ConvexHull().setFromPoints([...unique.values()]).faces.map(f=>[f.normal.clone(),f.constant]);gem.geometry.dispose();gem.material.dispose();return planes;
}
function signed(point,plane){return plane[0].dot(point)-plane[1];}
// Independent triangle/convex-solid clipping checks interiors, including cases
// where all three metal vertices lie outside but an edge passes through the gem.
function penetrates(triangle,planes){
 if(planes.some(plane=>triangle.every(v=>signed(v,plane)>=-2e-5)))return false;
 let polygon=triangle;
 for(const plane of planes){
  const output=[];
  for(let i=0;i<polygon.length;i++){
   const a=polygon[i],b=polygon[(i+1)%polygon.length],da=signed(a,plane)+2e-5,db=signed(b,plane)+2e-5;
   if(da<=0)output.push(a);
   if((da<0)!==(db<0))output.push(a.clone().lerp(b,da/(da-db)));
  }
  polygon=output;if(polygon.length<3)return false;
 }
 let area=0;for(let i=1;i<polygon.length-1;i++)area+=polygon[i].clone().sub(polygon[0]).cross(polygon[i+1].clone().sub(polygon[0])).length()/2;
 return area>1e-8;
}

test('prong triangles stay outside the stone and each upper bearing touches it',()=>{
 const cases=[...adjustableSettings.map(setting=>['Round',setting,0,setting==='4 prong']),['Oval','6 prong',90,true],['Emerald','Basket',0,false],['Pear','4 prong',0,false],['Marquise','6 prong',90,false]];
 for(const [shape,setting,orientation,unified] of cases){
  const c={...initialConfig(),band:'Rounded',setting,layout:'Solitaire',accents:'None',orientationDeg:orientation};c.stone={...c.stone,shape,widthMm:6.5,lengthMm:shape==='Round'?6.5:9,depthMm:4};
  const plan=settingPlan(c.stone,setting,c.thicknessMm,ringDimensions(c).centerRadiusMm),angle=orientation*Math.PI/180,planes=stonePlanes(c.stone,plan.girdle,angle),group=unified?createUnifiedSolitaire(c,plan):createSetting(plan,{includeStem:false});
  if(!unified)group.rotation.y=angle;group.updateMatrixWorld(true);const contacts=[];
  group.traverse(mesh=>{
   if(!mesh.isMesh)return;const p=mesh.geometry.attributes.position;
   for(let i=0;i<p.count;i+=3){
    const triangle=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(p,i+j).applyMatrix4(mesh.matrixWorld));
    assert.equal(penetrates(triangle,planes),false,`${shape}/${setting}: metal triangle enters stone`);
    for(const v of triangle)if(v.y>plan.girdle-.5&&Math.abs(Math.max(...planes.map(plane=>signed(v,plane))))<.0005)contacts.push(v);
   }
   mesh.geometry.dispose();mesh.material.dispose();
  });
  assert.ok(contacts.length>0,`${shape}/${setting}: no contact seat`);
  for(const prong of plan.prongs){
   const end=new THREE.Vector3(prong.controls[3][0],prong.controls[3][2],-prong.controls[3][1]).applyAxisAngle(new THREE.Vector3(0,1,0),angle),bearingAngle=Math.atan2(end.z,end.x);
   assert.ok(contacts.some(v=>Math.abs(Math.atan2(Math.sin(Math.atan2(v.z,v.x)-bearingAngle),Math.cos(Math.atan2(v.z,v.x)-bearingAngle)))<.22),`${shape}/${setting}: every prong must contact the stone`);
  }
 }
});
