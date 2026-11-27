import { type CableEnd, type Command, linkOccupancy, validateLink, withoutCables } from './commands';
import { configureOptical, opticalModules } from './converter-profiles';
import { deviceSize, portAnchor } from './geometry';
import { instantiate, type HardwareProfile } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { endpointPort, id, WORLD_LIMIT, type Cable, type Device, type Endpoint, type Page, type Point, type Port, type VideoFormat } from './model';
import { projectPorts } from './port-view';
import { adapterSupports, coaxSdiForm, connectorName, hdmiForm, passiveBetween, plannedAdaptation } from './passive-adapters';
import { formats3g, formats12g, isCopperSdi, opticalRate, portAcceptsFormat, signalCarries, validatePlannedLength } from './signal-format';

type Replacement = {original:Cable;retain:CableEnd};
type Hop = {profile:HardwareProfile;fromKey:string;toKey:string;input?:VideoFormat;output?:VideoFormat};
export type ChainOption = {
  id:string; name:string; hops:Hop[]; signals:string[]; conditional:boolean; details:string;
  maxMeters?:number; configuration?:string; adaptations?:string[];
};
export type Assist = {
  from:Endpoint;to:Endpoint;reason:string;options:ChainOption[];replacement?:Replacement;
  kind:'converter'|'fiber';status:'direct'|'required'|'conditional'|'configuration'|'incompatible'|'unverified';
};

const profileById=(id:string)=>manufacturerProfiles.find(profile=>profile.id===id);
type CablePort=Parameters<typeof passiveBetween>[0];
function accepted(port:CablePort,candidate:CablePort,format?:VideoFormat){
  const mixed=connectorName(port.connector)!==connectorName(candidate.connector);
  const adapter=mixed?passiveBetween(port,candidate):undefined;
  if(mixed&&!adapter)return [];
  return port.capabilities.filter(rate=>candidate.capabilities.includes(rate)&&(!format||signalCarries(rate,format))&&(!adapter||adapterSupports(adapter,rate,format)));
}
function adaptations(from:CablePort,input:CablePort,output:CablePort,to:CablePort,first:string,last:string,inputFormat?:VideoFormat,outputFormat?:VideoFormat){
  return [plannedAdaptation(from,input,first,inputFormat)?.label,plannedAdaptation(output,to,last,outputFormat)?.label].filter((value):value is string=>!!value);
}
const commonHd = formats3g.filter(format=>!format.startsWith('480')&&!format.startsWith('576')&&!format.startsWith('720'));
const commonUhd = formats12g.filter(format=>format.startsWith('2160'));
function pathFormats(profile:HardwareProfile) {
  if(profile.id.startsWith('micro-converter-'))return profile.variant==='12G'?formats12g:formats3g;
  if(profile.id==='av-sc1112-12g'||profile.id==='av-sc1221-12g')return [...commonHd,...commonUhd];
  if(profile.id==='av-sc2020-12g')return (['1080p60','2160p60'] as VideoFormat[]);
  if(profile.id==='av-mini-sc1112'||profile.id==='av-mini-sc1221')return commonHd;
  if(profile.id==='av-sc2031'||profile.id==='av-sc1120'||profile.id==='av-sc2030')return commonHd;
  return [];
}
type PathUse = {input?:VideoFormat;output?:VideoFormat;configuration?:string};
function pathUse(profile:HardwareProfile,source:Port,destination:Port):PathUse|undefined {
  const supported=pathFormats(profile);
  if(!supported.length)return;
  const input=source.format,output=destination.format;
  if((input&&!supported.includes(input))||(output&&!supported.includes(output)))return;
  if(input&&output&&input!==output){
    const scaled=['1080p60','1080p50','1080i60','1080i50'];
    if(!['av-sc2031','av-sc1120','av-sc2030'].includes(profile.id)||!scaled.includes(output))return;
    return {input,output,configuration:'Set the hardware scaler output to '+output+' and select the indicated input.'};
  }
  const format=input??output;
  const configuration=profile.id==='av-sc2020-12g'?'Select electrical SDI and the matching conversion paths on the hardware.':
    profile.id==='av-sc2030'?'Select the indicated input. One active input feeds both converted outputs.':
    profile.id==='av-sc1120'||profile.id==='av-sc2031'?'Select the indicated input and Follow Input on the hardware.':undefined;
  return {input:format,output:format,configuration};
}

