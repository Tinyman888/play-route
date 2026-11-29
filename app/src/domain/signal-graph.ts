import { physicalPort } from './hardware';
import { plannedAdaptation } from './passive-adapters';
import { deviceProcessing, processingSignals, type Processing, type ProcessingIssue } from './signal-processing';
import { isOpticalSdi, opticalMismatch } from './signal-format';
import { atemPorts, videohubPorts } from './internal-routing';
import type { Device, Endpoint, Page, Port } from './model';

type BusEndpoint = {deviceId:string;busKey:string};
export type SignalAddress = Endpoint | BusEndpoint;
export type SignalEdge = { kind:'cable'; cableId:string; from:Endpoint; to:Endpoint; signal:string; passiveAdaptation?:string } |
  { kind:'fixed'; from:Endpoint; to:Endpoint; processing:Processing; signals:ReturnType<typeof processingSignals> } |
  { kind:'crosspoint'; from:Endpoint; to:Endpoint } |
  { kind:'bus-selection'; from:Endpoint; to:BusEndpoint } |
  { kind:'aux-assignment'; from:SignalAddress; to:Endpoint };
export type TraceDirection = 'upstream'|'downstream';
export function signalEndpointKey(address: SignalAddress) {
  const prefix = address.deviceId.length+':'+address.deviceId;
  return 'portId' in address ? prefix+'p'+address.portId : prefix+'b'+address.busKey;
}
type SignalPort = {role:Port['role']; configurable:boolean};
export type BlockedProcessing = {from:Endpoint; processing:Processing};
export type SignalIndex = {
  physical: Map<string,Port>;
  blockedProcessing: Map<string,BlockedProcessing[]>;
  incoming: Map<string, SignalEdge[]>;
  outgoing: Map<string, SignalEdge[]>;
  ports: Map<string, SignalPort>;
  buses: Set<string>;
  issues: Map<string, Set<ProcessingIssue>>;
  cables: Map<string, Extract<SignalEdge,{kind:'cable'}>>;
};

