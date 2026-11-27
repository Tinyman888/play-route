import { indexLinks,inspectReconnect,validateLink,withoutCables,type CableEnd } from './commands';
import { endpointKey } from './mapping';
import { convertibleConnectors } from './conversion';
import { endpointPort, sameEndpoint,type Cable,type Endpoint,type Page } from './model';

export type TargetFeedback={status:'available'|'occupied'|'incompatible'|'irrelevant';message:string};
export function connectionTargets(page:Page,source:Endpoint|null,reconnect?:{cable:Cable;end:CableEnd}){
  const feedback=new Map<string,TargetFeedback>();
  const reveal=new Map<string,Set<string>>();
  if(!source&&!reconnect)return {feedback,reveal};
  const eligible=reconnect?withoutCables(page,[reconnect.cable.id]):page;
  const index=indexLinks(eligible);
  const fixed=endpointPort(page,source??reconnect!.cable[reconnect!.end==='from'?'to':'from']);
  for(const device of page.devices){
    for(const port of device.ports){
      const endpoint={deviceId:device.id,portId:port.id};
      const direction=reconnect?.end==='from'?'input':'output';
      if(port.logical||port.informational||port.role===direction||!!source&&sameEndpoint(source,endpoint))continue;
      const verdict=reconnect?inspectReconnect(eligible,reconnect.cable,reconnect.end,endpoint,index):validateLink(page,source!,endpoint,false,index);
      const available=verdict.ok||!reconnect&&verdict.code==='loopback';
      const occupied=!verdict.ok&&(verdict.code==='capacity'||verdict.code==='duplicate'||verdict.code==='mode'&&verdict.message.includes('already in use'));
      const status=available?'available':occupied?'occupied':'incompatible';
      feedback.set(endpointKey(endpoint),{status,message:verdict.ok?verdict.adapter?.label??'Available':verdict.message});
      const convertible=!verdict.ok&&['connector','format','profile'].includes(verdict.code)&&convertibleConnectors(fixed,port);
      if(available||occupied||convertible){
        const ports=reveal.get(device.id)??new Set<string>();
        ports.add(port.id);reveal.set(device.id,ports);
      }
    }
  }
  return {feedback,reveal};
}