export function convertibleConnectors(a?:Port,b?:Port) {
  const hdmi=(port?:Port)=>port&&hdmiForm(port.connector)&&port.capabilities.includes('hdmi');
  const bnc=(port?:Port)=>port&&coaxSdiForm(port.connector)&&port.capabilities.some(isCopperSdi);
  return !!(hdmi(a)&&bnc(b)||bnc(a)&&hdmi(b));
}

export function assessConversion(page:Page,from:Endpoint,to:Endpoint,replacement?:Replacement):Assist {
  const base=replacement?withoutCables(page,[replacement.original.id]):page;
  const verdict=validateLink(base,from,to);
  const source=endpointPort(page,from),target=endpointPort(page,to);
  const common={kind:'converter' as const,from,to,replacement,options:[]};
  if(verdict.ok)return {...common,status:'direct',reason:verdict.adapter?'The ports require a passive '+verdict.adapter.label+' assembly.':'The ports can be connected directly.'};
  if(!source||!target||!convertibleConnectors(source,target)||!['connector','profile','format'].includes(verdict.code)){
    return {...common,status:'incompatible',reason:verdict.message};
  }
  if(from.deviceId===to.deviceId)return {...common,status:'incompatible',reason:'A converter cannot be inserted between sockets on the same device.'};
  const occupied=linkOccupancy(base,from,to,source,target);
  if(occupied&&!occupied.ok)return {...common,status:'incompatible',reason:occupied.message};
  const options=manufacturerProfiles.flatMap((profile):ChainOption[]=>{
    const use=pathUse(profile,source,target);
    if(!use)return [];
    for(const path of profile.internalLinks??[]){
      const input=profile.sockets.find(port=>port.key===path.fromKey);
      const output=profile.sockets.find(port=>port.key===path.toKey);
      if(path.kind!=='fixed'||!input||!output)continue;
      if(use.input&&(!portAcceptsFormat(source,use.input)||!portAcceptsFormat(input,use.input)))continue;
      if(use.output&&(!portAcceptsFormat(output,use.output)||!portAcceptsFormat(target,use.output)))continue;
      if(replacement&&((replacement.retain==='from'&&!accepted(source,input,use.input).includes(replacement.original.signal))||
        (replacement.retain==='to'&&!accepted(target,output,use.output).includes(replacement.original.signal))))continue;
      const rates=(port:Port,socket:typeof input,declared?:VideoFormat)=>accepted(port,socket,declared).filter(rate=>
        declared||pathFormats(profile).some(format=>signalCarries(rate,format)&&portAcceptsFormat(socket,format)&&portAcceptsFormat(port,format)));
      const inputs=rates(source,input,use.input),outputs=rates(target,output,use.output);
      const inputSignal=replacement?.retain==='from'?inputs.find(rate=>rate===replacement.original.signal):inputs.at(-1);
      const outputSignal=replacement?.retain==='to'?outputs.find(rate=>rate===replacement.original.signal):outputs.at(-1);
      if(!inputSignal||!outputSignal)continue;
      const hop={profile,fromKey:input.key,toKey:output.key,input:use.input,output:use.output};
      return [{id:profile.id,name:profile.manufacturer+' · '+profile.name,hops:[hop],signals:[inputSignal,outputSignal],
        conditional:!source.format||!target.format,details:input.label+' → '+output.label,configuration:use.configuration,
        adaptations:adaptations(source,input,output,target,inputSignal,outputSignal,use.input,use.output)}];
    }
    return [];
  });
  options.sort((a,b)=>Number(a.configuration!==undefined)-Number(b.configuration!==undefined)||
    Number(/12g/i.test(a.id))-Number(/12g/i.test(b.id))||
    Number(a.id.includes('bidirectional'))-Number(b.id.includes('bidirectional'))||a.name.localeCompare(b.name,'en'));
  if(!options.length)return {...common,status:source.format||target.format?'incompatible':'unverified',
    reason:verdict.message+' No verified converter path matches these port capabilities and video formats.'};
  return {...common,options,status:options.every(option=>option.conditional)?'conditional':options.every(option=>option.configuration)?'configuration':'required',reason:verdict.message};
}

