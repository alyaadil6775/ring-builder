import {StonePicker} from './StonePicker';
import {primaryChoices,settingStyles,referenceModel} from './referenceOptions';
import {adjustableSettings,connectionLabel} from './settingDefinitions';
import {gemTypes,gemChoice,gemLabel,isDefaultGem} from './gemstones';
import {sideStoneShapes,sideStoneLayouts} from './layoutStones';
import {isGold,metalLabel} from './alloys';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {RingViewer} from './BlenderRingViewer';
import {stones,metals} from './catalog';
import {bandStyles,accentStyles,layoutStyles,assemblyParts,accentCompatibleBands,settingCompatibleBands,supportedAccents,proceduralBands} from './assembly';
import {fitSelection,validateDesign,layoutFootprint} from './designRules';
import {ringDimensions,withUSRingSize} from './sizing';
import {priceDesign} from './pricing';
import {initialConfig,readInitial,readSaved,saveNamed,restoreDesign,serializeDesign,encodeDesign,DRAFT_KEY,SAVED_KEY} from './designStorage';
import {downloadFile,designSpecification,specificationHTML} from './designExport';
const steps=['Band & size','Metal','Accents','Layout','Setting & stone'];
const money=(n,currency)=>new Intl.NumberFormat('en-US',{style:'currency',currency,maximumFractionDigits:2}).format(n);
export function RingBuilder(){
 const [measurement,setMeasurement]=useState(null);
 const [expandedChoices,setExpandedChoices]=useState({});
 const onMeasured=useCallback((config,result)=>setMeasurement({config,...result}),[]);
 const [initial]=useState(()=>{try{return readInitial(window.localStorage,window.location.href);}catch{return {config:initialConfig(),message:'Browser storage is unavailable.'};}});
 const [config,setConfig]=useState(()=>withUSRingSize(initial.config)),[step,setStep]=useState(0),[message,setMessage]=useState(initial.message),[name,setName]=useState('My ring'),[share,setShare]=useState(''),[previewReady,setPreviewReady]=useState(false);
 const [saved,setSaved]=useState(()=>{try{return readSaved(window.localStorage);}catch{return [];}}),viewer=useRef(null),exportDialog=useRef(null);
 const onViewerReady=useCallback(api=>{viewer.current=api;setPreviewReady(!!api?.hasModel());},[]);
 const sceneConfig=useMemo(()=>({...config}),[config.band,config.widthMm,config.thicknessMm,config.metal,config.accents,config.layout,config.sideStoneShape,config.centerGemType,config.centerGemColor,config.sideGemType,config.sideGemColor,config.accentGemType,config.accentGemColor,config.setting,config.stone,config.showStone,config.ringSystem,config.ringSize,config.orientationDeg]);
 const parts=useMemo(()=>assemblyParts(sceneConfig),[sceneConfig]),errors=validateDesign(config),dimensions=ringDimensions(config),quote=priceDesign(config,measurement?.config===sceneConfig?measurement:null),footprint=layoutFootprint(config);
 const fitted=!!config.accents&&config.accents!=='None'&&accentCompatibleBands.includes(config.band),sculptural=!!config.band&&!settingCompatibleBands.includes(config.band);
 useEffect(()=>setShare(''),[config]);
 useEffect(()=>{
  if(message!=='Previous draft restored.')return;
  const timer=setTimeout(()=>setMessage(current=>current==='Previous draft restored.'?'':current),3000);
  return()=>clearTimeout(timer);
 },[message]);
 useEffect(()=>{const timer=setTimeout(()=>{try{window.localStorage.setItem(DRAFT_KEY,JSON.stringify(serializeDesign(config)));}catch{setMessage('Draft could not be saved in this browser. Use a share link or screenshot to keep a copy.');}},250);return()=>clearTimeout(timer);},[config]);
 useEffect(()=>{const url=new URL(window.location.href);if(url.searchParams.has('design')){url.searchParams.delete('design');window.history.replaceState(null,'',url);}},[]);
 function apply(patch){
  const requested={...config,...patch},next=fitSelection(requested),issues=validateDesign(next);
  if(issues.length){setMessage(issues.join(' '));return false;}
  if((patch.metal&&patch.metal!==config.metal)||(patch.karat&&patch.karat!==config.karat))next.pricing={...next.pricing,densityGPerCm3:null,metalPerGram:null,settingMetalGrams:null,platingFee:null};
  setConfig(next);setShare('');setMessage(requested.accents!=='None'&&next.accents==='None'?'The previous accent does not fit these shoulders or this layout; choose a supported accent.':'');return true;
 }
 const candidateAllowed=patch=>validateDesign(fitSelection({...config,...patch})).length===0;
 function choiceButtons(key,values){return <div className="choices">{values.map(value=>{const disabled=key==='accents'&&value!=='None'&&(!supportedAccents(config.band).includes(value)||!footprint.shoulderAvailable)||!candidateAllowed({[key]:value});return <button type="button" key={value} disabled={disabled} title={disabled?'This accent or layout requires a different seat or more space.':undefined} aria-pressed={config[key]===value} onClick={()=>apply({[key]:value})}>{value}</button>;})}</div>;}
 function choices(key,values){
  const primary=primaryChoices[key];if(!primary)return choiceButtons(key,values);
  const more=values.filter(v=>!primary.includes(v)),expanded=expandedChoices[key]??more.includes(config[key]);
  return <>{choiceButtons(key,primary)}{more.length>0&&<div className="more-choices" key={key}>
   <div id={`more-choices-${key}`} hidden={!expanded}>{choiceButtons(key,more)}</div>
   <button type="button" className="more-choices-toggle" aria-expanded={expanded} aria-controls={`more-choices-${key}`} onClick={()=>setExpandedChoices(current=>({...current,[key]:!expanded}))}>
    <span aria-hidden="true">{expanded?'▴':'▾'}</span> {expanded?'See less':`Try more · ${more.length} designs${more.includes(config[key])?' · '+config[key]:''}`}
   </button>
  </div>}</>;
 }
 function save(){try{saveNamed(window.localStorage,config,name,crypto.randomUUID());setSaved(readSaved(window.localStorage));setMessage('Design saved in this browser.');}catch{setMessage('Could not save locally. Use a share link or screenshot to keep a copy.');}}
 function restore(entry){try{const c=withUSRingSize(restoreDesign(entry.design));setConfig(c);setName(entry.name);setStep(c.setting?4:0);setShare('');setMessage('Saved design restored.');exportDialog.current?.close();}catch(e){setMessage(e.message);}}
 function remove(id){try{const next=saved.filter(x=>x.id!==id);window.localStorage.setItem(SAVED_KEY,JSON.stringify(next));setSaved(next);}catch{setMessage('Could not remove this saved design.');}}
 async function shareDesign(){const url=new URL(window.location.href);url.searchParams.set('design',encodeDesign(config));setShare(url.href);try{await navigator.clipboard.writeText(url.href);setMessage('Share link copied. It includes selections, notes and pricing inputs.');}catch{setMessage('Copy the share link below.');}}

 const ready=[!!config.band,true,!!config.accents,!!config.layout,!!config.setting][step];
 return <main className="ring-builder">
  <header><span>DUKAAN / DESIGN STUDIO</span><h1>Build it, piece by piece.</h1><a href={import.meta.env.BASE_URL+"#/references"}>Design references</a><a href={import.meta.env.BASE_URL+"#/quality"}>Model workshop</a><button className="export-open" onClick={()=>exportDialog.current.showModal()}>Save / export</button></header>
  <nav className="builder-steps" aria-label="Ring design steps">{steps.map((label,i)=><button key={label} aria-current={step===i?'step':undefined} disabled={i>step&&(!config.band||i>1&&!config.accents||i>3&&!config.layout||sculptural)} onClick={()=>setStep(i)}><span>{i+1}</span>{label}</button>)}</nav>
  {message&&<p role="status" className="fit-note">{message}</p>}{errors.length>0&&<div role="alert" className="fit-note">{errors.join(' ')}</div>}
  <section className="workspace builder-workspace"><div className="preview-dock">
   <RingViewer config={sceneConfig} parts={parts} onReady={onViewerReady} onMeasured={onMeasured}/>
   <div className="view-controls" aria-label="Preview views">{['Front','Top','Side','Reset'].map(view=><button key={view} disabled={!previewReady} onClick={()=>viewer.current?.view(view)}>{view}</button>)}</div>
  </div><aside><span className="step-count">STEP {step+1} OF 5</span><h2>{steps[step]}</h2>{config.setting&&<p className="head-connection-note">{referenceModel(config)?'Fixed reference ring: its band, fit and connection are not adjustable.':connectionLabel(config.setting)}</p>}
   {step===0&&<>{choices('band',bandStyles)}<label>Ring size<select value={config.ringSize} onChange={e=>apply({ringSystem:'US',ringSize:Number(e.target.value)})}>{Array.from({length:41},(_,i)=>3+i*.25).map(size=><option key={size}>{size}</option>)}</select></label>{config.band&&<><label>{proceduralBands.includes(config.band)?'Base width':'Width'} · {config.widthMm.toFixed(1)} mm<input type="range" disabled={fitted} min="1.5" max="5" step="0.1" value={config.widthMm} onChange={e=>apply({widthMm:Number(e.target.value)})}/></label><label>{proceduralBands.includes(config.band)?'Base thickness':'Thickness'} · {config.thicknessMm.toFixed(1)} mm<input type="range" disabled={fitted} min="1" max="2" step="0.1" value={config.thicknessMm} onChange={e=>apply({thicknessMm:Number(e.target.value)})}/></label></>}{fitted&&<small>Accents use matched seat dimensions. Select None in Accents to change width and thickness.</small>}{config.band==='Split shank'&&<small>Split shoulders merge into a solid lower shank.</small>}{['Open','Bypass'].includes(config.band)&&<small>The center basket joins the open shoulders when a setting is selected.</small>}{sculptural&&<p className="fit-note">This sculptural band is a preview. Select a fitted profile to add holders and layouts.</p>}</>}
   {step===1&&<>{choices('metal',Object.keys(metals))}{isGold(config.metal)&&<label>Gold karat<select value={config.karat} onChange={e=>apply({karat:Number(e.target.value)})}>{[10,14,18].map(k=><option key={k} value={k}>{k}k · {({10:417,14:585,18:750})[k]} fineness</option>)}</select></label>}{!isGold(config.metal)&&<p>{metalLabel(config)}</p>}</>}
   {step===2&&<>{choices('accents',accentStyles)}{config.accents&&config.accents!=='None'&&<GemOptions config={config} scope="accent" label="Accent stones" apply={apply}/>}{!footprint.shoulderAvailable&&<p className="fit-note">This layout reserves the shoulder area. Accents are unavailable at this size.</p>}{proceduralBands.includes(config.band)&&<small>These shoulders support {supportedAccents(config.band).filter(a=>a!=='None').join(', ')}. Other styles require wider continuous setting rails.</small>}</>}
   {step===3&&<>{choices('layout',layoutStyles)}{config.layout&&config.layout!=='Solitaire'&&<GemOptions config={config} scope="side" label={sideStoneLayouts.includes(config.layout)?'Side stones':'Halo stones'} apply={apply}/>}{sideStoneLayouts.includes(config.layout)&&<><label>Side stone shape<select value={config.sideStoneShape??'Round'} onChange={e=>apply({sideStoneShape:e.target.value})}>{sideStoneShapes.map(shape=><option key={shape} disabled={!candidateAllowed({sideStoneShape:shape})}>{shape}</option>)}</select></label></>}</>}
   {step===4&&<>{choices('setting',settingStyles)}<GemOptions config={config} scope="center" label="Center gemstone" apply={apply}/><StonePicker config={config} allowed={candidateAllowed} onSelect={patch=>apply({...patch,layout:referenceModel(config)?'Solitaire':config.layout,setting:adjustableSettings.includes(config.setting)?config.setting:'4 prong'})}/><details><summary>Preview templates</summary><label>Shape & size template<select value={config.stone.id} onChange={e=>apply({stone:stones.find(s=>s.id===e.target.value),centerGemType:'Diamond',centerGemColor:'Colorless',stonePriceCurrency:null})}>{stones.map(s=><option key={s.id} value={s.id} disabled={!candidateAllowed({stone:s})}>{s.shape} · {s.lengthMm} × {s.widthMm} mm{isDefaultGem(config)?' · '+s.carat+' ct':''}</option>)}</select></label></details><label>Orientation<select value={config.orientationDeg} onChange={e=>apply({orientationDeg:Number(e.target.value)})}><option value={0} disabled={!candidateAllowed({orientationDeg:0})}>North / south</option><option value={90} disabled={!candidateAllowed({orientationDeg:90})}>East / west</option></select></label><label className="check"><input type="checkbox" disabled={!config.setting} checked={config.showStone} onChange={e=>apply({showStone:e.target.checked})}/> Show center stone</label><p>{config.stone.lengthMm} × {config.stone.widthMm} × {config.stone.depthMm} mm</p>{(isDefaultGem(config)||config.stone.databaseStone)?<details><summary>Stone details</summary><StoneDetails stone={config.stone}/></details>:<p>{gemLabel(config)} preview using the selected dimensions. Price requires a quote.</p>}</>}
   <div className="step-actions"><button disabled={step===0} onClick={()=>setStep(step-1)}>Back</button>{step<4&&<button disabled={!ready||sculptural||!!errors.length} onClick={()=>setStep(step+1)}>Continue</button>}</div>
   <div className="price"><div className="total"><span>{quote.total==null?'Quote required':'Estimate'}</span><strong>{quote.total==null?'—':money(quote.total,quote.currency)}</strong></div><details><summary>Price breakdown</summary>{quote.lines.map(line=><div key={line.label}><span>{line.label}</span><span>{line.amount==null?'Quote needed':money(line.amount,quote.currency)}</span></div>)}{(config.accents&&config.accents!=='None'||config.layout&&config.layout!=='Solitaire')&&<p className="small-stone-pricing-note">Accent and side prices use estimated carat weights and a <a href={quote.accentPriceSource} target="_blank" rel="noreferrer">lab-grown diamond benchmark</a>, not matched database stones. Natural diamonds, colored gems and reference designs require a quote.</p>}</details></div>
      <button className="reset" onClick={()=>{setStep(0);setConfig(initialConfig());setShare('');setMessage('Started a new draft. Saved designs are kept.');}}>Start over</button>
  </aside></section>
  <dialog ref={exportDialog} className="export-dialog" aria-labelledby="export-title">
   <div className="dialog-header"><h2 id="export-title">Save & export</h2><form method="dialog"><button aria-label="Close save and export">Close</button></form></div>
   {referenceModel(config)&&<p className="fit-note">{referenceModel(config).value} is a reference preview with fixed geometry. Metal and gemstone colors update; size, band, accents, stone dimensions and holder controls apply when you return to an adjustable design.</p>}<div className="assembly-summary"><strong>Your design</strong><p>{[config.band,`${config.ringSystem} ${config.ringSize}`,metalLabel(config),config.accents,config.layout,sideStoneLayouts.includes(config.layout)&&(config.sideStoneShape??'Round')+' side stones',config.setting,config.setting&&config.stone.shape,config.setting&&gemLabel(config)].filter(Boolean).join(' · ')}</p></div>
   <section className="design-tools"><label>Design name<input maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label>Notes<textarea maxLength={5000} rows={3} value={config.notes} onChange={e=>setConfig(c=>({...c,notes:e.target.value}))}/></label>
    <div className="view-controls"><button onClick={save}>Save design</button><button onClick={shareDesign}>Share link</button><button onClick={()=>downloadFile('ring-design.json',JSON.stringify(designSpecification(config),null,2),'application/json')}>Export design</button><button onClick={()=>downloadFile('ring-specification.html',specificationHTML(config,previewReady?viewer.current.capture():null),'text/html')}>Export specification</button><button disabled={!previewReady} onClick={()=>downloadFile('ring-preview.png',dataURIBytes(viewer.current.capture()),'image/png')}>Save image</button></div>
    {share&&<label>Share link<input readOnly value={share} onFocus={e=>e.target.select()}/></label>}
    {saved.length>0&&<ul className="saved-designs">{saved.map(entry=><li key={entry.id}><button onClick={()=>restore(entry)}>{entry.name}</button><button aria-label={'Delete '+entry.name} onClick={()=>remove(entry.id)}>Delete</button></li>)}</ul>}<small>Saved designs stay in this browser.</small>
   </section>{message&&<p role="status">{message}</p>}
  </dialog>
 </main>;
}
function GemOptions({config,scope,label,apply}){
 const choice=gemChoice(config,scope);
 return <fieldset><legend>{label}</legend><label>Stone type<select value={choice.type} onChange={e=>{const type=e.target.value;apply({[scope+'GemType']:type,[scope+'GemColor']:gemTypes[type].colors[0]});}}>{Object.keys(gemTypes).map(type=><option key={type}>{type}</option>)}</select></label><label>Color<select value={choice.color} onChange={e=>apply({[scope+'GemColor']:e.target.value})}>{gemTypes[choice.type].colors.map(color=><option key={color}>{color}</option>)}</select></label></fieldset>;
}
function StoneDetails({stone:s}){return <div className="stone-details"><strong>{s.source?s.sourceId:'Synthetic preview sample'}</strong><dl>{[['Type',s.kind??'Synthetic sample'],['Color',s.color??'Not supplied'],['Clarity',s.clarity??'Not supplied'],['Cut',s.cut??'Approximate'],['Certification',s.certification??'Not supplied'],['Report',s.certificationNumber??'Not supplied'],['Snapshot date',s.updatedAt?.slice(0,10)??'Not applicable'],['Availability','Not verified']].map(([key,value])=><React.Fragment key={key}><dt>{key}</dt><dd>{value}</dd></React.Fragment>)}</dl>{s.source&&<small>Recorded price {s.sourcePrice?.toLocaleString()??'not supplied'}; currency {s.currency??'USD (assumed)'}. Original measurements: {s.sourceMeasurements}. Shape and facets are approximations.</small>}</div>;}
function dataURIBytes(uri){const text=atob(uri.split(',')[1]);return Uint8Array.from(text,c=>c.charCodeAt(0));}
