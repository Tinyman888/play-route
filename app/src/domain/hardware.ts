import type { Device, Domain, NodeSize, Point, Port, Role, Side } from './model';
import { id, signals, worldPoint } from './model';
import { portAcceptsFormat } from './signal-format';
import type { DeckBreakout } from './decklink-breakout';
import type { DeckMode } from './decklink-mode';
import type { Mapping } from './mapping';
import type { TelevisionMetadata } from './broadcast-equipment';

export type Provenance = { publisher: string; url: string; panel?: string; section: string; reviewed: string; scope: 'reviewed-ports' | 'documented' | 'user-created' };
export type Socket = Omit<Port, 'id'|'signalLabel'|'notes'|'format'> & { key: string; group: string; function: string };
export type PortRule = { id:string; quantity:number; prefix:string; start:number; digits:number; socket:Socket };
export type HardwareProfile = {
  id: string; version: number; name: string; manufacturer: string; model: string; category: string; domain: Domain; code: string;
  description?: string; sku?: string; revision?: string; icon?: string; color?: string; notes?: string; variant?: string;
  kind: 'manufacturer' | 'custom' | 'workstation' | 'software'; sockets: Socket[]; provenance?: Provenance;
  host?: string; designNotes?: string; components?: ComponentSnapshot[]; workstation?: WorkstationConfig; internalLinks?: { fromKey: string; toKey: string; kind: 'fixed' | 'assignable' }[];
  opticalModule?:string;
  television?:TelevisionMetadata;
  deckMode?:DeckMode;
  deckBreakout?:DeckBreakout;
  rules?:PortRule[];
  presetDefaults?:{mode?:DisplayMode;headerColor?:string;nodeSize?:NodeSize};
};
export type ComponentSnapshot = { id: string; label: string; model: string; profileId?: string; version?: number; modes?: Record<string, Role> };
export type Gpu = { id: string; label: string; model: string; outputs: Record<string, number> };
export type Card = { id: string; label: string; profileId: string; modes: Record<string, Role>; deckMode?:DeckMode; deckBreakout?:DeckBreakout };
export type WorkstationConfig = {
  name: string; code: string; role: string; software: string; gpus: Gpu[]; cards: Card[];
  audio: { id: string; profileId: string; style: 'integrated' | 'standalone' } | null;
  ethernet: number; usbA: number; usbC: number; power: number; custom?: Socket[];
};
export type DisplayMode = 'compact' | 'connected' | 'full';
export type Projection = { mode: DisplayMode; visible: string[]; counts:Map<string,number>; mappings?:Map<string,Mapping[]>; scale?:number };
const automaticSide = (role: Role): Side => role === 'output' ? 'right' : 'left';
export function socket(key:string,label:string,role:Role,connector:string,caps:string[],group:string, details:Partial<Socket>={}):Socket {
  return { key,label,role,side:automaticSide(role),connector,capabilities:caps,capacity:1,order:0,group,function:group,...details };
}
export function sockets(count:number,key:string,label:string,role:Role,connector:string,caps:string[],group:string,details:Partial<Socket>={}):Socket[] {
  return Array.from({length:count},(_,i)=>socket(key+'-'+(i+1),label+' '+String(i+1).padStart(2,'0'),role,connector,caps,group,{order:i,...details}));
}
export function instantiate(profile:HardwareProfile, at:Point, taken:string[]):Device {
  const prefix = profile.code || 'DEV';
  let code=prefix, index=1;
  while(taken.some(value=>value.toLowerCase()===code.toLowerCase())) code=prefix.slice(0,27)+'-'+String(index++).padStart(2,'0');
  return {
    id:id(), templateId:profile.id, name:profile.name, code, category:profile.category, at:worldPoint(at),
    defaultMode:profile.presetDefaults?.mode, headerColor:profile.presetDefaults?.headerColor, nodeSize:profile.presetDefaults?.nodeSize,
    ports:profile.sockets.map(item=>({...item,id:id(),capabilities:[...item.capabilities]})),
    hardware:{profileId:profile.id,version:profile.version,manufacturer:profile.manufacturer,model:profile.model,kind:profile.kind,
      provenance:profile.provenance,components:profile.components,workstation:profile.workstation,profile},
  };
}
export function reviseDevice(device:Device, profile:HardwareProfile):Device {
  const next=instantiate(profile,device.at,[]);
  const previous=new Map(device.ports.map(port=>[port.key,port]));
  return {...next,id:device.id,name:device.name,code:device.code,headerColor:device.headerColor,nodeSize:device.nodeSize,defaultMode:device.defaultMode,ports:next.ports.map(port=>{
    const old=previous.get(port.key);
    return old?{...port,id:old.id,alias:old.alias,signalLabel:old.signalLabel,notes:old.notes,format:old.format&&portAcceptsFormat(port,old.format)?old.format:undefined}:port;
  })};
}
export const signalName=(key:string)=>signals[key]?.name ?? key;
export const portText=(port:Port)=>port.label+(port.alias ? ' · '+port.alias : '');
export const groupedPort=(port:Port)=>port.group ?? (port.role === 'output' ? 'Outputs' : port.role === 'input' ? 'Inputs' : 'Bidirectional');
export const physicalPort=(port:Port)=>!port.informational && !port.logical;

