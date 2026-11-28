import { videohubProfiles } from './manufacturers';
import type { Crosspoint, Device, InternalRouting, Port } from './model';
import type { Socket } from './hardware';

const supportedProfiles = new Map(videohubProfiles.map(profile => [profile.id, profile]));
type VideohubPort = Port & {key:string};

function matchesSocket(port: Port | Socket, socket: Socket) {
  return port.key === socket.key && port.label === socket.label && port.role === socket.role &&
    port.connector === socket.connector && port.capacity === socket.capacity &&
    !!port.logical === !!socket.logical && !!port.informational === !!socket.informational &&
    port.exclusive === socket.exclusive && !port.modes?.length &&
    port.capabilities.length === socket.capabilities.length &&
    socket.capabilities.every((signal,index) => signal === port.capabilities[index]);
}

export function videohubPorts(device: Device) {
  const hardware = device.hardware;
  if (hardware?.kind !== 'manufacturer' || hardware.profile.kind !== 'manufacturer') return;
  const supported = supportedProfiles.get(hardware.profileId);
  if (!supported || hardware.profile.id !== supported.id || hardware.profile.version !== supported.version ||
      hardware.profile.sockets.length !== supported.sockets.length ||
      !supported.sockets.every((socket,index) => matchesSocket(hardware.profile.sockets[index]!,socket)) ||
      device.ports.length !== supported.sockets.length) return;
  const byKey = new Map(device.ports.map(port => [port.key, port]));
  const inputs: VideohubPort[] = [], outputs: VideohubPort[] = [];
  for (const socket of supported.sockets) {
    const port = byKey.get(socket.key);
    if (!port || !matchesSocket(port,socket)) return;
    if (socket.key.startsWith('sdi-input-')) inputs.push(port as VideohubPort);
    if (socket.key.startsWith('sdi-output-')) outputs.push(port as VideohubPort);
  }
  return { inputs, outputs };
}

export type CrosspointChange = { outputKey: string; inputKey: string | null };

function checkedCrosspoints(device: Device, changes: readonly CrosspointChange[], base: readonly Crosspoint[]): InternalRouting | undefined {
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
  const current = device.internalRouting;
  if (current?.assignments.length === ordered.length && ordered.every((row,index) =>
    row.outputKey === current.assignments[index]?.outputKey && row.inputKey === current.assignments[index]?.inputKey)) return current;
  return {kind:'crosspoints', assignments:ordered};
}

export function validateCrosspoints(device: Device, assignments: readonly Crosspoint[]) {
  return checkedCrosspoints(device,assignments,[]);
}

export function updateCrosspoints(device: Device, changes: readonly CrosspointChange[]) {
  return checkedCrosspoints(device,changes,device.internalRouting?.assignments ?? []);
}

export function retainCrosspoints(previous: Device, next: Device): Device {
  let internalRouting: InternalRouting | undefined;
  if (previous.internalRouting && previous.hardware?.profileId === next.hardware?.profileId && videohubPorts(next))
    internalRouting = validateCrosspoints({...next, internalRouting:previous.internalRouting},previous.internalRouting.assignments);
  return internalRouting === next.internalRouting ? next : {...next, internalRouting};
}
