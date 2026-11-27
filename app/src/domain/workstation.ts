import { audioProfiles, deckProfiles, manufacturerProfiles } from './manufacturers';
import { type ComponentSnapshot, type HardwareProfile, socket, sockets, type Socket, type WorkstationConfig } from './hardware';
import { deckBreakoutProfile } from './decklink-breakout';
import { operatingDeckSockets, type DeckMode } from './decklink-mode';
import { reviseDevice } from './hardware';
import { boundedText, folded, id, type Device, type Role } from './model';

export const workstationRoles=['Production PC','vMix Main','vMix Backup','OBS PC','Observer PC','Graphics PC','CG Main','CG Backup','Replay PC','Streaming PC','Recording PC','LED Output PC','Audio PC','Control PC','Custom Workstation'];
export const gpuOutputs:Record<string,string>={'HDMI':'hdmi','DisplayPort':'dp','USB-C display':'dp','DVI':'dvi','VGA':'vga'};
export const newGpu = (number=1) => ({id:id(),label:'GPU '+number,model:'',outputs:{ HDMI:1, DisplayPort:0, 'USB-C display':0,DVI:0,VGA:0 }});
export const newCapture=(number=1)=>({id:id(),label:'DeckLink '+number,profileId:'decklink-duo-2',modes:{}});
export function createWorkstation(role='Production PC'):WorkstationConfig {
  return {name:role,code: role.startsWith('CG')?'CG':'PC',role,software:role.startsWith('vMix')?'vMix':role==='OBS PC'?'OBS Studio':'',
    gpus:[newGpu()],cards:[],audio:null,ethernet:1,usbA:2,usbC:1,power:1};
}
function count(value:number) {
  if (!Number.isInteger(value) || value<0 || value>24) throw new Error('Connector quantities must be integers from 0 through 24.');
  return value;
}
export function workstationProfile(config:WorkstationConfig, profileId='workstation-user', version=1):HardwareProfile {
  const name=boundedText(config.name,120,'Device name'), code=boundedText(config.code,32,'Device code');
  const parts:ComponentSnapshot[]=[], ports:Socket[]=[];
  if(config.gpus.length>8 || config.cards.length>12) throw new Error('This workstation exceeds the supported component limit.');
  for(const gpu of config.gpus) {
    const label=boundedText(gpu.label,22,'GPU label');
    parts.push({id:gpu.id,label,model:gpu.model.trim()||'User-specified GPU'});
    for(const [type,signal] of Object.entries(gpuOutputs)) {
      ports.push(...sockets(count(gpu.outputs[type]??0),gpu.id+':'+type,label+' · '+type+' OUT','output',type==='USB-C display'?'USB-C':type,[signal],'GPU outputs',{component:label,function:'Display output'}));
    }
  }
  for(const card of config.cards) {
    const profile=deckProfiles.find(item=>item.id===card.profileId);
    if(!profile) throw new Error('Choose a supported DeckLink card for each slot.');
    const label=boundedText(card.label,22,'Capture card label');
    parts.push({id:card.id,label,model:profile.name,profileId:profile.id,version:profile.version,modes:card.modes});
    const planned=operatingDeckSockets(deckBreakoutProfile(profile,card.deckBreakout),card.deckMode??'independent',card.modes);
    for(const source of planned) {
      const role=source.role;
      ports.push({...source,key:card.id+':'+profile.id+':'+source.key,component:label,group:label,
        exclusive:source.exclusive?card.id+':'+source.exclusive:undefined,label:label+' · '+source.label+(source.modes?(role==='input'?' IN':' OUT'):'')});
    }
  }
  if(config.audio&&!audioProfiles.some(item=>item.id===config.audio?.profileId)) throw new Error('Choose a supported audio interface.');
  if(config.audio?.style==='integrated') {
    const profile=audioProfiles.find(item=>item.id===config.audio?.profileId);
    if(!profile) throw new Error('Choose a supported audio interface.');
    parts.push({id:config.audio.id,label:'Audio Interface',model:profile.name,profileId:profile.id,version:profile.version});
    for(const source of profile.sockets) {
      ports.push({...source,key:config.audio.id+':'+profile.id+':'+source.key,component:'Audio Interface',group:'Audio Interface',
        exclusive:source.exclusive?config.audio.id+':'+source.exclusive:undefined,label:'Audio Interface · '+source.label});
    }
  }
  ports.push(...sockets(count(config.ethernet),'lan','LAN','bidirectional','RJ45',['ethernet'],'Network'),
    ...sockets(count(config.usbA),'usb-a','USB-A','bidirectional','USB-A',['usb'],'Data'),
    ...sockets(count(config.usbC),'usb-c','USB-C','bidirectional','USB-C',['usb'],'Data'),
    ...sockets(count(config.power),'ac','POWER','input','IEC C14',[],'Power',{informational:true,side:'bottom'}),...(config.custom??[]));
  if(ports.length>256) throw new Error('The workstation cannot contain more than 256 ports.');
  if(new Set(ports.map(p=>folded(p.label))).size!==ports.length||new Set(ports.map(p=>p.key)).size!==ports.length) throw new Error('Component names and connector labels must be unique.');
  return {id:profileId, version, name, code, category:'Workstations', domain:'video', manufacturer:'User-configured', model:config.role, kind:'workstation',
    description:config.software?config.software+' workstation':undefined,designNotes:'Host interfaces are user-specified. PCIe lane, driver and optional paired modes require independent confirmation.',
    sockets:ports.map((port,order)=>({...port,order})),components:parts,workstation:structuredClone(config)};
}
export function configureDeckDevice(device:Device,groupId:string,mode:DeckMode,modes:Record<string,Role>):Device{
  const profile=device.hardware?.profile;
  if(!profile)throw new Error('The equipment profile is unavailable.');
  if(profile.workstation){
    if(!profile.workstation.cards.some(card=>card.id===groupId))throw new Error('The installed card is unavailable.');
    const config={...profile.workstation,cards:profile.workstation.cards.map(card=>card.id===groupId?{...card,deckMode:mode,modes}:card)};
    return reviseDevice(device,{...workstationProfile(config,profile.id,profile.version),presetDefaults:profile.presetDefaults});
  }
  const canonical=deckProfiles.find(item=>item.id===profile.id);
  if(!canonical||groupId!=='standalone')throw new Error('This equipment is not a reviewed DeckLink card.');
  return reviseDevice(device,{...profile,deckMode:mode,sockets:operatingDeckSockets(profile,mode,modes,'original')});
}
export function standaloneAudio(config:WorkstationConfig) {
  return config.audio?.style==='standalone'?manufacturerProfiles.find(item=>item.id===config.audio?.profileId):undefined;
}
