import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {settingPlan} from '../src/proceduralSetting.js';
import {fittedProngCurve,prongSectionRadius} from '../src/stoneContact.js';

test('prongs rise smoothly without outward loops and retain the intended taper',()=>{
 for(const shape of ['Round','Oval','Emerald'])for(const setting of ['4 prong','6 prong','Double claw']){
  const plan=settingPlan({shape,widthMm:6.5,lengthMm:shape==='Round'?6.5:9,depthMm:4},setting);
  for(const prong of plan.prongs){
   const curve=fittedProngCurve(prong),stoneReach=Math.hypot(prong.point[0]*plan.width/2,prong.point[1]*plan.length/2);let previousRadius=Infinity,previousTangent,previousY=-Infinity;
   for(let i=0;i<=160;i++){
    const t=i/160,radius=prongSectionRadius(plan,t),tangent=curve.getTangent(t);
    assert.ok(radius<=previousRadius&&radius>0,'section never swells again toward the tip');
    const point=curve.getPoint(t);assert.ok(point.y>=previousY-1e-6,'a prong cannot double back vertically into a loop');previousY=point.y;
    assert.ok(Math.hypot(point.x,point.z)<=stoneReach+plan.radius*.9,'the stem stays compact around its stone instead of flaring into a loop');
    if(previousTangent){
     assert.ok(tangent.toArray().every(Number.isFinite),'continuous finite tangent');
    }
    previousRadius=radius;previousTangent=tangent;
   }
   assert.ok(prongSectionRadius(plan,1)<prongSectionRadius(plan,0)*.2,'fine tip ends the full-length taper');
   assert.ok(prongSectionRadius(plan,.5)>prongSectionRadius(plan,0)*.9,'most of the lower body retains its thickness');
   assert.ok(prongSectionRadius(plan,.9)<prongSectionRadius(plan,.5)*.35,'the upper section converges decisively into the tip');
   for(const knot of new Set(curve.knots??[]))if(knot>0&&knot<1)assert.ok(curve.getTangent(knot-1e-7).angleTo(curve.getTangent(knot+1e-7))<.001,'no tangent jump at a spline join');
  }
 }
});
