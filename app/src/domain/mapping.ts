import { isCopperSdi, isOpticalSdi, opticalRate } from './signal-format';
import type { Cable, Device, Endpoint, Page, Port } from './model';
import { portText } from './hardware';

export type Mapping = { direction:'Source'|'Destination'; other:Endpoint; label:string; deviceName:string; portName:string; signalLabel?:string; converterDerived?:boolean; cable:Cable };
const emptyLinks:Mapping[]=[];
export const endpointKey=(endpoint:Endpoint)=>endpoint.deviceId+'\u0000'+endpoint.portId;
export function deriveMapping(page:Page):Map<string,Mapping[]> {
  const devices=new Map(page.devices.map(device=>[device.id,device]));
  const socketNames=new Map(page.devices.flatMap(device=>device.ports.map(port=>[endpointKey({deviceId:device.id,portId:port.id}),port] as const)));
  const map=new Map<string,Mapping[]>();
  const converters=new Map(page.devices.filter(device=>device.hardware?.kind==='manufacturer'&&device.category==='Video Converters'&&
    device.hardware.profile.internalLinks?.some(link=>link.kind==='fixed')).map(device=>[device.id,device]));
  const incoming=converters.size?new Map(page.cables.filter(cable=>converters.has(cable.to.deviceId)).map(cable=>[endpointKey(cable.to),cable])):undefined;

  function convertedLabel(endpoint:Endpoint,outputSignal:string,seen:ReadonlySet<string>):string|undefined{
    const key=endpointKey(endpoint),device=converters.get(endpoint.deviceId);
    if(!device||seen.has(key)||seen.size>=4)return;
    const port=socketNames.get(key);
    if(!port?.key)return;
    const candidates=(device.hardware!.profile.internalLinks??[]).filter(link=>link.kind==='fixed'&&link.toKey===port.key).flatMap(link=>{
      const input=device.ports.find(port=>port.key===link.fromKey);
      if(!input)return [];
      const upstream=incoming?.get(endpointKey({deviceId:device.id,portId:input.id}));
      if(!upstream)return [];
      if(isOpticalSdi(outputSignal)&&opticalRate(upstream.signal)!==outputSignal)return [];
      if(isCopperSdi(outputSignal)&&isOpticalSdi(upstream.signal)&&opticalRate(outputSignal)!==upstream.signal)return [];
      if(isCopperSdi(outputSignal)&&isCopperSdi(upstream.signal)&&opticalRate(outputSignal)!==opticalRate(upstream.signal))return [];
      return [{input,upstream}];
    });
    if(candidates.length!==1)return;
    const {input,upstream}=candidates[0]!;
    return input.signalLabel??socketNames.get(endpointKey(upstream.from))?.signalLabel??
      convertedLabel(upstream.from,upstream.signal,new Set([...seen,key]));
  }
  for(const cable of page.cables) {
    for(const rule of [{here:cable.from,other:cable.to,direction:'Destination'},{here:cable.to,other:cable.from,direction:'Source'}] as const) {
      const device=devices.get(rule.other.deviceId), port=socketNames.get(endpointKey(rule.other));
      if(!device || !port) continue;
      const key=endpointKey(rule.here), list=map.get(key)??[];
      const portName=portText(port);
      const derived=rule.direction==='Source'&&!port.signalLabel&&converters.has(device.id)?convertedLabel(rule.other,cable.signal,new Set()):undefined;
      list.push({direction:rule.direction,other:rule.other,label:device.name+' · '+portName,deviceName:device.name,portName,
        signalLabel:rule.direction==='Source'?(port.signalLabel??derived):undefined,converterDerived:derived!==undefined,cable});
      map.set(key,list);
    }
  }
  return map;
}
export function cableCaption(cable: Cable) {
  return cable.label || cable.name;
}
export function mappingFor(map:Map<string,Mapping[]>,device:Device,port:Port) {
  return map.get(endpointKey({deviceId:device.id,portId:port.id}))??emptyLinks;
}
