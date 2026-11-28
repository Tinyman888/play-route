import { atemRoutingProfiles, videohubProfiles } from './manufacturers';
import type { AtemRouting, AtemSource, Crosspoint, Device, InternalRouting, Port } from './model';
import type { HardwareProfile, Socket } from './hardware';

const supportedProfiles = new Map(videohubProfiles.map(profile => [profile.id, profile]));
const supportedAtems = new Map(atemRoutingProfiles.map(item => [item.profile.id,item]));
type SdiPort = Port & {key:string};

function matchesSocket(port: Port | Socket, socket: Socket) {
  return port.key === socket.key && port.label === socket.label && port.role === socket.role &&
    port.connector === socket.connector && port.capacity === socket.capacity &&
    !!port.logical === !!socket.logical && !!port.informational === !!socket.informational &&
    port.exclusive === socket.exclusive && !port.modes?.length &&
    port.capabilities.length === socket.capabilities.length &&
    socket.capabilities.every((signal,index) => signal === port.capabilities[index]);
}

function numberedSdiPorts(device: Device, supported: HardwareProfile | undefined) {
  const hardware = device.hardware;
  if (hardware?.kind !== 'manufacturer' || hardware.profile.kind !== 'manufacturer') return;
  if (!supported || hardware.profile.id !== supported.id || hardware.profile.version !== supported.version ||
      hardware.profile.sockets.length !== supported.sockets.length ||
      !supported.sockets.every((socket,index) => matchesSocket(hardware.profile.sockets[index]!,socket)) ||
      device.ports.length !== supported.sockets.length) return;
  const byKey = new Map(device.ports.map(port => [port.key, port]));
  const inputs: SdiPort[] = [], outputs: SdiPort[] = [];
  for (const socket of supported.sockets) {
    const port = byKey.get(socket.key);
    if (!port || !matchesSocket(port,socket)) return;
    if (socket.key.startsWith('sdi-input-')) inputs.push(port as SdiPort);
    if (socket.key.startsWith('sdi-output-')) outputs.push(port as SdiPort);
  }
  return { inputs, outputs };
}

export function videohubPorts(device: Device) {
  return numberedSdiPorts(device,supportedProfiles.get(device.hardware?.profileId ?? ''));
}

export function atemPorts(device: Device) {
  const match = supportedAtems.get(device.hardware?.profileId ?? '');
  const ports = numberedSdiPorts(device,match?.profile);
  if (!match || !ports) return;
  const buses = Array.from({length:match.meCount},(_,i) => i+1).flatMap(me =>
    (['Program','Preview'] as const).map(name => ({key:'me-'+me+'-'+name.toLowerCase(), label:'M/E '+me+' '+name})));
  return {...ports,buses};
}

export type CrosspointChange = { outputKey: string; inputKey: string | null };

function checkedCrosspoints(device: Device, changes: readonly CrosspointChange[], base: readonly Crosspoint[]): Extract<InternalRouting,{kind:'crosspoints'}> | undefined {
  const ports = videohubPorts(device);
  if (!ports) throw new Error('Internal routing is unavailable for this equipment profile.');
  const inputs = new Set(ports.inputs.map(port => port.key));
  const outputs = new Set(ports.outputs.map(port => port.key));
  const assigned = new Map(base.map(row => [row.outputKey,row.inputKey]));
  const changed = new Set<string>();
  for (const {inputKey, outputKey} of changes) {
    if (!outputs.has(outputKey) || (inputKey !== null && !inputs.has(inputKey)))
      throw new Error('Invalid Videohub crosspoint. Choose a numbered SDI input and output.');
    if (changed.has(outputKey)) throw new Error('A Videohub output can select only one input.');
    changed.add(outputKey);
    if (inputKey === null) assigned.delete(outputKey);
    else assigned.set(outputKey,inputKey);
  }
  const ordered = ports.outputs.flatMap(({key}) => {
    const inputKey = assigned.get(key);
    return inputKey ? [{outputKey:key, inputKey}] : [];
  });
  if (!ordered.length) return;
  const current = device.internalRouting?.kind === 'crosspoints' ? device.internalRouting : undefined;
  if (current?.assignments.length === ordered.length && ordered.every((row,index) =>
    row.outputKey === current.assignments[index]?.outputKey && row.inputKey === current.assignments[index]?.inputKey)) return current;
  return {kind:'crosspoints', assignments:ordered};
}

