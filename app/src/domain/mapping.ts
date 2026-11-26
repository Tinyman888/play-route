import type { Cable, Device, Endpoint, Page, Port } from './model';
import { portText } from './hardware';

export type Mapping = { direction:'Source'|'Destination'; other:Endpoint; label:string; deviceName:string; portName:string; signalLabel?:string; cable:Cable };
const emptyLinks:Mapping[]=[];
export const endpointKey=(endpoint:Endpoint)=>endpoint.deviceId+'\u0000'+endpoint.portId;
export function deriveMapping(page:Page):Map<string,Mapping[]> {
  const devices=new Map(page.devices.map(device=>[device.id,device]));
  const socketNames=new Map(page.devices.flatMap(device=>device.ports.map(port=>[endpointKey({deviceId:device.id,portId:port.id}),port] as const)));
  const map=new Map<string,Mapping[]>();
  for(const cable of page.cables) {
    for(const rule of [{here:cable.from,other:cable.to,direction:'Destination'},{here:cable.to,other:cable.from,direction:'Source'}] as const) {
      const device=devices.get(rule.other.deviceId), port=socketNames.get(endpointKey(rule.other));
      if(!device || !port) continue;
      const key=endpointKey(rule.here), list=map.get(key)??[];
      const portName=portText(port);
      list.push({direction:rule.direction,other:rule.other,label:device.name+' · '+portName,deviceName:device.name,portName,
        signalLabel:rule.direction==='Source'?port.signalLabel:undefined,cable});
      map.set(key,list);
    }
  }
  return map;
}
export function cableCaption(cable:Cable,map:Map<string,Mapping[]>) {
  const user=cable.label||cable.name;
  const source=map.get(endpointKey(cable.to))?.find(entry=>entry.cable.id===cable.id&&entry.direction==='Source')?.signalLabel;
  return user&&source&&user!==source?user+' · '+source:user||source;
}
export function mappingFor(map:Map<string,Mapping[]>,device:Device,port:Port) {
  return map.get(endpointKey({deviceId:device.id,portId:port.id}))??emptyLinks;
}