export function canPlanFiber(signal:string,source?:Port,target?:Port){
  return isCopperSdi(signal)&&!!source&&!!target&&coaxSdiForm(source.connector)&&coaxSdiForm(target.connector);
}

export function assessFiber(page:Page,cable:Cable):Assist {
  const {from,to,signal}=cable;
  const replacement={original:cable,retain:'from' as const};
  const source=endpointPort(page,from),target=endpointPort(page,to);
  const common={kind:'fiber' as const,from,to,replacement,options:[]};
  const format=source?.format??target?.format, optical=opticalRate(signal);
  if(!source||!target||!canPlanFiber(signal,source,target)||!optical)
    return {...common,status:'incompatible',reason:'Fiber conversion requires a verified coaxial SDI link.'};
  const candidates:{id:string;name:string;tx:HardwareProfile;rx:HardwareProfile;configuration?:string}[]=[];
  for(const id of ['fe1121','fe1121-12g']){
    const tx=profileById(id+'-tx'),rx=profileById(id+'-rx');
    if(tx&&rx)candidates.push({id,name:'AVMATRIX · '+tx.model.split(' TX')[0]+' TX + RX',tx,rx});
  }
  const host=profileById('mini-converter-optical-fiber-12g');
  if(host)for(const module of opticalModules){
    const configured=configureOptical(host,module.id);
    candidates.push({id:module.id,name:'Blackmagic Design · 2 × Optical Fiber 12G',tx:configured,rx:configured,configuration:'Install 2 × '+module.name+'.'});
  }
  const options=candidates.flatMap(({id,name,tx,rx,configuration}):ChainOption[]=>{
    const i=tx.sockets.find(port=>port.key==='sdi-in'),a=tx.sockets.find(port=>port.key==='fiber-out');
    const o=rx.sockets.find(port=>port.key==='sdi-out'||port.key==='sdi-out-1'),b=rx.sockets.find(port=>port.key==='fiber-in');
    if(!i||!a?.optical||!o||!b?.optical||!accepted(source,i,format).includes(signal)||!accepted(o,target,format).includes(signal)||!a.capabilities.includes(optical)||!b.capabilities.includes(optical))return [];
    if(format&&!signalCarries(signal,format))return [];
    const hops=[{profile:tx,fromKey:i.key,toKey:a.key,input:format,output:format},{profile:rx,fromKey:b.key,toKey:o.key,input:format,output:format}];
    return [{id,name,hops,signals:[signal,optical,signal],conditional:!format,configuration,
      adaptations:adaptations(source,i,o,target,signal,signal,format,format),maxMeters:a.optical.maxMeters,details:'LC · single-mode · simplex · '+(a.optical.wavelength??'unverified')+' nm'}];
  });
  return {...common,status:!options.length?'unverified':format?'required':'conditional',options,
    reason:options.length?'Replace the planned copper run with two SDI leads and one optical run.':
      'The documented pairings do not cover this cable’s selected SDI profile.'};
}

function positionSize(device:Device,scale:number){
  if(device.projection)return deviceSize(device);
  return deviceSize({...device,projection:projectPorts(device,device.defaultMode??'full',new Map(),null,scale)});
}
function clearPosition(at:Point,size:ReturnType<typeof deviceSize>,others:Device[],scale:number){
  if(Math.abs(at.x)>WORLD_LIMIT-size.width||Math.abs(at.y)>WORLD_LIMIT-size.height)return false;
  return others.every(other=>{
    const box=positionSize(other,scale),gap=36;
    return at.x+size.width+gap<=other.at.x||other.at.x+box.width+gap<=at.x||
      at.y+size.height+gap<=other.at.y||other.at.y+box.height+gap<=at.y;
  });
}