function buildSignalIndex(page: Page): SignalIndex {
  const index: SignalIndex = {physical:new Map(), blockedProcessing:new Map(), incoming:new Map(), outgoing:new Map(), ports:new Map(), buses:new Set(), issues:new Map(), cables:new Map()};
  const known = (key:string) => index.ports.has(key) || index.buses.has(key);
  function add(edge: SignalEdge) {
    const from = signalEndpointKey(edge.from), to = signalEndpointKey(edge.to);
    if (!known(from) || !known(to)) return;
    if (edge.kind==='cable') index.cables.set(edge.cableId,edge);
    const out = index.outgoing.get(from), into = index.incoming.get(to);
    if (out) out.push(edge); else index.outgoing.set(from, [edge]);
    if (into) into.push(edge); else index.incoming.set(to, [edge]);
  }
  const issue = (key:string, reason:ProcessingIssue) => {
    const reasons=index.issues.get(key) ?? new Set<ProcessingIssue>();
    reasons.add(reason);
    index.issues.set(key,reasons);
  };
  const physical = index.physical;
  for (const device of page.devices) for (const port of device.ports) {
    if (physicalPort(port)) physical.set(signalEndpointKey({deviceId:device.id,portId:port.id}),port);
  }
  const incomingSignals=new Map<string,string[]>(), outgoingSignals=new Map<string,string[]>();
  const cableEdges:SignalEdge[]=[];
  for (const {id:cableId,from,to,signal} of page.cables) {
    const fromKey=signalEndpointKey(from),toKey=signalEndpointKey(to);
    const source=physical.get(fromKey),target=physical.get(toKey);
    if (isOpticalSdi(signal) || source?.optical || target?.optical) {
      if (!source || !target || opticalMismatch(source,target) ||
          !source.capabilities.includes(signal) || !target.capabilities.includes(signal)) {
        issue(fromKey,'incompatible-processing');
        issue(toKey,'incompatible-processing');
        continue;
      }
    }
    for (const [map,key] of [[outgoingSignals,fromKey],[incomingSignals,toKey]] as const) {
      const signals=map.get(key);
      if (signals) signals.push(signal); else map.set(key,[signal]);
    }
    const adapter=plannedAdaptation(source,target,signal,source?.format ?? target?.format);
    cableEdges.push({kind:'cable',cableId,from,to,signal,...(adapter ? {passiveAdaptation:adapter.label} : {})});
  }
  for (const device of page.devices) {
    const videohub = videohubPorts(device), atem = atemPorts(device);
    const numbered = videohub ?? atem;
    const configurable = new Set([...(numbered?.inputs ?? []), ...(numbered?.outputs ?? [])].map(port => port.id));
    const bus = (busKey:string):BusEndpoint => ({deviceId:device.id,busKey});
    for (const {key} of atem?.buses ?? []) index.buses.add(signalEndpointKey(bus(key)));
    const ports = new Map<string, Port>();
    const endpoint = (port: Port) => ({deviceId:device.id, portId:port.id});
    for (const port of device.ports) {
      index.ports.set(signalEndpointKey(endpoint(port)), {role:port.role, configurable:configurable.has(port.id)});
      if (port.key && physicalPort(port)) ports.set(port.key, port);
    }
    const {paths,unknown}=deviceProcessing(device,ports);
    for (const port of unknown) issue(signalEndpointKey(endpoint(port)),'configuration-unknown');
    const videoFeeds=new Set<string>();
    const embeddedAudio=new Set<string>();
    for (const path of paths) {
      const {processing}=path;
      const from=endpoint(path.from),to=endpoint(path.to);
      const fromKey=signalEndpointKey(from),toKey=signalEndpointKey(to);
      const attached=incomingSignals.get(fromKey);
      const signals=processingSignals(path,attached,outgoingSignals.get(toKey));
      if (!signals.length) {
        const blocked=index.blockedProcessing.get(toKey) ?? [];
        blocked.push({from,processing});
        index.blockedProcessing.set(toKey,blocked);
        issue(fromKey,'incompatible-processing');
        issue(toKey,'incompatible-processing');
        continue;
      }
      if (processing.kind==='embedding') {
        if (processing.contribution==='video' && attached?.length) videoFeeds.add(toKey);
        if (processing.contribution==='audio') embeddedAudio.add(toKey);
      }
      add({kind:'fixed',from,to,processing,signals});
    }
    for (const key of embeddedAudio) {
      if (!videoFeeds.has(key)) issue(key,'video-feed-missing');
    }
    if (videohub && device.internalRouting?.kind === 'crosspoints') {
      const inputs = new Map(videohub.inputs.map(port => [port.key, port]));
      const outputs = new Map(videohub.outputs.map(port => [port.key, port]));
      for (const {inputKey, outputKey} of device.internalRouting.assignments) {
        const from = inputs.get(inputKey), to = outputs.get(outputKey);
        if (from && to) add({kind:'crosspoint', from:endpoint(from), to:endpoint(to)});
      }
    }
    if (atem && device.internalRouting?.kind === 'atem') {
      for (const {inputKey,busKey} of device.internalRouting.buses) {
        const from = ports.get(inputKey);
        if (from) add({kind:'bus-selection',from:endpoint(from),to:bus(busKey)});
      }
      for (const {outputKey,source} of device.internalRouting.outputs) {
        const to = ports.get(outputKey);
        const input = source.kind === 'input' ? ports.get(source.inputKey) : undefined;
        const from = source.kind === 'bus' ? bus(source.busKey) : input && endpoint(input);
        if (from && to) add({kind:'aux-assignment',from,to:endpoint(to)});
      }
    }
  }
  for (const edge of cableEdges) add(edge);
  return index;
}