export function validateCrosspoints(device: Device, assignments: readonly Crosspoint[]) {
  return checkedCrosspoints(device,assignments,[]);
}

export function updateCrosspoints(device: Device, changes: readonly CrosspointChange[]) {
  const current = device.internalRouting;
  return checkedCrosspoints(device,changes,current?.kind === 'crosspoints' ? current.assignments : []);
}

export function sameAtemSource(a: AtemSource | undefined, b: AtemSource | undefined) {
  return a === b || (a?.kind === 'input' && b?.kind === 'input' && a.inputKey === b.inputKey) ||
    (a?.kind === 'bus' && b?.kind === 'bus' && a.busKey === b.busKey);
}

export function validateAtemRouting(device: Device, routing: AtemRouting): AtemRouting | undefined {
  const ports = atemPorts(device);
  if (!ports) throw new Error('Internal routing is unavailable for this ATEM equipment profile.');
  const inputs = new Set(ports.inputs.map(port => port.key));
  const busKeys = new Set(ports.buses.map(bus => bus.key));
  const outputKeys = new Set(ports.outputs.map(port => port.key));
  const busSources = new Map<string,string>();
  const outputSources = new Map<string,AtemSource>();
  for (const {busKey,inputKey} of routing.buses) {
    if (!busKeys.has(busKey) || !inputs.has(inputKey) || busSources.has(busKey))
      throw new Error('Invalid ATEM M/E selection. Each supported bus selects one numbered SDI input.');
    busSources.set(busKey,inputKey);
  }
  for (const {outputKey,source} of routing.outputs) {
    const validSource = source.kind === 'input' ? inputs.has(source.inputKey) :
      source.kind === 'bus' && busKeys.has(source.busKey);
    if (!outputKeys.has(outputKey) || !validSource || outputSources.has(outputKey))
      throw new Error('Invalid ATEM AUX assignment. Each numbered SDI output selects one input or supported M/E bus.');
    outputSources.set(outputKey,source);
  }
  const buses = ports.buses.flatMap(({key:busKey}) => {
    const inputKey = busSources.get(busKey);
    return inputKey ? [{busKey,inputKey}] : [];
  });
  const outputs = ports.outputs.flatMap(({key:outputKey}) => {
    const source = outputSources.get(outputKey);
    return source ? [{outputKey,source:{...source}}] : [];
  });
  if (!buses.length && !outputs.length) return;
  const current = device.internalRouting;
  if (current?.kind === 'atem' && current.buses.length === buses.length && current.outputs.length === outputs.length &&
    buses.every((bus,i) => bus.busKey === current.buses[i]!.busKey && bus.inputKey === current.buses[i]!.inputKey) &&
    outputs.every((output,i) => output.outputKey === current.outputs[i]!.outputKey && sameAtemSource(output.source,current.outputs[i]!.source))) return current;
  return {kind:'atem',buses,outputs};
}

export function validateInternalRouting(device: Device, routing: InternalRouting) {
  return routing.kind === 'atem' ? validateAtemRouting(device,routing) : validateCrosspoints(device,routing.assignments);
}

export function retainInternalRouting(previous: Device, next: Device): Device {
  const routing = previous.internalRouting;
  let internalRouting: InternalRouting | undefined;
  if (routing && previous.hardware?.profileId === next.hardware?.profileId &&
      (routing.kind === 'atem' ? atemPorts(next) : videohubPorts(next)))
    internalRouting = validateInternalRouting({...next,internalRouting:routing},routing);
  return internalRouting === next.internalRouting ? next : {...next,internalRouting};
}
