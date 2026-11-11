import {engraveBandLogo} from './logoEngraving';
import {createSetting} from './proceduralSetting';
import {createHeadConnection} from './headConnection';
import {sculptIntegratedShoulder} from './integratedShoulder';
import {usesUnifiedSolitaire,createUnifiedSolitaire} from './unifiedSolitaire';
import {createLayout,createStone} from './proceduralLayout';
import {createBand} from './proceduralBand';
import {createPlainBand} from './plainBand';
import {createBandAccents} from './proceduralAccents';
import {resizeMesh} from './resizeGeometry';
import {smoothBandSeams} from './bandNormals';
import {measureMetal} from './metalVolume';
import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {TrackballControls} from 'three/addons/controls/TrackballControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createGemMaterial,createJewelryEnvironment} from './gemAppearance';
import {metals} from './catalog';
import {gemChoice} from './gemstones';
import {refacetBrilliant} from './gemCut';
import {isGemMaterial} from './materials';
export function RingViewer({config,modelId,parts,onReady,onMeasured,fitToStone=false}){
 const mount=useRef(null),runtime=useRef(null),[status,setStatus]=useState('Loading preview…'),[retry,setRetry]=useState(0),[failed,setFailed]=useState(false);
 useEffect(()=>{
  const el=mount.current;let renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{setStatus('3D preview is unavailable in this browser. You can still save your selections.');setFailed(true);onReady?.(null);return;}
  setFailed(false);const scene=new THREE.Scene();scene.background=new THREE.Color('#f1eee8');
  const camera=new THREE.PerspectiveCamera(35,1,.1,300);camera.position.set(26,22,32);let needsRender=true;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;el.appendChild(renderer.domElement);
  function createControls(){
   const controls=new TrackballControls(camera,renderer.domElement);
   controls.target.set(0,2,0);controls.staticMoving=false;controls.dynamicDampingFactor=.12;
   controls.rotateSpeed=2;controls.minDistance=fitToStone?2:20;controls.maxDistance=90;
   controls.addEventListener('change',()=>{needsRender=true;});
   return controls;
  }
  let controls=createControls();
  const syncControlBounds=()=>controls.handleResize();
  renderer.domElement.addEventListener('pointerdown',syncControlBounds,true);
  const env=createJewelryEnvironment(renderer);scene.environment=env.texture;
  scene.add(new THREE.HemisphereLight(0xffffff,0x8b7860,.65));const light=new THREE.DirectionalLight(0xffffff,1.4);light.position.set(15,25,20);scene.add(light);
  const group=new THREE.Group();scene.add(group);const state={group,loaded:false,framed:false,camera,diamondEnvironment:renderer.capabilities.maxFragmentUniforms>=184?env.diamondTexture:null};runtime.current=state;
  state.api={hasModel:()=>state.loaded&&group.children.length>0,view(name){
   state.cameraView=name;
   if(name==='Inside'){
    const box=new THREE.Box3().setFromObject(group);
    controls.dispose();camera.up.set(0,0,1);controls=createControls();controls.minDistance=2;
    controls.target.set(0,box.min.y+Number(state.config?.thicknessMm??1.3),0);
    camera.position.copy(controls.target).add(new THREE.Vector3(0,7,2));controls.update();return;
   }
   const box=new THREE.Box3().setFromObject(group),sphere=box.getBoundingSphere(new THREE.Sphere()),detail=['Detail','Junction','Macro','Crown'].includes(name),distance=Math.max(fitToStone?2:['Macro','Crown'].includes(name)?6:detail?12:30,(detail?sphere.radius*(['Macro','Crown'].includes(name)?.23:.42):sphere.radius)/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))/Math.min(1,camera.aspect)*1.02);
   controls.dispose();camera.up.set(0,1,0);controls=createControls();controls.maxDistance=Math.max(90,distance*1.5);controls.target.copy(box.getCenter(new THREE.Vector3()));
   if(detail){controls.target.set(box.getCenter(new THREE.Vector3()).x,box.max.y-2,0);controls.minDistance=6;}
   const direction={Front:[0,.05,1],Top:[0,1,.001],Side:[1,.05,0],Reset:[24,18,42],Detail:[18,15,38],Junction:[0,.025,1],Macro:[18,15,38],Crown:[12,32,22]}[name]??[24,18,42];camera.position.copy(new THREE.Vector3(...direction).normalize().multiplyScalar(distance).add(controls.target));controls.update();
  },capture(){renderer.render(scene,camera);return renderer.domElement.toDataURL('image/png');}  };
  onReady?.(state.api);
  state.invalidate=()=>{needsRender=true;};
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();controls.handleResize();needsRender=true;};
  const observer=new ResizeObserver(resize);observer.observe(el);resize();renderer.setAnimationLoop(()=>{controls.update();if(needsRender){renderer.render(scene,camera);needsRender=false;}});
  const lost=event=>{event.preventDefault();state.loaded=false;onReady?.(null);setFailed(true);setStatus('The 3D preview stopped. Retry to restore it.');};renderer.domElement.addEventListener('webglcontextlost',lost);
  return()=>{runtime.current=null;onReady?.(null);observer.disconnect();renderer.setAnimationLoop(null);renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('pointerdown',syncControlBounds,true);controls.dispose();disposeGroup(group);env.dispose();renderer.dispose();renderer.domElement.remove();};
 },[retry,fitToStone]);
 useEffect(()=>{
  const state=runtime.current;if(!state)return;let cancelled=false;const {group}=state,loader=new GLTFLoader();state.config=config;state.loaded=false;onReady?.(state.api);setFailed(false);setStatus('Loading preview…');
  const slug=s=>s.toLowerCase().replaceAll(' ','-'),base=import.meta.env.BASE_URL+'models/';
  const entries=modelId?[{path:`variations/${modelId}`}]:parts??[{path:`band-${slug(config.band)}`},{path:`${config.stone.id}-${slug(config.setting)}`},{path:`${config.stone.id}-stone`}];
  if(!entries.length){disposeGroup(group);state.invalidate();setStatus('Choose a band to begin.');return()=>{cancelled=true;};}
  const unified=!modelId&&usesUnifiedSolitaire(config)&&entries.some(p=>p.id==='setting');
  Promise.allSettled(entries.map(async part=>unified&&['setting','connection'].includes(part.id)?new THREE.Group():unified&&part.id==='band'?createUnifiedSolitaire(config,part.plan):part.procedural==='stone'?createStone(part.stone,part.girdle):part.procedural==='plainBand'?createPlainBand(part):part.procedural==='band'?createBand(part):part.procedural==='headConnection'?createHeadConnection(part):part.procedural==='bandAccents'?createBandAccents(part):part.procedural==='setting'?createSetting(part.plan,{includeStem:part.includeStem??true}):part.procedural==='layout'?createLayout(part):(await loader.loadAsync(base+part.path+'.glb')).scene)).then(results=>{
   const objects=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
   if(cancelled||objects.length!==entries.length){objects.forEach(disposeGroup);if(!cancelled){setFailed(true);setStatus('The preview could not load. Retry, or keep your selections with a share link.');}return;}
   disposeGroup(group);
   objects.forEach((object,index)=>{
    const part=entries[index];if(part.heightOffset)object.position.y+=part.heightOffset;if(part.rotationY)object.rotation.y=part.rotationY;
    if(part.radiusDelta||part.thickness&&part.thickness!==1){object.updateMatrixWorld(true);object.traverse(mesh=>{if(!mesh.isMesh)return;const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];resizeMesh(mesh,part.radiusDelta??0,part.thickness??1,materials.some(m=>isGemMaterial(m.name)));});}
    if(part.widthScale)object.scale.z=part.widthScale;
    if(!part.procedural)object.traverse(mesh=>{if(mesh.isMesh&&(part.id==='band'||mesh.name.startsWith('Band')))smoothBandSeams(mesh.geometry);});
    if(part.id==='band'&&!part.procedural)object.traverse(mesh=>{if(mesh.isMesh)sculptIntegratedShoulder(mesh.geometry,config,part.plan);});
    object.traverse(mesh=>{if(!mesh.isMesh)return;const previous=Array.isArray(mesh.material)?mesh.material:[mesh.material],gem=previous.some(m=>isGemMaterial(m.name));if(gem&&!part.procedural&&(part.id!=='stone'||['Round','Oval'].includes(config.stone.shape)))refacetBrilliant(mesh);for(const m of previous)m.dispose();mesh.material=gem?createGemMaterial(mesh,gemChoice(config,part.id==='accents'?'accent':part.id==='layout'?'side':'center'),state.diamondEnvironment):new THREE.MeshStandardMaterial({name:'Metal',color:metals[config.metal],metalness:1,roughness:.17,envMapIntensity:1.05,side:THREE.DoubleSide});});if(!fitToStone&&(part.id==='band'||part.path?.startsWith('band-')))engraveBandLogo(object,config);group.add(object);
   });const shoulderStoneVolumesMm3=objects.flatMap((object,i)=>entries[i].id==='accents'?measureMetal(object,true).stoneVolumesMm3:[]),sideStoneVolumesMm3=objects.flatMap((object,i)=>entries[i].id==='layout'?measureMetal(object,true).stoneVolumesMm3:[]),accentStoneVolumesMm3=[...shoulderStoneVolumesMm3,...sideStoneVolumesMm3];onMeasured?.(config,{...measureMetal(group),accentStoneVolumesMm3,shoulderStoneVolumesMm3,sideStoneVolumesMm3});state.loaded=true;
   {
    // Adding a head to an already framed band must not crop the new crown.
    const bounds=new THREE.Box3().setFromObject(group);let outside=false;
    if(!['Detail','Junction','Macro','Crown','Inside'].includes(state.cameraView)){
     const camera=state.camera;camera.updateMatrixWorld();
     for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);if(Math.abs(p.x)>.94||Math.abs(p.y)>.94)outside=true;}
    }
    if(['Detail','Junction','Macro','Crown','Inside'].includes(state.cameraView)&&state.framed)state.api.view(state.cameraView);
    else if(fitToStone||!state.framed||outside){state.api.view('Reset');state.framed=true;}
   }
   state.invalidate();onReady?.(state.api);setStatus('');
  });return()=>{cancelled=true;};
 },[config,modelId,parts,retry]);
 return <div className="preview-shell"><div className="viewer" ref={mount} aria-label="Interactive ring preview. Drag to rotate freely in any direction and pinch to zoom."/>{status&&<div className="preview-status" role="status"><p>{status}</p>{failed&&<button onClick={()=>setRetry(n=>n+1)}>Retry preview</button>}</div>}</div>;
}
function disposeGroup(group){group.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});group.clear();}