function samePortTopology(old: Port, next: Port) {
  return old === next || (old.id === next.id && old.key === next.key && old.role === next.role &&
    old.informational === next.informational && old.logical === next.logical &&
    old.connector === next.connector && old.compatibility === next.compatibility &&
    (old.modes === next.modes || old.modes?.length === next.modes?.length &&
      old.modes?.every((mode,index) => mode === next.modes?.[index])) && old.format === next.format && old.optical === next.optical &&
    (old.videoFormats === next.videoFormats || old.videoFormats?.length === next.videoFormats?.length &&
      old.videoFormats?.every((format,index) => format === next.videoFormats?.[index])) &&
    old.capabilities.length === next.capabilities.length && old.capabilities.every((signal,index) => signal === next.capabilities[index]));
}

function sameDeviceTopology(old: Device, next: Device) {
  return old === next || (old.id === next.id && old.hardware === next.hardware && old.internalRouting === next.internalRouting &&
    (old.ports === next.ports || old.ports.length === next.ports.length && old.ports.every((port,index) => samePortTopology(port,next.ports[index]!))));
}

function sameCableTopology(old: Page['cables'][number], next: Page['cables'][number]) {
  return old === next || (old.id === next.id && old.signal === next.signal &&
    old.from.deviceId === next.from.deviceId && old.from.portId === next.from.portId &&
    old.to.deviceId === next.to.deviceId && old.to.portId === next.to.portId);
}

export function createSignalIndexCache() {
  let previous: {page:Page; index:SignalIndex} | undefined;
  return (page: Page): SignalIndex => {
    if (previous?.page === page) return previous.index;
    const priorPage = previous?.page;
    const unchanged = priorPage &&
      (page.cables === priorPage.cables || page.cables.length === priorPage.cables.length &&
        priorPage.cables.every((cable,index) => sameCableTopology(cable,page.cables[index]!))) &&
      (page.devices === priorPage.devices || page.devices.length === priorPage.devices.length &&
        priorPage.devices.every((device,index) => sameDeviceTopology(device,page.devices[index]!)));
    const index = unchanged && previous ? previous.index : buildSignalIndex(page);
    previous = {page,index};
    return index;
  };
}

export function traceSignal(index: SignalIndex, start: SignalAddress, direction: TraceDirection) {
  const edges: SignalEdge[] = [], cycles: SignalEdge[] = [];
  const unresolved: {endpoint:SignalAddress; reason:'missing'|'unknown'|'unconfigured'|'composition-unknown'|ProcessingIssue|'redundant-source-unknown'}[] = [];
  const visited = new Set<string>(), active = new Set<string>();
  const forward = direction === 'downstream';
  const links = forward ? index.outgoing : index.incoming;
  const stack: {key:string; edges:SignalEdge[]; offset:number}[] = [];

  function enter(endpoint: SignalAddress, key: string) {
    visited.add(key);
    const port = index.ports.get(key), adjacent = links.get(key) ?? [];
    const issues=index.issues.get(key);
    for (const reason of issues ?? []) unresolved.push({endpoint,reason});
    if (index.incoming.get(key)?.some(edge=>edge.kind==='fixed' && 'selection' in edge.processing))
      unresolved.push({endpoint,reason:'redundant-source-unknown'});
    if (index.buses.has(key)) {
      unresolved.push({endpoint, reason:'composition-unknown'});
      if (!index.incoming.has(key)) unresolved.push({endpoint, reason:'unconfigured'});
    } else if (!port) unresolved.push({endpoint, reason:'missing'});
    else if (!issues?.size && (forward ? port.role !== 'output' : port.role !== 'input') && !adjacent.some(edge => edge.kind !== 'cable'))
      unresolved.push({endpoint, reason:port.configurable ? 'unconfigured' : 'unknown'});
    active.add(key);
    stack.push({key, edges:adjacent, offset:0});
  }

  enter(start, signalEndpointKey(start));
  while (stack.length) {
    const frame = stack[stack.length - 1]!;
    const edge = frame.edges[frame.offset++];
    if (!edge) {
      active.delete(frame.key);
      stack.pop();
      continue;
    }
    edges.push(edge);
    const next = forward ? edge.to : edge.from, key = signalEndpointKey(next);
    if (active.has(key)) cycles.push(edge);
    else if (!visited.has(key)) enter(next, key);
  }
  return {edges, cycles, unresolved};
}
