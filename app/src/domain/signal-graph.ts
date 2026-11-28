import { physicalPort } from './hardware';
import { videohubPorts } from './internal-routing';
import type { Device, Endpoint, Page, Port } from './model';

export type SignalEdge = { kind:'cable'; cableId:string; from:Endpoint; to:Endpoint; signal:string } |
  { kind:'fixed'|'crosspoint'; from:Endpoint; to:Endpoint };
export type TraceDirection = 'upstream'|'downstream';
const signalEndpointKey = ({deviceId,portId}: Endpoint) => deviceId.length+':'+deviceId+portId;
type SignalPort = {role:Port['role']; configurable:boolean};
type SignalIndex = {
  incoming: Map<string, SignalEdge[]>;
  outgoing: Map<string, SignalEdge[]>;
  ports: Map<string, SignalPort>;
};

function fixedLinks(device: Device) {
  return device.hardware?.kind === 'manufacturer' ? device.hardware.profile.internalLinks : undefined;
}

function buildSignalIndex(page: Page): SignalIndex {
  const index: SignalIndex = {incoming:new Map(), outgoing:new Map(), ports:new Map()};
  function add(edge: SignalEdge) {
    const from = signalEndpointKey(edge.from), to = signalEndpointKey(edge.to);
    if (!index.ports.has(from) || !index.ports.has(to)) return;
    const out = index.outgoing.get(from), into = index.incoming.get(to);
    if (out) out.push(edge); else index.outgoing.set(from, [edge]);
    if (into) into.push(edge); else index.incoming.set(to, [edge]);
  }
  for (const device of page.devices) {
    const videohub = videohubPorts(device);
    const configurable = new Set([...(videohub?.inputs ?? []), ...(videohub?.outputs ?? [])].map(port => port.id));
    const ports = new Map<string, Port>();
    const endpoint = (port: Port) => ({deviceId:device.id, portId:port.id});
    for (const port of device.ports) {
      index.ports.set(signalEndpointKey(endpoint(port)), {role:port.role, configurable:configurable.has(port.id)});
      if (port.key && physicalPort(port)) ports.set(port.key, port);
    }
    for (const link of fixedLinks(device) ?? []) {
      if (link.kind !== 'fixed') continue;
      const from = ports.get(link.fromKey), to = ports.get(link.toKey);
      if (from && to && from.role !== 'output' && to.role !== 'input')
        add({kind:'fixed', from:endpoint(from), to:endpoint(to)});
    }
    if (videohub && device.internalRouting) {
      const inputs = new Map(videohub.inputs.map(port => [port.key, port]));
      const outputs = new Map(videohub.outputs.map(port => [port.key, port]));
      for (const {inputKey, outputKey} of device.internalRouting.assignments) {
        const from = inputs.get(inputKey), to = outputs.get(outputKey);
        if (from && to) add({kind:'crosspoint', from:endpoint(from), to:endpoint(to)});
      }
    }
  }
  for (const {id:cableId, from, to, signal} of page.cables) add({kind:'cable', cableId, from, to, signal});
  return index;
}

function samePortTopology(old: Port, next: Port) {
  return old === next || (old.id === next.id && old.key === next.key && old.role === next.role &&
    old.informational === next.informational && old.logical === next.logical &&
    old.connector === next.connector && old.format === next.format &&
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

export function traceSignal(index: SignalIndex, start: Endpoint, direction: TraceDirection) {
  const edges: SignalEdge[] = [], cycles: SignalEdge[] = [];
  const unresolved: {endpoint:Endpoint; reason:'missing'|'unknown'|'unconfigured'}[] = [];
  const visited = new Set<string>(), active = new Set<string>();
  const forward = direction === 'downstream';
  const links = forward ? index.outgoing : index.incoming;
  const stack: {key:string; edges:SignalEdge[]; offset:number}[] = [];

  function enter(endpoint: Endpoint, key: string) {
    visited.add(key);
    const port = index.ports.get(key), adjacent = links.get(key) ?? [];
    if (!port) unresolved.push({endpoint, reason:'missing'});
    else if ((forward ? port.role !== 'output' : port.role !== 'input') && !adjacent.some(edge => edge.kind !== 'cable'))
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
