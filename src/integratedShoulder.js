import * as THREE from 'three';
import {accentCompatibleBands} from './options.js';
import {adjustableSettings} from './settingDefinitions.js';
import {ringDimensions} from './sizing.js';

export function usesGrownOpenBand(config){return ['Open','Bypass'].includes(config.band)&&adjustableSettings.includes(config.setting)&&!['Cathedral','Peg head'].includes(config.setting);}
export function usesIntegratedBand(config){return (accentCompatibleBands.includes(config.band)||usesGrownOpenBand(config))&&adjustableSettings.includes(config.setting)&&!['Cathedral','Peg head'].includes(config.setting);}

// Grow the outer crown of the existing band into a shallow saddle. The inner
// finger surface is unchanged. This is a continuous loft, not a pair of posts
// placed on top of the band; the tangent fades to zero at the shoulder ends.
export function sculptIntegratedShoulder(geometry,config,plan){
 if(!plan||!usesIntegratedBand(config))return false;
 const r=ringDimensions(config).centerRadiusMm,half=config.thicknessMm/2;
 const rise=Math.max(0,plan.root+.20-(r+half)),span=Math.max(.18,Math.min(.32,1.9/r));
 const p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),radius=Math.hypot(x,y),angle=Math.atan2(x,y);
  const outer=THREE.MathUtils.clamp((radius-r)/half,0,1);
  if(!outer||Math.abs(angle)>span*2)continue;
  const bulge=rise*Math.exp(-Math.pow(angle/span,4))*outer*outer;
  p.setXY(i,x*(radius+bulge)/radius,y*(radius+bulge)/radius);
 }
 p.needsUpdate=true;geometry.computeVertexNormals();
 // Reconcile duplicate wrap vertices after the loft so polished highlights
 // do not reveal the original UV seam at the crown or around the section.
 const normals=geometry.attributes.normal,buckets=new Map();
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',');
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);
 }
 for(const indices of buckets.values())if(indices.length>1){const normal=new THREE.Vector3();for(const i of indices)normal.add(new THREE.Vector3().fromBufferAttribute(normals,i));normal.normalize();for(const i of indices)normals.setXYZ(i,normal.x,normal.y,normal.z);}
 geometry.computeBoundingBox();geometry.computeBoundingSphere();geometry.userData.integratedShoulder={rise,span,root:plan.root};return true;
}
