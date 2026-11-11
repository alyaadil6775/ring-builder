import fs from 'node:fs';
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js';
import {settingPlan,createSetting} from '../../src/proceduralSetting.js';
import {stones} from '../../src/catalog.js';
const out=new URL('../procedural-samples/',import.meta.url);fs.mkdirSync(out,{recursive:true});
const records=[];
for(const stone of stones.filter(s=>s.source)){
 const plan=settingPlan(stone,'4 prong'),group=createSetting(plan);group.rotation.x=Math.PI/2;group.updateMatrixWorld(true);
 fs.writeFileSync(new URL(stone.id+'.obj',out),new OBJExporter().parse(group));records.push({...stone,girdle:plan.girdle});
 group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
}
fs.writeFileSync(new URL('manifest.json',out),JSON.stringify(records,null,2));
console.log('Exported ten procedural holders for visual inspection');