export function placementPreview(option:ChainOption,positions:Point[],visuals:Device[],scale:number){
  const hop=option.hops[positions.length];
  if(!hop)return;
  const chooseSize=(profile:HardwareProfile)=>positionSize(instantiate({...profile,presetDefaults:{mode:'full'}},{x:0,y:0},[]),scale);
  const size=chooseSize(hop.profile);
  const boxes=visuals.map(device=>({...positionSize(device,scale),...device.at}));
  for(const [index,position] of positions.entries()){
    const previous=chooseSize(option.hops[index]!.profile);
    boxes.push({...previous,x:position.x-previous.width/2,y:position.y-previous.height/2});
  }
  return {...size,valid:(center:Point)=>{
    const at={x:center.x-size.width/2,y:center.y-size.height/2},gap=36;
    return Math.abs(at.x)<=WORLD_LIMIT-size.width&&Math.abs(at.y)<=WORLD_LIMIT-size.height&&boxes.every(box=>
      at.x+size.width+gap<=box.x||box.x+box.width+gap<=at.x||at.y+size.height+gap<=box.y||box.y+box.height+gap<=at.y);
  }};
}

export function planChain(page:Page,visuals:Device[],allCodes:string[],assist:Assist,option:ChainOption,scale:number,lengthMeters?:number,positions?:Point[]) {
  const from=visuals.find(device=>device.id===assist.from.deviceId);
  const to=visuals.find(device=>device.id===assist.to.deviceId);
  const a=from?.ports.find(port=>port.id===assist.from.portId),b=to?.ports.find(port=>port.id===assist.to.portId);
  if(!from||!to||!a||!b)throw new Error('A physical endpoint no longer exists.');
  const start=portAnchor(from,a),end=portAnchor(to,b);
  const devices:Device[]=[],segments:Endpoint[]=[assist.from];
  for(const [index,hop] of option.hops.entries()){
    const device=instantiate(hop.profile,{x:0,y:0},[...allCodes,...devices.map(item=>item.code)]);
    device.defaultMode='full';
    device.ports=device.ports.map(port=>({...port,format:port.key===hop.fromKey?hop.input:port.key===hop.toKey?hop.output:undefined}));
    const input=device.ports.find(port=>port.key===hop.fromKey),output=device.ports.find(port=>port.key===hop.toKey);
    if(!input||!output)throw new Error('A physical conversion port is unavailable.');
    const size=positionSize(device,scale),obstacles=[...visuals,...devices];
    const bias=option.hops.length===1?.5:index===0?.18:.82;
    const center={x:start.x+(end.x-start.x)*bias,y:start.y+(end.y-start.y)*bias};
    const offsets=[0,-1,1,-2,2,-3,3];
    const candidates=offsets.flatMap(y=>offsets.map(x=>({x:center.x-size.width/2+x*(size.width+48),y:center.y-size.height/2+y*(size.height+48)})));
    candidates.sort((a,b)=>Math.hypot(a.x+size.width/2-center.x,a.y+size.height/2-center.y)-
      Math.hypot(b.x+size.width/2-center.x,b.y+size.height/2-center.y));
    const manual=positions?.[index];
    const at=manual?{x:manual.x-size.width/2,y:manual.y-size.height/2}:candidates.find(point=>clearPosition(point,size,obstacles,scale));
    if(!at||!clearPosition(at,size,obstacles,scale))return null;
    devices.push({...device,at});
    segments.push({deviceId:device.id,portId:input.id},{deviceId:device.id,portId:output.id});
  }
  segments.push(assist.to);
  const retain=assist.replacement?.retain==='to'?option.signals.length-1:0;
  const cables=option.signals.map((signal,index):Cable=>{
    const original=assist.replacement&&index===retain?assist.replacement.original:undefined;
    return {id:original?.id??id(),from:segments[index*2]!,to:segments[index*2+1]!,signal,
      name:original?.name,label:original?.label,color:original?.color,lengthMeters:assist.kind==='fiber'&&index===1?lengthMeters:undefined};
  });
  if(assist.kind==='fiber'){
    const from=endpointPort({...page,devices},cables[1]!.from),to=endpointPort({...page,devices},cables[1]!.to);
    validatePlannedLength(lengthMeters,from?.optical,to?.optical);
  }
  const command:Command={type:'install-chain',pageId:page.id,remove:assist.replacement?.original,devices,cables};
  return {command,selected:cables[assist.kind==='fiber'||!assist.replacement?1:retain]!.id};
}
