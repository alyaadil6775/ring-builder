import * as THREE from 'three';
import {ConvexHull} from 'three/addons/math/ConvexHull.js';

const MAX_PLANES=160;
const vertexShader=`
 varying vec3 vLocalPosition;
 varying vec3 vLocalNormal;
 void main(){
  vLocalPosition=position;vLocalNormal=normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 }
`;
const fragmentShader=`
 precision highp float;
 uniform sampler2D gemEnvironment;
 uniform vec4 planes[${MAX_PLANES}];
 uniform int planeCount;
 uniform mat4 worldToGem;
 uniform mat4 gemToWorld;
 uniform float rayEpsilon;
 uniform vec3 tint;
 varying vec3 vLocalPosition;
 varying vec3 vLocalNormal;
 vec3 environment(vec3 localDirection){
  vec3 d=normalize(mat3(gemToWorld)*localDirection);
  vec2 uv=vec2(atan(d.z,d.x)*0.15915494309+0.5,asin(clamp(d.y,-1.0,1.0))*0.31830988618+0.5);
  return texture2D(gemEnvironment,uv).rgb;
 }
 float fresnel(float cosine){return 0.172+0.828*pow(1.0-clamp(cosine,0.0,1.0),5.0);}
 bool nextFacet(vec3 origin,vec3 direction,out vec3 hit,out vec3 outward){
  float closest=1.0e20;outward=vec3(0.0,1.0,0.0);
  for(int i=0;i<${MAX_PLANES};i++){
   if(i>=planeCount)break;
   vec4 p=planes[i];float denominator=dot(p.xyz,direction);
   if(denominator>0.000001){
    float distance=(p.w-dot(p.xyz,origin))/denominator;
    if(distance>rayEpsilon*0.25&&distance<closest){closest=distance;outward=p.xyz;}
   }
  }
  hit=origin+direction*closest;return closest<1.0e19;
 }
 vec3 dispersiveExit(vec3 direction,vec3 inward){
  vec3 red=refract(direction,inward,2.405);
  vec3 green=refract(direction,inward,2.420);
  vec3 blue=refract(direction,inward,2.435);
  vec3 fallback=reflect(direction,inward);
  return vec3(environment(length(red)>0.01?red:fallback).r,
              environment(length(green)>0.01?green:fallback).g,
              environment(length(blue)>0.01?blue:fallback).b);
 }
 void main(){
  vec3 cameraLocal=(worldToGem*vec4(cameraPosition,1.0)).xyz;
  vec3 incoming=normalize(vLocalPosition-cameraLocal),normal=normalize(vLocalNormal);
  if(dot(incoming,normal)>0.0)normal=-normal;
  float entryReflect=fresnel(dot(-incoming,normal));
  vec3 color=environment(reflect(incoming,normal))*entryReflect;
  vec3 direction=refract(incoming,normal,1.0/2.42);
  vec3 origin=vLocalPosition+direction*rayEpsilon*2.0;
  float energy=1.0-entryReflect;
  for(int bounce=0;bounce<6;bounce++){
   vec3 hit,faceNormal;
   if(!nextFacet(origin,direction,hit,faceNormal))break;
   vec3 transmitted=refract(direction,-faceNormal,2.42);
   if(dot(transmitted,transmitted)>0.0001){
    float reflection=fresnel(dot(direction,faceNormal));
    color+=energy*(1.0-reflection)*dispersiveExit(direction,-faceNormal);
    energy*=reflection;
   }
   direction=reflect(direction,faceNormal);
   origin=hit+direction*rayEpsilon*2.0;
   if(energy<0.005)break;
  }
  // Residual paths retain a small neutral studio contribution; the dominant
  // signal is the traced facet path, not an animated glitter texture.
  color+=energy*environment(direction)*0.12;
  gl_FragColor=vec4(color*tint,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;

// Plane intersections trace the convex stone volume. The mesh's actual table,
// crown and pavilion determine its internal reflections; no vendor SDK/assets.
export function createDiamondMaterial(mesh,environment){
 const geometry=mesh.geometry,position=geometry.attributes.position,points=[];
 for(let i=0;i<position.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(position,i));
 const hull=new ConvexHull().setFromPoints(points),planes=[];
 for(const face of hull.faces){
  if(!planes.some(p=>p.x*face.normal.x+p.y*face.normal.y+p.z*face.normal.z>0.99999&&Math.abs(p.w-face.constant)<0.0001))planes.push(new THREE.Vector4(face.normal.x,face.normal.y,face.normal.z,face.constant));
 }
 if(planes.length>MAX_PLANES||planes.length<4)return null;
 const count=planes.length;while(planes.length<MAX_PLANES)planes.push(new THREE.Vector4(0,1,0,0));
 geometry.computeBoundingBox();const diagonal=geometry.boundingBox.getSize(new THREE.Vector3()).length();
 const material=new THREE.ShaderMaterial({name:'Gem',vertexShader,fragmentShader,side:THREE.FrontSide,toneMapped:true,uniforms:{
  gemEnvironment:{value:environment},planes:{value:planes},planeCount:{value:count},
  worldToGem:{value:new THREE.Matrix4()},gemToWorld:{value:new THREE.Matrix4()},
  rayEpsilon:{value:diagonal*0.00008},tint:{value:new THREE.Color('#ffffff')},
 }});
 material.userData.diamondOptics={bounces:6,planes:count,method:'convex-facet-environment'};
 mesh.onBeforeRender=()=>{
  material.uniforms.worldToGem.value.copy(mesh.matrixWorld).invert();
  material.uniforms.gemToWorld.value.copy(mesh.matrixWorld);
 };
 return material;
}
