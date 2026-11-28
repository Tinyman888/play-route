import { catalog, newDevice } from './catalog';
import { instantiate, type DisplayMode, type HardwareProfile } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { boundedTranslation, folded, id, type Cable, type Device, type Endpoint, type Page, type Point } from './model';
import { validateCable } from './commands';
import { retainInternalRouting } from './internal-routing';
import { defaultDisplayMode } from './port-view';
import { createWorkstation, workstationProfile } from './workstation';

export type ClipboardNode={base:Device; attributes:Device; policy:string};

export function nodeClipboard(device:Device,mode:DisplayMode,saved:HardwareProfile[]):ClipboardNode{
  const hardware=device.hardware;
  const authoritative=hardware&&manufacturerProfiles.find(item=>item.id===hardware.profileId);
  const template=catalog.find(item=>item.id===device.templateId);
  let base:Device;
  let policy='The base equipment defaults are used.';
  if(hardware?.workstation){
    const profile=workstationProfile(createWorkstation(hardware.workstation.role));
    base=instantiate(profile,device.at,[]);
    policy='The workstation role defaults are used.';
  }else if(hardware){
    const profile=authoritative??saved.find(item=>item.id===hardware.profileId&&item.version===hardware.version)??hardware.profile;
    base=instantiate(profile,device.at,[]);
    if(profile.kind==='custom')policy='The saved equipment definition is the base for this custom device.';
  }else if(template){
    base=newDevice(template,device.at,[]);
  }else{
    const {headerColor:_,nodeSize:__,defaultMode:___,internalRouting:____,...legacy}=device;
    base={...legacy,ports:legacy.ports.map(({alias,format,...port})=>port)};
    policy='This legacy device uses its existing physical port definitions.';
  }
  return structuredClone({base:{...base,defaultMode:defaultDisplayMode(base)},attributes:{...device,defaultMode:mode},policy});
}

export function independentCopy(source:Device,at:Point,existing:Device[],nameRoot=source.name,codeRoot=source.code):Device{
  const names=new Set(existing.map(item=>folded(item.name))),codes=new Set(existing.map(item=>folded(item.code)));
  let index=1,name:string,code:string;
  do{
    const suffix=index===1?' Copy':' Copy '+index;
    name=[...nameRoot].slice(0,120-suffix.length).join('')+suffix;
    const codeSuffix='-C'+index++;
    code=[...codeRoot].slice(0,32-codeSuffix.length).join('')+codeSuffix;
  }while(names.has(folded(name))||codes.has(folded(code)));
  const {projection,...device}=structuredClone(source);
  const hardware=device.hardware;
  const profile=hardware?.profile;
  const componentIds=new Map<string,string>();
  if(hardware&&profile?.workstation){
    const config=profile.workstation;
    for(const component of [...config.gpus,...config.cards,...(config.audio?[config.audio]:[])]){
      const next=id();
      componentIds.set(component.id,next);
      component.id=next;
    }
    const components=profile.components?.map(part=>({...part,id:componentIds.get(part.id)??part.id}));
    profile.sockets=profile.sockets.map(socket=>({...socket,key:remap(socket.key),...(socket.exclusive?{exclusive:remap(socket.exclusive)}:{})}));
    profile.components=components;
    hardware.components=components;
    hardware.workstation=config;
  }
  function remap(key:string){
    const separator=key.indexOf(':');
    if(separator<0)return key;
    const prefix=componentIds.get(key.slice(0,separator));
    return prefix?prefix+key.slice(separator):key;
  }
  const copy={...device,id:id(),name,code,at,ports:device.ports.map(({signalLabel,notes,...port})=>({...port,id:id(),
    ...(port.key?{key:remap(port.key)}:{}),...(port.exclusive?{exclusive:remap(port.exclusive)}:{})}))};
  return retainInternalRouting(device,copy);
}

export function copyGraph(nodes:readonly { source:Device; identity:Device }[],cables:readonly Cable[],delta:Point,existing:Device[]){
  const devices:Device[]=[];
  const endpoints=new Map<string,{device:Device;ports:Map<string,string>}>();
  const offset=boundedTranslation(nodes.map(({source})=>source.at),delta);
  for(const {source,identity} of nodes){
    const copy=independentCopy(source,{x:source.at.x+offset.x,y:source.at.y+offset.y},[...existing,...devices],identity.name,identity.code);
    devices.push(copy);
    endpoints.set(identity.id,{device:copy,ports:new Map(source.ports.map((port,index)=>[port.id,copy.ports[index]!.id]))});
  }
  function remapEnd(end:Endpoint):Endpoint|undefined{
    const match=endpoints.get(end.deviceId),portId=match?.ports.get(end.portId);
    if(match&&portId)return {deviceId:match.device.id,portId};
  }
  const proposed:Page={id:'',title:'',devices,cables:[]};
  for(const cable of cables){
    const from=remapEnd(cable.from),to=remapEnd(cable.to);
    if(!from||!to)continue;
    const copy={...cable,id:id(),from,to};
    if(validateCable(proposed,copy).ok)proposed.cables.push(copy);
  }
  return {devices,cables:proposed.cables};
}
