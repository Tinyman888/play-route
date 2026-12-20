import { physicalPort } from './hardware';
import { signals, type Device, type Port } from './model';

export const audioPcTemplate = 'linked-audio-pc';
export const plannedAudioConnector = 'Planned audio';

export type AudioDirection = 'input' | 'output';
export type AudioPortChoice = { kind: 'planned' } | { kind: 'physical'; portId: string };
export type PcAudioChoices = { sourceId: string; input?: AudioPortChoice; output?: AudioPortChoice };
export type AudioPcLink = PcAudioChoices & { deviceId: string };
export type AudioRouting = { sourcePageId: string; pcs: AudioPcLink[] };

export const audioDirections = ['input', 'output'] as const;
export const audioDirectionLabel = { input: 'Audio In', output: 'Audio Out' };
const audioSignals = Object.keys(signals).filter(signal => signals[signal]?.domain === 'audio');

export function isRoutingPc(device: Device) {
  return device.hardware?.kind === 'workstation' || device.category === 'Computer' || device.category === 'Workstations';
}

export function availableAudioPorts(device: Device, direction: AudioDirection) {
  return device.ports.filter(port => physicalPort(port) &&
    (port.role === direction || port.role === 'bidirectional') &&
    port.capabilities.some(signal => signals[signal]?.domain === 'audio'));
}

export function isPlannedAudio(port: Port) {
  return port.connector === plannedAudioConnector && (port.key === 'audio-input' || port.key === 'audio-output');
}

export function linkedAudioPort(direction: AudioDirection, id: string, physical?: Port, previous?: Port): Port {
  const label = audioDirectionLabel[direction];
  return {
    id,
    key: 'audio-' + direction,
    label: physical ? label + ' · ' + physical.label.slice(0, 47) : label + ' · Planned',
    role: direction,
    side: direction === 'input' ? 'left' : 'right',
    order: direction === 'input' ? 0 : 1,
    group: 'PC audio',
    connector: physical?.connector ?? plannedAudioConnector,
    capabilities: physical ? physical.capabilities.filter(signal => audioSignals.includes(signal)) : audioSignals,
    capacity: 1,
    signalLabel: previous?.signalLabel,
    notes: previous?.notes,
  };
}
