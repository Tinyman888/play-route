import { indexLinks,inspectReconnect,validateLink,withoutCables,type CableEnd } from './commands';
import { endpointKey } from './mapping';
import { convertibleConnectors } from './conversion';
import { endpointPort, sameEndpoint,type Cable,type Endpoint,type Page } from './model';

export type TargetFeedback={status:'available'|'converter'|'occupied'|'incompatible'|'irrelevant';message:string};
export function orderConnection(page:Page,start:Endpoint,target:Endpoint){
  const a=endpointPort(page,start),b=endpointPort(page,target);
  return a?.role==='input'||a?.role==='bidirectional'&&b?.role==='output'
    ? {from:target,to:start} : {from:start,to:target};
}

export function connectionTargets(page:Page,source:Endpoint|null,reconnect?:{cable:Cable;end:CableEnd},dragOrigin?:Endpoint|null){
  const feedback=new Map<string,TargetFeedback>();
  const reveal=new Map<string,Set<string>>();
  if(!source&&!reconnect&&!dragOrigin)return {feedback,reveal};
  const eligible=reconnect?withoutCables(page,[reconnect.cable.id]):page;
  const index=indexLinks(eligible);
  const fixed=endpointPort(page,source??dragOrigin??reconnect!.cable[reconnect!.end==='from'?'to':'from']);
  for(const device of page.devices){
    for(const port of device.ports){
      const endpoint={deviceId:device.id,portId:port.id};
      const direction=reconnect?.end==='from'?'input':'output';
      const origin=dragOrigin??source;
      if(port.logical||port.informational||(!dragOrigin&&port.role===direction)||origin&&sameEndpoint(origin,endpoint))continue;
      const {from,to}=dragOrigin?orderConnection(page,dragOrigin,endpoint):{from:source!,to:endpoint};
      const verdict=reconnect?inspectReconnect(eligible,reconnect.cable,reconnect.end,endpoint,index):validateLink(page,from,to,false,index);
      const available=verdict.ok||!reconnect&&verdict.code==='loopback';
      const occupied=!verdict.ok&&(verdict.code==='capacity'||verdict.code==='duplicate'||verdict.code==='mode'&&verdict.message.includes('already in use'));
      const convertible=!verdict.ok&&['connector','format','profile'].includes(verdict.code)&&convertibleConnectors(fixed,port);
      const requiresConverter=dragOrigin&&convertible;
      const status=available?'available':occupied?'occupied':requiresConverter?'converter':'incompatible';
      feedback.set(endpointKey(endpoint),{status,message:verdict.ok?verdict.adapter?.label??'Available':requiresConverter?'Converter required':verdict.message});
      if(available||occupied||convertible){
        const ports=reveal.get(device.id)??new Set<string>();
        ports.add(port.id);reveal.set(device.id,ports);
      }
    }
  }
  return {feedback,reveal};
}
