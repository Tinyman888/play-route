import { catalog, newDevice } from './catalog';
import { instantiate, type DisplayMode, type HardwareProfile } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { folded, id, type Device, type Point } from './model';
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
    const {headerColor:_,nodeSize:__,defaultMode:___,...legacy}=device;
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
  return {...device,id:id(),name,code,at,ports:device.ports.map(({signalLabel,notes,...port})=>({...port,id:id()}))};
}
