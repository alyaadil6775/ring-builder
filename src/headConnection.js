import * as THREE from 'three';
import {bandAnchors,bandRails,mergeMetal} from './proceduralBand.js';
import {ringDimensions} from './sizing.js';
import {taperedSweep} from './jewelryGeometry.js';
import {usesIntegratedBand} from './integratedShoulder.js';

// Attachment points are derived from the same contour/rail definitions as the
// rendered head and band. These are deliberate overlapping metal contacts;
// manufacturing still requires a fused solid and appropriate alloy dimensions.
export function headConnectionPlan(config,plan,footprint){
 const r=ringDimensions(config).centerRadiusMm,angle=Number(config.orientationDeg??0)*Math.PI/180;
 const gallery=plan.outline.map(([x,y])=>new THREE.Vector3(x*plan.width*.29,plan.galleryHeight,-y*plan.length*.29).applyAxisAngle(new THREE.Vector3(0,1,0),angle));
 const mode=config.setting==='Peg head'?'saddle':config.setting==='Cathedral'?'cathedral':'integrated',multi=['Three-stone','Five-stone','Graduated'].includes(config.layout),connections=[];
 for(const sign of [-1,1]){
  const target=mode!=='cathedral'?new THREE.Vector3(0,plan.root,0):gallery.reduce((best,p)=>sign*p.x>sign*best.x?p:best,gallery[0]).clone();
  // With side stones, the center shoulders stay underneath the center head;
  // the satellites have separate rail-to-stem contacts and must remain clear.
  const offset=multi?.65:1.65;
  const requested=mode!=='cathedral'?.12:Math.asin(Math.min(.80,(Math.abs(target.x)+offset)/r));
  const a=sign*Math.max(mode!=='cathedral'?.12:.34,requested);
  const anchors=bandAnchors(config,a),rails=bandRails(config,a);
  anchors.forEach((anchor,index)=>{
   const rail=rails[Math.min(index,rails.length-1)],rootRadius=Math.min(.66,rail.radialHalf*.88,rail.axialHalf*.80),tipRadius=mode==='cathedral'?Math.min(.27,plan.radius*1.08):Math.min(.5,rootRadius);
   const tangent=new THREE.Vector3(-sign*Math.cos(a),Math.sin(Math.abs(a)),0);
   const c1=anchor.clone().addScaledVector(tangent,Math.min(1.4,anchor.distanceTo(target)*.48));
   const c2=target.clone().add(new THREE.Vector3(sign*Math.min(.85,Math.abs(anchor.x-target.x)*.38),-.08,0));
   if(mode!=='cathedral'){c1.copy(anchor).lerp(target,.33);c1.y+=.12;c2.copy(anchor).lerp(target,.72);c2.y+=.12;}
   connections.push({side:sign,rail:index,angle:a,anchor:anchor.toArray(),target:target.toArray(),controls:[anchor,c1,c2,target].map(p=>p.toArray()),rootRadius,tipRadius});
  });
 }
 return {mode,connections,mergedIntoBand:mode==='integrated'&&usesIntegratedBand(config),centerStem:mode==='saddle',multiStone:multi};
}

export function createHeadConnection({config,plan,footprint}){
 const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({name:'Metal'}),attachment=headConnectionPlan(config,plan,footprint);
 group.name=attachment.mode==='cathedral'?'Joined cathedral shoulders':'Smooth integrated saddle';
 for(const contact of attachment.mergedIntoBand?[]:attachment.connections){
  const curve=new THREE.CubicBezierCurve3(...contact.controls.map(p=>new THREE.Vector3(...p)));
  const radius=t=>THREE.MathUtils.lerp(contact.rootRadius,contact.tipRadius,THREE.MathUtils.smoothstep(t,0,1));
  const mesh=new THREE.Mesh(taperedSweep(curve,radius,{segments:64,sides:24,flatten:.92}),material);mesh.name='Connected '+(contact.side<0?'left':'right')+' shoulder';group.add(mesh);
 }
 mergeMetal(group,material);group.userData.attachment=attachment;return group;
}
