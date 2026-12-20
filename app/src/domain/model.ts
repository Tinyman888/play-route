import type { AudioRouting } from './audio-routing';

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type NodeSize = Partial<Size>;
export const NODE_SIZE_LIMIT = 64_000;
export function readNodeSize(value: unknown): NodeSize | undefined {
  if (!value || typeof value !== 'object') return;
  const axis = (size: unknown) => typeof size === 'number' && Number.isFinite(size) && size > 0
    ? Math.max(1, Math.min(NODE_SIZE_LIMIT, Math.round(size))) : undefined;
  const raw = value as NodeSize;
  const width = axis(raw.width), height = axis(raw.height);
  return width || height ? { width, height } : undefined;
}
export type Side = 'left' | 'right' | 'top' | 'bottom';
export type Role = 'input' | 'output' | 'bidirectional';
export type Domain = 'video' | 'audio' | 'network' | 'control' | 'sync' | 'power';
export type Port = { id: string; label: string; role: Role; side: Side; order: number; connector: string; capabilities: string[]; capacity: number;
  key?: string; group?: string; alias?: string; function?: string; component?: string; source?: string; modes?: Role[]; exclusive?: string; informational?: boolean; logical?: boolean; technical?: string; compatibility?: string;
  signalLabel?:string; notes?:string; format?:VideoFormat; videoFormats?:VideoFormat[]; optical?:OpticalInterface };
export type Crosspoint = { outputKey: string; inputKey: string };
export type AtemSource = { kind:'input'; inputKey:string } | { kind:'bus'; busKey:string };
export type AtemRouting = {
  kind:'atem';
  buses:readonly {busKey:string;inputKey:string}[];
  outputs:readonly {outputKey:string;source:AtemSource}[];
};
export type InternalRouting = { kind:'crosspoints'; assignments:readonly Crosspoint[] } | AtemRouting;
export type Device = { id: string; templateId: string; name: string; code: string; category: string; at: Point; ports: Port[];
  hardware?: Pick<HardwareProfile,'version'|'manufacturer'|'model'|'kind'|'provenance'|'components'|'workstation'> & { profileId:string; profile:HardwareProfile };
  headerColor?:string; nodeSize?:NodeSize; defaultMode?:DisplayMode; projection?: Projection; internalRouting?:InternalRouting };
export type Endpoint = { deviceId: string; portId: string };
export type Cable = { id: string; from: Endpoint; to: Endpoint; signal: string; acknowledgedLoopback?: true; name?:string; label?:string; color?:string; lengthMeters?:number };
export type EquipmentGroup = { id:string; name:string; deviceIds:string[]; color?:string };
export type Page = { id: string; title: string; devices: Device[]; cables: Cable[]; equipmentGroups?:EquipmentGroup[]; audioRouting?: AudioRouting };
export type ProjectPresentation = { modes?:Record<string,DisplayMode>; cableLabels?:boolean };
export const LEGACY_COMPATIBLE_SCHEMA = 4;
export const INTERNAL_ROUTING_SCHEMA = 5;
export const ATEM_ROUTING_SCHEMA = 6;
export const AUDIO_ROUTING_SCHEMA = 7;
export function routingSchema(routing?: InternalRouting) {
  return routing?.kind === 'atem' ? ATEM_ROUTING_SCHEMA : routing ? INTERNAL_ROUTING_SCHEMA : LEGACY_COMPATIBLE_SCHEMA;
}
export class UnsupportedProjectSchema extends Error {
  constructor() { super('Unsupported project version. Play Route can read versions 1 to 7.'); }
}
export function assertProjectSchema(version: unknown): asserts version is 1 | Project['schemaVersion'] {
  if (version !== 1 && version !== 2 && version !== 3 && version !== LEGACY_COMPATIBLE_SCHEMA &&
      version !== INTERNAL_ROUTING_SCHEMA && version !== ATEM_ROUTING_SCHEMA && version !== AUDIO_ROUTING_SCHEMA) throw new UnsupportedProjectSchema();
}
export type Project = { schemaVersion: 2 | 3 | 4 | 5 | 6 | 7; id: string; title: string; revision: number; updatedAt: string; pages: Page[]; presentation?:ProjectPresentation };
export type Theme = 'system' | 'light' | 'dark' | 'graphite' | 'olive';
export type View = { x: number; y: number; zoom: number };
export type Workspace = { pages: Record<string, string>; views: Record<string, View>; presentation?:Record<string,ProjectPresentation> };
export const videoFormats = [
  '480i59.94','576i50','720p50','720p59.94','720p60',
  '1080i50','1080i59.94','1080i60','1080p23.98','1080p24','1080p25','1080p29.97','1080p30','1080p50','1080p59.94','1080p60',
  '2160p23.98','2160p24','2160p25','2160p29.97','2160p30','2160p50','2160p59.94','2160p60',
] as const;
export type VideoFormat = typeof videoFormats[number];
export type OpticalInterface = {
  protocol:'SDI'|'Ethernet'; fiber:'Single-mode'|'Multimode'; connector:'Fiber LC'|'Fiber SC';
  topology:'Simplex'|'Duplex'; wavelength?:number; maxMeters?:number; pair:string;
};
export type Signal = { name: string; domain: Domain; medium: string; transport: string; profile: string };

