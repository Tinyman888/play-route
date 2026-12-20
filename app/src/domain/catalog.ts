import { type Device, type Domain, type Point, type Port, type Role, id, signals, worldPoint } from './model';

export type Template = { id: string; name: string; prefix: string; category: string; domain: Domain; ports: Omit<Port, 'id'>[] };
const port = (label: string, role: Role, connector: string, capabilities: string[], order = 0): Omit<Port, 'id'> =>
  ({ label, role, connector, capabilities, order, side: role === 'output' ? 'right' : 'left', capacity: 1 });

export const catalog: Template[] = [
  { id: 'camera', name: 'SDI Camera', prefix: 'CAM', category: 'Camera', domain: 'video', ports: [port('SDI OUT', 'output', 'BNC', ['sdi3g'])] },
  { id: 'switcher', name: 'Production Switcher', prefix: 'SW', category: 'Switcher', domain: 'video', ports: [
    port('SDI IN 1', 'input', 'BNC', ['sdi3g']), port('SDI IN 2', 'input', 'BNC', ['sdi3g'], 1), port('SDI IN 3', 'input', 'BNC', ['sdi3g'], 2), port('PROGRAM', 'output', 'BNC', ['sdi3g']), port('MULTIVIEW', 'output', 'BNC', ['sdi3g'], 1),
  ] },
  { id: 'monitor', name: 'SDI Monitor', prefix: 'MON', category: 'Display', domain: 'video', ports: [port('SDI IN', 'input', 'BNC', ['sdi3g', 'sdi12g'])] },
  { id: 'recorder', name: 'Program Recorder', prefix: 'REC', category: 'Recorder', domain: 'video', ports: [port('SDI IN', 'input', 'BNC', ['sdi3g'])] },
  { id: 'hdmi-source', name: 'HDMI Source', prefix: 'SRC', category: 'Computer', domain: 'video', ports: [port('HDMI OUT', 'output', 'HDMI', ['hdmi'])] },
  { id: 'hdmi-monitor', name: 'HDMI Display', prefix: 'DSP', category: 'Display', domain: 'video', ports: [port('HDMI IN', 'input', 'HDMI', ['hdmi'])] },
  { id: 'converter', name: 'HDMI to SDI Converter', prefix: 'CVI', category: 'Converter', domain: 'video', ports: [
    port('HDMI IN', 'input', 'HDMI', ['hdmi']), port('SDI OUT', 'output', 'BNC', ['sdi3g']),
  ] },
  { id: 'mixer', name: 'Audio Mixer', prefix: 'MIX', category: 'Audio', domain: 'audio', ports: [
    port('MIC IN', 'input', 'XLR', ['analog', 'mic']), port('LINE OUT', 'output', 'XLR', ['analog']), port('DANTE', 'bidirectional', 'RJ45', ['dante', 'aes67'], 1),
  ] },
  { id: 'microphone', name: 'Microphone', prefix: 'MIC', category: 'Audio', domain: 'audio', ports: [
    port('MIC OUT', 'output', 'XLR', ['mic']),
  ] },
  { id: 'audio-floor', name: 'Audio Floor', prefix: 'FLOOR', category: 'Audio', domain: 'audio', ports: [
    port('FLOOR FEED IN', 'input', 'XLR', ['analog']), port('FLOOR FEED OUT', 'output', 'XLR', ['analog']),
  ] },
  { id: 'speaker', name: 'Audio Monitor', prefix: 'AUD', category: 'Audio', domain: 'audio', ports: [port('LINE IN', 'input', 'XLR', ['analog'])] },
  { id: 'network', name: 'Network Switch', prefix: 'NET', category: 'Network', domain: 'network', ports: [
    port('LAN 1', 'bidirectional', 'RJ45', ['ethernet']), port('LAN 2', 'bidirectional', 'RJ45', ['ethernet'], 1), port('LAN 3', 'bidirectional', 'RJ45', ['ethernet'], 2),
  ] },
  { id: 'sync', name: 'Reference Generator', prefix: 'REF', category: 'Sync', domain: 'sync', ports: [port('REF OUT', 'output', 'BNC', ['ref'])] },
  { id: 'tally', name: 'Tally Interface', prefix: 'TLY', category: 'Control', domain: 'control', ports: [port('GPI IN', 'input', 'DB-9', ['gpio']), port('GPO OUT', 'output', 'DB-9', ['gpio'])] },
];
export function newDevice(template: Template, at: Point, takenCodes: string[]): Device {
  let number = 1;
  while (takenCodes.includes(template.prefix + '-' + String(number).padStart(2, '0'))) number++;
  return {
    id: id(), templateId: template.id, name: template.name, code: template.prefix + '-' + String(number).padStart(2, '0'),
    category: template.category, at: worldPoint(at), ports: template.ports.map(proto => ({ ...proto, id: id(), capabilities: [...proto.capabilities] })),
  };
}
export const deviceDomain = (device: Device): Domain =>
  device.hardware?.profile.domain ?? catalog.find(template => template.id === device.templateId)?.domain ?? signals[device.ports[0]?.capabilities[0] ?? '']?.domain ?? 'video';
