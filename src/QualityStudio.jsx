import React,{useMemo,useState} from 'react';
import {RingViewer} from './BlenderRingViewer';
import {assemblyParts} from './assembly';
import {initialConfig} from './designStorage';
import {stones} from './catalog';
import {settingStyles,referenceModel} from './referenceOptions';
import {connectionLabel} from './settingDefinitions';
import {fitSelection} from './designRules';
import './qualityStudio.css';

const designs=[
 {name:'Round · four claws',stone:stones.find(s=>s.id==='demo-round-1'),setting:'4 prong'},
 {name:'Oval · six claws',stone:stones.find(s=>s.id==='demo-oval'),setting:'6 prong'},
 {name:'Round · six claws',stone:stones.find(s=>s.id==='demo-round-2'),setting:'6 prong'},
 {name:'Emerald · bezel',stone:stones.find(s=>s.id==='demo-emerald'),setting:'Bezel'},
 {name:'Round · halo',stone:stones.find(s=>s.id==='demo-round-1'),setting:'4 prong',layout:'Halo'},
 {name:'Three stone',stone:stones.find(s=>s.id==='demo-round-1'),setting:'6 prong',layout:'Three-stone'},
];
export function QualityStudio(){
 const [headReview,setHeadReview]=useState(false),[selected,setSelected]=useState(0),[metal,setMetal]=useState('Yellow gold'),[view,setView]=useState(null),[api,setApi]=useState(null),[head,setHead]=useState(null),[size,setSize]=useState(7),[band,setBand]=useState('Rounded'),[orientation,setOrientation]=useState(0);
 const config=useMemo(()=>fitSelection({...initialConfig(),band,ringSize:size,orientationDeg:orientation,accents:'None',layout:'Solitaire',metal,...designs[selected],...(head?{setting:head}:{}),showStone:true}),[selected,metal,head,size,band,orientation]);
 const fixed=!!referenceModel(config);
 const parts=useMemo(()=>assemblyParts(config),[config]);
 return <main className="quality-studio"><header><div><span>DUKAAN / MODEL WORKSHOP</span><h1>Solitaire studies</h1><p>Actual adjustable geometry · interactive studio preview</p></div><a href="#/">Return to builder ↗</a></header>
  <section className="quality-stage"><RingViewer config={config} parts={parts} onReady={setApi}/><div className="quality-caption"><span>{fixed?`${config.setting} · reference`:head?`${config.stone.shape} · ${head}`:designs[selected].name}</span><small>{fixed?'Fixed reference dimensions':`${metal} · ${config.stone.widthMm} × ${config.stone.lengthMm} mm · US ${size}`}</small></div></section>
  <footer><button aria-pressed={headReview} onClick={()=>setHeadReview(v=>!v)}>Review head styles</button>{headReview&&<div className="quality-designs quality-heads">{settingStyles.map(s=><button key={s} aria-label={`Use ${s}`} aria-pressed={config.setting===s} onClick={()=>setHead(s)}>{s}</button>)}</div>}<div className="quality-designs">{designs.map((d,i)=><button key={d.name} aria-pressed={i===selected} onClick={()=>{setSelected(i);setHead(null);}}>{d.name}</button>)}</div><div className="quality-tools"><select aria-label="Head style" value={config.setting} onChange={e=>setHead(e.target.value)}>{settingStyles.map(s=><option key={s} value={s}>{s}{['Flush','Tension-style'].includes(s)?' · reference only':''}</option>)}</select><select aria-label="Ring size" value={size} disabled={fixed} onChange={e=>setSize(Number(e.target.value))}>{[3,5,7,9,13].map(n=><option key={n} value={n}>US {n}</option>)}</select><select aria-label="Band profile" value={band} disabled={fixed} onChange={e=>setBand(e.target.value)}>{['Rounded','Flat','Knife edge','Split shank','Twisted','Open','Bypass'].map(b=><option key={b}>{b}</option>)}</select><select aria-label="Stone orientation" value={orientation} disabled={fixed} onChange={e=>setOrientation(Number(e.target.value))}><option value={0}>North / south</option><option value={90}>East / west</option></select></div><p className="quality-connection">{connectionLabel(config.setting)}</p><div className="quality-tools"><select aria-label="Preview metal" value={metal} onChange={e=>setMetal(e.target.value)}>{['Yellow gold','White gold','Rose gold','Platinum'].map(m=><option key={m}>{m}</option>)}</select>{['Hero','Front','Top','Side','Detail','Junction','Macro','Crown'].map(v=><button key={v} aria-pressed={v===view} onClick={()=>{api?.view(v==='Hero'?'Reset':v);setView(v);}}>{v}</button>)}<button onClick={()=>{if(!api?.hasModel())return;const link=document.createElement('a');link.href=api.capture();link.download=`dukaan-${config.setting}-${metal.replaceAll(' ','-')}-${view??'Hero'}.png`;link.click();}}>Save image</button></div></footer>
 </main>;
}