export const domains: Record<Domain, string> = { video: 'Video', audio: 'Audio', network: 'Network', control: 'Control', sync: 'Sync', power: 'Power' };
export const signals: Record<string, Signal> = {
  sdisd: { name: 'SD-SDI', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: '270 Mbps' },
  sdihd: { name: 'HD-SDI', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: '1.5G' },
  sdi6g: { name: '6G-SDI', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: '6G' },
  sdi3ga: { name: '3G-SDI Level A', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: 'Level A' },
  asi: { name: 'DVB-ASI', domain: 'video', medium: 'Coaxial', transport: 'ASI', profile: 'DVB' },
  dp: { name: 'DisplayPort', domain: 'video', medium: 'Copper', transport: 'DisplayPort', profile: 'User-specified' },
  aes3: { name: 'AES/EBU audio', domain: 'audio', medium: 'Copper', transport: 'AES3', profile: 'Digital audio' },
  composite: { name: 'Composite video', domain: 'video', medium: 'Copper', transport: 'CVBS', profile: 'PAL / NTSC' },
  dvi: { name: 'DVI', domain: 'video', medium: 'Copper', transport: 'DVI', profile: 'User-specified' },
  vga: { name: 'VGA', domain: 'video', medium: 'Copper', transport: 'VGA', profile: 'Analog' },
  usb: { name: 'USB data', domain: 'control', medium: 'Copper', transport: 'USB', profile: 'Data' },
  trisync: { name: 'Tri-level sync', domain: 'sync', medium: 'Coaxial', transport: 'Reference', profile: 'Tri-level' },
  mic: { name: 'Microphone', domain: 'audio', medium: 'Copper', transport: 'Analog audio', profile: 'Mic level' },
  instrument: { name: 'Instrument', domain: 'audio', medium: 'Copper', transport: 'Analog audio', profile: 'Hi-Z' },
  phones: { name: 'Headphones', domain: 'audio', medium: 'Copper', transport: 'Analog audio', profile: 'Stereo headphone' },
  madi: { name: 'MADI', domain: 'audio', medium: 'Coaxial', transport: 'MADI', profile: 'AES10' },
  rs422: { name: 'RS-422 control', domain: 'control', medium: 'Copper', transport: 'RS-422', profile: 'Serial' },
  talkback: { name: 'Talkback', domain: 'audio', medium: 'Copper', transport: 'Talkback', profile: 'Pinout-specific' },
  mains: { name: 'AC mains (informational)', domain: 'power', medium: 'Copper', transport: 'AC', profile: 'Mains' },
  sdi3g: { name: '3G-SDI', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: '3G' },
  sdi12g: { name: '12G-SDI', domain: 'video', medium: 'Coaxial', transport: 'SDI', profile: '12G' },
  opticalSd: { name: 'Optical SD-SDI', domain: 'video', medium: 'Optical fiber', transport: 'Optical SDI', profile: '270 Mbps' },
  opticalHd: { name: 'Optical HD-SDI', domain: 'video', medium: 'Optical fiber', transport: 'Optical SDI', profile: '1.5G' },
  optical3g: { name: 'Optical 3G-SDI', domain: 'video', medium: 'Optical fiber', transport: 'Optical SDI', profile: '3G' },
  optical6g: { name: 'Optical 6G-SDI', domain: 'video', medium: 'Optical fiber', transport: 'Optical SDI', profile: '6G' },
  optical12g: { name: 'Optical 12G-SDI', domain: 'video', medium: 'Optical fiber', transport: 'Optical SDI', profile: '12G' },
  hdmi: { name: 'HDMI', domain: 'video', medium: 'Copper', transport: 'HDMI', profile: 'Baseband' },
  analog: { name: 'Analog audio', domain: 'audio', medium: 'Copper', transport: 'Analog', profile: 'Balanced mono' },
  dante: { name: 'Dante', domain: 'audio', medium: 'Copper', transport: 'Dante', profile: 'Network audio' },
  aes67: { name: 'AES67', domain: 'audio', medium: 'Copper', transport: 'AES67', profile: 'Network audio' },
  st2110: { name: 'SMPTE ST 2110', domain: 'network', medium: 'Twisted pair', transport: 'Ethernet', profile: '10 Gb IP media' },
  ethernet10g: { name: '10 Gb Ethernet', domain: 'network', medium: 'Twisted pair', transport: 'Ethernet', profile: '10GBASE-T' },
  ethernet: { name: '1 Gb Ethernet', domain: 'network', medium: 'Twisted pair', transport: 'Ethernet', profile: '1000BASE-T' },
  ref: { name: 'Black burst', domain: 'sync', medium: 'Coaxial', transport: 'Analog reference', profile: 'Black burst' },
  ltc: { name: 'LTC timecode', domain: 'sync', medium: 'Copper', transport: 'LTC', profile: 'Timecode' },
  gpio: { name: 'GPIO tally', domain: 'control', medium: 'Copper', transport: 'GPIO', profile: 'Contact closure' },
  dc: { name: '12 V DC', domain: 'power', medium: 'Copper', transport: 'DC', profile: '12 V' },
  unknown: { name: 'Unverified signal', domain: 'video', medium: 'Unknown', transport: 'Unknown', profile: 'Unverified' },
};

