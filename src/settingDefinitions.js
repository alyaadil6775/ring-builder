// The conventional heads share a dimensioned basket, but retain their own
// bearings, tips and gallery details. Flush and tension require different CAD.
export const headDefinitions={
 '4 prong':{count:4,tip:'claw',construction:'petal',base:1.45},
 '6 prong':{count:6,tip:'claw',construction:'petal',base:1.30},
 Bezel:{count:4,bezel:'full'},
 'Eight prong':{count:8,tip:'claw',construction:'petal',base:1.16,gaugeScale:.90},
 'Claw prong':{count:4,tip:'claw',construction:'petal',base:1.45},
 'Double claw':{count:4,tip:'claw',paired:true,construction:'petal',base:1.22},
 'Rounded prong':{count:4,tip:'round',construction:'petal',base:1.20},
 'V-prong':{count:4,tip:'v',construction:'petal',base:1.25},
 'Partial bezel':{count:4,bezel:'partial'},
 Basket:{count:4,tip:'claw',upperGallery:true,construction:'post',base:1.15},
 Cathedral:{count:6,tip:'claw',upperGallery:true,construction:'post',base:1.12},
 'Peg head':{count:4,tip:'claw',connection:'saddle',construction:'petal',base:1.25},
 Trellis:{count:4,tip:'claw',trellis:true,upperGallery:true,construction:'trellis',base:1.12},
};
export const adjustableSettings=Object.keys(headDefinitions);
export function headDefinition(setting){const definition=headDefinitions[setting];if(!definition)throw new Error('Unsupported adjustable setting');return definition;}
export function connectionLabel(setting){return setting==='Peg head'?'Seated head with broad saddle support':setting==='Cathedral'?'Basket joined to cathedral shoulders':adjustableSettings.includes(setting)?'Smooth integrated band-to-basket transition':'Fixed reference — specialist construction';}
