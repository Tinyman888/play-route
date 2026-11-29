import type { Cable, Endpoint, Page } from './model';
import { endpointPort } from './model';
import { physicalPort } from './hardware';
import { createSignalIndexCache, signalEndpointKey, traceSignal, type SignalAddress, type SignalEdge, type TraceDirection } from './signal-graph';

export type TraceOrigin = {kind:'port'; endpoint:Endpoint} | {kind:'cable'; id:string};
export type TraceMode = TraceDirection|'both';
export type TraceFocus = {
  cables:ReadonlySet<string>;
  devices:ReadonlySet<string>;
  ports:ReadonlyMap<string,ReadonlySet<string>>;
};
type Index = ReturnType<ReturnType<typeof createSignalIndexCache>>;

export function resolveTraceOrigin(page:Page,origin:TraceOrigin):Cable|Endpoint|undefined {
  if (origin.kind==='cable') return page.cables.find(cable=>cable.id===origin.id);
  const port=endpointPort(page,origin.endpoint);
  if (port && physicalPort(port)) return origin.endpoint;
}

export function describeTrace(index:Index, anchor:Cable|Endpoint, mode:TraceMode) {
  const edges=new Set<SignalEdge>(), cycles=new Set<SignalEdge>();
  const issues=new Map<string,ReturnType<typeof traceSignal>['unresolved'][number]>();
  const ports=new Map<string,Set<string>>(), devices=new Set<string>(), cables=new Set<string>();
  const terminals={upstream:[] as SignalAddress[],downstream:[] as SignalAddress[]};
  const mark=(address:SignalAddress)=>{
    devices.add(address.deviceId);
    if (!('portId' in address)) return;
    const devicePorts=ports.get(address.deviceId) ?? new Set<string>();
    devicePorts.add(address.portId);
    ports.set(address.deviceId,devicePorts);
  };
  const markEdge=(edge:SignalEdge)=>{
    edges.add(edge); mark(edge.from); mark(edge.to);
    if (edge.kind==='cable') cables.add(edge.cableId);
  };
  const note=(endpoint:SignalAddress,reason:ReturnType<typeof traceSignal>['unresolved'][number]['reason'])=>{
    issues.set(signalEndpointKey(endpoint)+'|'+reason,{endpoint,reason});
  };
  if ('from' in anchor) {
    const edge=index.cables.get(anchor.id);
    mark(anchor.from); mark(anchor.to); cables.add(anchor.id);
    if (edge) markEdge(edge);
    else {
      note(anchor.to,'incompatible-processing');
      return {edges:[...edges],cycles:[...cycles],issues:[...issues.values()],terminals,focus:{ports,devices,cables}};
    }
  }
  for (const direction of ['upstream','downstream'] as const) {
    if (mode!=='both' && mode!==direction) continue;
    const start='from' in anchor ? direction==='upstream' ? anchor.from : anchor.to : anchor;
    mark(start);
    const trace=traceSignal(index,start,direction);
    const traversed=new Set<string>();
    const visited=new Map<string,SignalAddress>();
    visited.set(signalEndpointKey(start),start);
    for (const edge of trace.edges) {
      markEdge(edge);
      const [from,to]=direction==='upstream' ? [edge.to,edge.from] : [edge.from,edge.to];
      traversed.add(signalEndpointKey(from));
      visited.set(signalEndpointKey(to),to);
    }
    for (const edge of trace.cycles) cycles.add(edge);
    for (const {endpoint,reason} of trace.unresolved) {
      note(endpoint,reason);
    }
    terminals[direction]=[...visited].filter(([key])=>!traversed.has(key)).map(([,address])=>address);
  }
  return {edges:[...edges],cycles:[...cycles],issues:[...issues.values()],terminals,focus:{ports,devices,cables}};
}
export type TraceDescription=ReturnType<typeof describeTrace>;