export const id = () => crypto.randomUUID();
export const WORLD_LIMIT = 1_000_000;
export const defaultView: View = { x: 0, y: 0, zoom: 1 };
export const newPage = (title = 'Page 1'): Page => ({ id: id(), title, devices: [], cables: [] });
export const newProject = (): Project => ({
  schemaVersion: LEGACY_COMPATIBLE_SCHEMA, id: id(), title: 'Untitled project', revision: 0,
  updatedAt: new Date().toISOString(), pages: [newPage()],
});
export const sameEndpoint = (a: Endpoint, b: Endpoint) => a.deviceId === b.deviceId && a.portId === b.portId;
export const endpointPort = (page: Page, endpoint: Endpoint) =>
  page.devices.find(device => device.id === endpoint.deviceId)?.ports.find(port => port.id === endpoint.portId);
export const folded = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('en-US');
export function boundedText(value: string, max: number, subject: string) {
  const trimmed = value.normalize('NFC').trim();
  if (trimmed.length === 0 || [...trimmed].length > max) throw new Error(subject + ' must contain 1 to ' + max + ' characters.');
  return trimmed;
}
export const SIGNAL_LABEL_LIMIT=80;
export const PORT_NOTES_LIMIT=2000;
export const CABLE_LABEL_LIMIT=120;
export function optionalText(value:string|undefined,limit:number,subject:string) {
  return value?.trim()?boundedText(value,limit,subject):undefined;
}
export function headerHex(value:string|undefined,subject='header color') {
  if(!value)return undefined;
  if(!/^#[a-f\d]{6}$/i.test(value))throw new Error('Choose a valid '+subject+'.');
  return value.toLowerCase();
}
export const diagramGrid = 24;
export function boundedTranslation(points:readonly Point[],delta:Point):Point {
  let minX=-Infinity,maxX=Infinity,minY=-Infinity,maxY=Infinity;
  for(const at of points){
    minX=Math.max(minX,-WORLD_LIMIT-at.x); maxX=Math.min(maxX,WORLD_LIMIT-at.x);
    minY=Math.max(minY,-WORLD_LIMIT-at.y); maxY=Math.min(maxY,WORLD_LIMIT-at.y);
  }
  return {x:Math.max(minX,Math.min(maxX,delta.x)),y:Math.max(minY,Math.min(maxY,delta.y))};
}

export function worldPoint(at: Point): Point {
  if (!Number.isFinite(at.x) || !Number.isFinite(at.y)) throw new Error('The position is outside the workspace.');
  return {
    x: Math.round(Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, at.x)) * 10000) / 10000,
    y: Math.round(Math.max(-WORLD_LIMIT, Math.min(WORLD_LIMIT, at.y)) * 10000) / 10000,
  };
}
import type { DisplayMode, HardwareProfile, Projection } from './hardware';

