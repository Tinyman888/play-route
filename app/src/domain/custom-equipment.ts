import { id, folded } from './model';
import { socket, type HardwareProfile, type PortRule, type Socket } from './hardware';
import { decodeHardwareProfile } from './portable';

export const equipmentFormat='play-route-equipment';
export const equipmentLimit=1024*1024;
export const connectorTypes=['BNC','Mini-DIN SDI','DIN 1.0/2.3','Mini BNC','Micro BNC','HDMI','Mini HDMI','Micro HDMI','DisplayPort','VGA','DVI','XLR','XLR-5','XLR/TRS combo','TRS 6.35mm','TS 6.35mm','RCA','TRS 3.5mm','RJ45','RJ12','Fiber LC','Fiber SC','SFP','SFP+','USB-A','USB-B','USB-C','Micro USB-B','Thunderbolt','DB-9','DE-9','RS-232 terminal','RS-422 terminal','GPIO terminal','IEC C14','DC barrel','Locking DC','Custom: unspecified'];
export const deviceCategories=['Custom Devices','Workstations','Video Switchers','Video Routers','Capture and Playback','Video Converters','Distribution Amplifiers','Multiviewers','Monitoring','Recorders','Cameras','Audio Interfaces','Audio Mixers','Audio Embedders and De-embedders','Streaming Encoders and Decoders','Network Equipment','Fiber and Signal Extenders','Synchronization and Reference','Intercom and Communication','Control and Tally','Power and Infrastructure','Software Systems'];
export const portFunctions=['Video Input','Video Output','Program','Preview','AUX','Clean Feed','Multiview','Loop Out','Audio Input','Audio Output','Microphone','Headphones','Network','Reference','Genlock','Timecode','Tally','Talkback','Intercom','Control','Data','Power','Custom'];
export const iconChoices=['camera','switcher','display','recorder','computer','converter','audio','network','sync','control'];

export const blankCustom=():HardwareProfile=>({id:id(),kind:'custom',version:1,name:'',manufacturer:'',model:'',category:'Custom Devices',domain:'video',code:'DEV',sockets:[],rules:[]});
export function newPort():Socket {
  return socket(id(),'IN','input','BNC',['sdi3g'],'Inputs',{function:'Video Input'});
}
export function newRule(index:number):PortRule {
  return {id:id(),quantity:8,prefix:index===1?'SDI IN':'PORT '+index,start:1,digits:2,socket:newPort()};
}
export function generateRule(rule:PortRule):Socket[] {
  return Array.from({length:rule.quantity},(_,index)=>({
    ...rule.socket,key:rule.id+':'+index,
    label:rule.prefix.trim()+' '+String(index+rule.start).padStart(rule.digits,'0'),
  }));
}

export function customCopy(source:HardwareProfile,taken:string[],importing=false):HardwareProfile {
  const {workstation:_workstation,components:_components,host:_host,...copy}=structuredClone(source);
  const base=(source.name+(importing?'':' copy')).slice(0,105);
  let name=base;
  for(let index=2;taken.some(value=>folded(value)===folded(name));index++) name=base+' ('+index+')';
  return {...copy,id:id(),version:1,name,kind:'custom',provenance:copy.provenance?{...copy.provenance,scope:'user-created'}:undefined};
}

export function buildEquipment(profile:HardwareProfile) {
  if(profile.provenance?.url&&!/^https:\/\/[a-z0-9][^\s]+$/i.test(profile.provenance.url)) throw new Error('Enter an HTTPS specification URL, or leave it blank.');
  const ready=decodeHardwareProfile({...profile,kind:'custom'});
  if(ready.sockets.length===0) throw new Error('Add at least one port or reference interface.');
  if(profile.provenance?.url&&!ready.provenance) throw new Error('Check the specification URL.');
  if(ready.color&&!/^#[0-9a-f]{6}$/i.test(ready.color)) throw new Error('Choose a valid node color.');
  return ready;
}

export async function readEquipment(file:File) {
  if(file.size>equipmentLimit) throw new Error('The equipment file is larger than 1 MiB.');
  let content:unknown;
  try {content=JSON.parse(await file.text());} catch {throw new Error('Choose a valid Play Route equipment JSON file.');}
  if(!content||typeof content!=='object'||!('format' in content)||content.format!==equipmentFormat||!('schemaVersion' in content)||content.schemaVersion!==1||!('profile' in content)) throw new Error('Unsupported equipment profile format or version.');
  const profile=decodeHardwareProfile(content.profile);
  if(profile.kind==='workstation'&&profile.workstation)return profile;
  return buildEquipment(profile);
}

export function downloadEquipment(profile:HardwareProfile) {
  const safe=profile.kind==='workstation'&&profile.workstation?decodeHardwareProfile(profile):buildEquipment(profile);
  const encoded=JSON.stringify({format:equipmentFormat,schemaVersion:1,profile:safe},null,2);
  const blob=new Blob([encoded],{type:'application/json'});
  if(blob.size>equipmentLimit) throw new Error('This profile is larger than 1 MiB.');
  const url=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  const slug=safe.name.normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').toLowerCase().slice(0,70)||'equipment';
  anchor.href=url;anchor.download=slug+'.playroute-device.json';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
