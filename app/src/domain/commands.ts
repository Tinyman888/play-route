import { audioPcTemplate, isPlannedAudio, type PcAudioChoices } from './audio-routing';
import { configureAudioLinks, syncLinkedAudio } from './audio-routing-sync';
import { boundedText, type Cable, type Device, type Endpoint, endpointPort, folded, id, newPage, type Page, type Point, type Project, sameEndpoint, signals, worldPoint } from './model';
import { endpointKey } from './mapping';
import { adapterSupports, connectorName, passiveBetween, type PassiveAdaptation } from './passive-adapters';
import { isVideoFormat, isVideoPort, opticalMismatch, portAcceptsFormat, signalCarries, validatePlannedLength } from './signal-format';
import type { VideoFormat } from './model';
import { CABLE_LABEL_LIMIT, PORT_NOTES_LIMIT, SIGNAL_LABEL_LIMIT, headerHex, optionalText, readNodeSize, type NodeSize } from './model';

import { boundedTranslation, WORLD_LIMIT, type EquipmentGroup } from './model';
import type { NodePosition } from './node-layout';
import { AUDIO_ROUTING_SCHEMA, ATEM_ROUTING_SCHEMA, INTERNAL_ROUTING_SCHEMA, LEGACY_COMPATIBLE_SCHEMA, routingSchema, type AtemRouting } from './model';
import { retainInternalRouting, updateCrosspoints, validateAtemRouting, validateInternalRouting, type CrosspointChange } from './internal-routing';

export type LinkError = 'missing' | 'same-port' | 'direction' | 'connector' | 'profile' | 'duplicate' | 'capacity' | 'loopback' | 'mode' | 'interface' | 'format' | 'optical';
export type LinkResult = { ok: false; code: LinkError; message: string } |
  { ok: true; choices: string[]; cycle: boolean; provisional: boolean; adapter?:PassiveAdaptation; conditional?:boolean };
const linkError = (code: LinkError, message: string): LinkResult => ({ ok: false, code, message });

export function reachable(page: Page, start: string, finish: string, excluding?: string) {
  const queue = [start];
  const seen = new Set(queue);
  const outgoing = new Map<string, Cable[]>();
  for (const cable of page.cables) {
    if (cable.id === excluding) continue;
    const list = outgoing.get(cable.from.deviceId) ?? [];
    list.push(cable);
    outgoing.set(cable.from.deviceId, list);
  }
  for (let i = 0; i < queue.length; i++) {
    const device = queue[i]!;
    if (device === finish) return true;
    for (const cable of outgoing.get(device) ?? []) {
      if (!seen.has(cable.to.deviceId)) {
        seen.add(cable.to.deviceId);
        queue.push(cable.to.deviceId);
      }
    }
  }
  return false;
}

type LinkIndex={devices:Map<string,Device>; ports:Map<string,Device['ports'][number]>; attached:Map<string,number>; pairs:Set<string>};
const pairKey=(from:Endpoint,to:Endpoint)=>[endpointKey(from),endpointKey(to)].sort().join('\u0001');

export function indexLinks(page:Page):LinkIndex{
  const devices=new Map(page.devices.map(device=>[device.id,device]));
  const ports=new Map(page.devices.flatMap(device=>device.ports.map(port=>[endpointKey({deviceId:device.id,portId:port.id}),port] as const)));
  const attached=new Map<string,number>(),pairs=new Set<string>();
  for(const cable of page.cables){
    for(const endpoint of [cable.from,cable.to]){
      const key=endpointKey(endpoint);
      attached.set(key,(attached.get(key)??0)+1);
    }
    pairs.add(pairKey(cable.from,cable.to));
  }
  return {devices,ports,attached,pairs};
}

export function linkOccupancy(page:Page,from:Endpoint,to:Endpoint,source:Device['ports'][number],target:Device['ports'][number],index?:LinkIndex) {
  const attached = (end: Endpoint) => index?index.attached.get(endpointKey(end))??0:page.cables.filter(cable => sameEndpoint(cable.from, end) || sameEndpoint(cable.to, end)).length;
  if (index?index.pairs.has(pairKey(from,to)):page.cables.some(cable => (sameEndpoint(cable.from, from) && sameEndpoint(cable.to, to)) ||
    (sameEndpoint(cable.from, to) && sameEndpoint(cable.to, from)))) return linkError('duplicate', 'These ports are already connected.');
  if (attached(from) >= source.capacity || attached(to) >= target.capacity) return linkError('capacity', 'A port is already in use. Use a separate port or a distribution device.');
  if ([{port:source,end:from},{port:target,end:to}].some(({port,end})=>port.exclusive && (index?index.devices.get(end.deviceId):page.devices.find(d=>d.id===end.deviceId))?.ports.some(other =>
    other.id!==port.id && other.exclusive===port.exclusive && attached({deviceId:end.deviceId,portId:other.id})>0))) return linkError('mode','A socket sharing this physical channel is already in use.');
}

function checkLinkCompatibility(from:Endpoint,to:Endpoint,source?:Device['ports'][number],target?:Device['ports'][number]):LinkResult {
  if (!source || !target) return linkError('missing', 'One of these ports is missing.');
  if (source.informational || target.informational || source.logical || target.logical) return linkError('interface','This interface is informational and cannot be patched.');
  if (sameEndpoint(from, to)) return linkError('same-port', 'A port cannot connect to itself.');
  if ([source,target].some(port=>port.modes?.length&&!port.modes.includes(port.role))) return linkError('mode','Assign an input or output operating mode before patching this socket.');
  if (source.role === 'input' || target.role === 'output') return linkError('direction', 'Connect an output to an input. Bidirectional ports can take either role.');
  if (isPlannedAudio(source) || isPlannedAudio(target)) {
    const choices = source.capabilities.filter(signal => signals[signal]?.domain === 'audio' && target.capabilities.includes(signal));
    return choices.length
      ? { ok: true, choices, cycle: false, provisional: true }
      : linkError('profile', 'A planned audio port can only connect to a compatible audio signal.');
  }
  const opticalIssue=opticalMismatch(source,target);
  if(opticalIssue)return linkError('optical',opticalIssue);
  if(source.format&&target.format&&source.format!==target.format)return linkError('format','These ports declare different video formats. Use a verified scaler or change the declared format.');
  const format=source.format??target.format;
  if(format&&[source,target].some(port=>port.videoFormats&&!port.videoFormats.includes(format)))return linkError('format','A port does not support the declared '+format+' format.');
  const usbPath = source.capabilities.includes('usb') && target.capabilities.includes('usb') &&
    [source.connector,target.connector].includes('USB-A') && [source.connector,target.connector].some(c=>c==='USB-B'||c==='USB-C');
  const comboPath = [source.connector,target.connector].includes('XLR/TRS combo') && [source.connector,target.connector].some(c=>c==='XLR'||c==='TRS 6.35mm');
  const custom=source.connector.startsWith('Custom:')||target.connector.startsWith('Custom:');
  const knownCustom=!!source.compatibility&&!!target.compatibility&&folded(source.compatibility)===folded(target.compatibility);
  const mixed=source.connector!==target.connector&&connectorName(source.connector)!==connectorName(target.connector);
  const adapter=mixed&&!custom?passiveBetween(source,target):undefined;
  if (custom?!knownCustom:!usbPath&&!comboPath&&mixed&&!adapter) return linkError('connector', source.connector + ' cannot connect directly to ' + target.connector + '. Add a compatible converter or verify the custom connector.');
  const shared = source.capabilities.filter(signal => signal !== 'unknown' && target.capabilities.includes(signal) && signals[signal] && (!format || signalCarries(signal,format)));
  const choices=adapter?shared.filter(signal=>adapterSupports(adapter,signal,format)):shared;
  if(adapter&&shared.length&&!choices.length)return linkError(format?'format':'profile','The verified passive assembly does not cover the selected signal rate or video format.');
  const provisional = !adapter && choices.length === 0 && (source.capabilities.includes('unknown') || target.capabilities.includes('unknown'));
  if (choices.length === 0 && !provisional && format) return linkError('format','The ports have no shared signal profile for '+format+'.');
  if (choices.length === 0 && !provisional) return linkError('profile', 'These ports have no signal profile in common.');
  return {ok:true,choices:provisional ? ['unknown'] : choices,provisional,cycle:false,
    ...(adapter?{adapter,conditional:adapter.spec.protocol==='HDMI'&&!format}:{})};
}

/** Check recorded cable evidence without treating the existing cable as a duplicate. */
export function validateCableCompatibility(cable:Cable,source?:Device['ports'][number],target?:Device['ports'][number]):LinkResult {
  const result=checkLinkCompatibility(cable.from,cable.to,source,target);
  if (result.ok && cable.signal!=='unknown' && !result.provisional && !result.choices.includes(cable.signal))
    return linkError('profile','The cable signal is outside the shared profiles of the two ports.');
  return result;
}

export function validateLink(page: Page, from: Endpoint, to: Endpoint, acknowledged = false, index?:LinkIndex): LinkResult {
  const source = index?index.ports.get(endpointKey(from)):endpointPort(page, from);
  const target = index?index.ports.get(endpointKey(to)):endpointPort(page, to);
  const result=checkLinkCompatibility(from,to,source,target);
  if (!result.ok || !source || !target) return result;
  const occupancy=linkOccupancy(page,from,to,source,target,index);
  if(occupancy)return occupancy;
  if (from.deviceId === to.deviceId && !acknowledged) return linkError('loopback', 'These ports are on the same device. Confirm the loopback to connect them.');
  return {...result,cycle:!index && reachable(page,to.deviceId,from.deviceId)};
}

export type CableEnd='from'|'to';
export const endLabel=(end:CableEnd)=>end==='from'?'Source':'Destination';
export const withoutCables=(page:Page,ids:string[]):Page=>({...page,cables:page.cables.filter(cable=>!ids.includes(cable.id))});
function withEndpoint(cable:Cable,end:CableEnd,next:Endpoint):Cable{
  const changed={...cable,[end]:next};
  return {...changed,acknowledgedLoopback:changed.from.deviceId===changed.to.deviceId&&cable.from.deviceId===cable.to.deviceId&&
    cable.from.deviceId===changed.from.deviceId?cable.acknowledgedLoopback:undefined};
}
export function validateCable(page:Page,cable:Cable,index?:LinkIndex):LinkResult{
  const result=validateLink(page,cable.from,cable.to,cable.acknowledgedLoopback,index);
  if(!result.ok)return result;
  if(!result.choices.includes(cable.signal))return linkError('profile','This port does not support the cable’s current signal profile.');
  if(cable.lengthMeters!==undefined)try{
    validatePlannedLength(cable.lengthMeters,endpointPort(page,cable.from)?.optical,endpointPort(page,cable.to)?.optical);
  }catch(error){return linkError('optical',(error as Error).message);}
  return result;
}
export function inspectReconnect(page:Page,cable:Cable,end:CableEnd,next:Endpoint,index?:LinkIndex):LinkResult{
  if(sameEndpoint(cable[end],next))return {ok:true,choices:[cable.signal],cycle:false,provisional:false};
  return validateCable(page,withEndpoint(cable,end,next),index);
}

export function swappedCables(page:Page,ids:readonly [string,string],end:CableEnd){
  const first=page.cables.find(cable=>cable.id===ids[0]),second=page.cables.find(cable=>cable.id===ids[1]);
  if(!first||!second||first===second)throw new Error('Select two different connections.');
  if(sameEndpoint(first[end],second[end]))return [first,second] as const;
  const eligible=withoutCables(page,[...ids]);
  const next=[withEndpoint(first,end,second[end]),withEndpoint(second,end,first[end])] as const;
  for(const cable of next){
    const verdict=validateCable(eligible,cable);
    if(!verdict.ok)throw new Error(verdict.message);
    eligible.cables.push(cable);
  }
  return next;
}

export type Command =
  | { type:'set-atem-routing'; pageId:string; deviceId:string; routing:AtemRouting }
  | { type:'set-crosspoints'; pageId:string; deviceId:string; changes:readonly CrosspointChange[] }
  | {type:'save-group';pageId:string;group:EquipmentGroup}
  | {type:'remove-group';pageId:string;groupId:string}
  | { type:'layout-devices'; pageId:string; positions:readonly NodePosition[] }
  | { type:'move-devices'; pageId:string; ids:readonly string[]; delta:Point }
  | { type:'remove-devices'; pageId:string; ids:readonly string[] }
  | { type: 'rename'; title: string }
  | { type: 'add-page' }
  | { type: 'create-audio-page'; pageId: string }
  | { type: 'configure-audio-pcs'; pageId: string; choices: PcAudioChoices[] }
  | { type: 'add-devices'; pageId: string; devices: Device[]; mainRouting?: boolean }
  | { type: 'rename-page'; pageId: string; title: string }
  | { type: 'add-device'; pageId: string; device: Device; companion?: Device }
  | { type: 'resize'; pageId: string; deviceId: string; size?: NodeSize }
  | { type: 'move'; pageId: string; deviceId: string; at: Point }
  | { type: 'connect'; pageId: string; from: Endpoint; to: Endpoint; signal: string; acknowledged?: boolean }
  | { type: 'edit-device'; pageId: string; device: Device; remap?: Record<string,string>; confirmedDisconnect?: string[] }
  | { type:'annotate-port';pageId:string;endpoint:Endpoint;field:'signalLabel'|'notes';value:string }
  | { type:'header-color';pageId:string;deviceId:string;color?:string }
  | { type:'declare-format';pageId:string;endpoint:Endpoint;format?:VideoFormat }
  | { type:'set-fiber-length';pageId:string;cableId:string;lengthMeters?:number }
  | { type:'install-chain';pageId:string;remove?:Cable;devices:Device[];cables:Cable[];group?:EquipmentGroup }
  | { type:'annotate-cable';pageId:string;cableId:string;label:string }
  | { type:'color-cables';pageId:string;cableIds:string[];color?:string }
  | { type:'reconnect'; pageId:string; cableId:string; end:CableEnd; target:Endpoint }
  | { type:'swap-cables'; pageId:string; ids:[string,string]; end:CableEnd }
  | { type:'remove-cables'; pageId:string; ids:string[] }
  | { type: 'remove'; pageId: string; kind: 'device' | 'cable'; id: string };

function validatedGroup(page:Page,group:EquipmentGroup):EquipmentGroup {
  const id=boundedText(group.id,96,'Group ID'),name=boundedText(group.name,80,'Group name');
  const ids=new Set(group.deviceIds);
  const known=new Set(page.devices.map(device=>device.id));
  if(ids.size!==group.deviceIds.length||ids.size<2||[...ids].some(deviceId=>!known.has(deviceId)))
    throw new Error('A group needs at least two distinct devices on this page.');
  if(page.equipmentGroups?.some(other=>other.id!==id&&other.deviceIds.some(deviceId=>ids.has(deviceId))))
    throw new Error('A device can belong to only one group.');
  const color=headerHex(group.color,'group color');
  return {id,name,deviceIds:[...ids],...(color?{color}:{})};
}

export function nextRevision(project: Project, content: Project): Project {
  const newest = Math.max(project.schemaVersion,content.schemaVersion);
  const schemaVersion = newest === AUDIO_ROUTING_SCHEMA ? AUDIO_ROUTING_SCHEMA :
    newest === ATEM_ROUTING_SCHEMA ? ATEM_ROUTING_SCHEMA :
    newest === INTERNAL_ROUTING_SCHEMA ? INTERNAL_ROUTING_SCHEMA : LEGACY_COMPATIBLE_SCHEMA;
  return { ...content, schemaVersion, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

function portSnapshot(port:Device['ports'][number]){
  return JSON.stringify({...port,informational:port.informational||undefined,logical:port.logical||undefined},(_key,value:unknown)=>
    value&&typeof value==='object'&&!Array.isArray(value)
      ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,(value as Record<string,unknown>)[key]]))
      :value);
}

export function planDeviceChange(page:Page,device:Device,remap:Record<string,string>={}) {
  const old=page.devices.find(entry=>entry.id===device.id);
  if(!old) throw new Error('This device is no longer available.');
  device=retainInternalRouting(old,device);
  const incident=(c:Cable)=>c.from.deviceId===device.id||c.to.deviceId===device.id;
  const valid:Page={...page,devices:page.devices.map(item=>item.id===device.id?device:item),cables:page.cables.filter(c=>!incident(c))};
  const invalid:{cable:Cable; reason:string}[]=[];
  const moveEndpoint=(end:Endpoint)=>end.deviceId===device.id&&remap[end.portId]?{...end,portId:remap[end.portId]!}:end;
  for(const cable of page.cables.filter(incident)) {
    const linked={...cable,from:moveEndpoint(cable.from),to:moveEndpoint(cable.to)};
    const result=validateCable(valid,linked);
    if(!result.ok) invalid.push({cable,reason:result.message});
    else valid.cables.push(linked);
  }
  const newer=new Map(device.ports.map(port=>[port.id,port]));
  const before=new Set(old.ports.map(port=>port.id));
  const removed=old.ports.filter(port=>!newer.has(port.id));
  const added=device.ports.filter(port=>!before.has(port.id));
  const changed=old.ports.filter(port=>{
    const next=newer.get(port.id);
    return next&&next!==port&&portSnapshot(port)!==portSnapshot(next);
  });
  const byId=new Map(valid.cables.map(cable=>[cable.id,cable]));
  return {page:{...valid,cables:page.cables.flatMap(cable=>byId.has(cable.id)?[byId.get(cable.id)!]:[])}, invalid, added, removed, changed};
}

export function reconcileAudio(project: Project, strict = false): Project {
  return syncLinkedAudio(project, (page, device) => {
    const review = planDeviceChange(page, device);
    if (review.invalid.length) {
      throw new Error('Disconnect or repatch the affected Audio Routing cables before changing ' + device.name + '. ' + review.invalid[0]?.reason);
    }
    return review.page;
  }, strict);
}

export function applyCommand(project: Project, command: Command): Project {
  if (command.type === 'rename') {
    const title = boundedText(command.title, 120, 'Project title');
    return title === project.title ? project : nextRevision(project, { ...project, title });
  }
  if (command.type === 'add-page') {
    if (project.pages.length >= 50) throw new Error('This project already has 50 pages.');
    let number = 1;
    while (project.pages.some(page => folded(page.title) === 'page ' + number)) number++;
    return nextRevision(project, { ...project, pages: [...project.pages, newPage('Page ' + number)] });
  }
  const original = project.pages.find(page => page.id === command.pageId);
  if (!original) throw new Error('This page is no longer available.');
  if (command.type === 'create-audio-page') {
    if (original.audioRouting) throw new Error('Choose a Main Routing page.');
    if (project.pages.some(page => page.audioRouting?.sourcePageId === original.id)) return project;
    if (project.pages.length >= 50) throw new Error('This project already has 50 pages.');
    let title = 'Audio Routing', suffix = 2;
    while (project.pages.some(page => folded(page.title) === folded(title))) title = 'Audio Routing ' + suffix++;
    const audio = { ...newPage(title), audioRouting: { sourcePageId: original.id, pcs: [] } };
    return nextRevision(project, { ...project, schemaVersion: AUDIO_ROUTING_SCHEMA, pages: [...project.pages, audio] });
  }
  const managed = new Set(original.audioRouting?.pcs.map(pc => pc.deviceId));
  if ((command.type === 'edit-device' && managed.has(command.device.id)) ||
      (command.type === 'remove' && command.kind === 'device' && managed.has(command.id)) ||
      (command.type === 'remove-devices' && command.ids.some(id => managed.has(id)))) {
    throw new Error('Use PC Audio I/O on this page to change or remove linked PCs.');
  }
  let page = original, schemaVersion = project.schemaVersion;
  function requireRoutingSchema(routing?: Device['internalRouting']) {
    const minimum = routingSchema(routing);
    if (schemaVersion < minimum) schemaVersion = minimum;
  }
  function prepareDevice(device: Device):Device {
    if (device.templateId === audioPcTemplate) throw new Error('Add linked PCs through PC Audio I/O.');
    const internalRouting=device.internalRouting && validateInternalRouting(device,device.internalRouting);
    requireRoutingSchema(internalRouting);
    return {...device,at:worldPoint(device.at),...(device.internalRouting ? {internalRouting} : {})};
  }
  switch (command.type) {
    case 'rename-page': {
      const title = boundedText(command.title, 80, 'Page title');
      if (title === original.title) return project;
      if (project.pages.some(candidate => candidate !== original && folded(candidate.title) === folded(title))) throw new Error('A page with that title already exists.');
      page = {...original,title};
      break;
    }
    case 'set-crosspoints':
    case 'set-atem-routing': {
      const device=original.devices.find(item=>item.id===command.deviceId);
      if(!device) throw new Error('This device is no longer available.');
      const internalRouting=command.type==='set-crosspoints'
        ? updateCrosspoints(device,command.changes) : validateAtemRouting(device,command.routing);
      if(internalRouting===device.internalRouting) return project;
      requireRoutingSchema(internalRouting);
      page={...original,devices:original.devices.map(item=>item===device?{...device,internalRouting}:item)};
      break;
    }
    case 'configure-audio-pcs': {
      if (!original.audioRouting) throw new Error('Open an Audio Routing page first.');
      const pcs = configureAudioLinks(original, command.choices);
      const previous = original.audioRouting.pcs;
      if (pcs.length === previous.length && pcs.every((link, i) => link === previous[i])) return project;
      page = { ...original, audioRouting: { ...original.audioRouting, pcs } };
      break;
    }
    case 'add-device':
    case 'add-devices': {
      const incoming = command.type === 'add-devices' ? command.devices : [command.device, ...(command.companion ? [command.companion] : [])];
      if (!incoming.length) return project;
      if (incoming.some(device => device.templateId === audioPcTemplate)) throw new Error('Add linked PCs through PC Audio I/O.');
      const devices = incoming.map(prepareDevice);
      if (original.devices.length+devices.length > 1000 || project.pages.reduce((n, p) => n + p.devices.length, 0)+devices.length > 5000) throw new Error('This diagram has reached its device limit.');
      const all=[...project.pages.flatMap(p=>p.devices),...devices];
      if (new Set(all.map(d=>d.id)).size!==all.length||new Set(all.map(d=>folded(d.code))).size!==all.length) throw new Error('That equipment ID or code is already in use.');
      const rename = command.type === 'add-devices' && command.mainRouting && original.title === 'Page 1' &&
        !original.devices.length && !project.pages.some(item => folded(item.title) === 'main routing');
      page = { ...original, title: rename ? 'Main Routing' : original.title, devices: [...original.devices, ...devices] };
      break;
    }
    case 'save-group': {
      const group=validatedGroup(original,command.group);
      if(project.pages.some(page=>page!==original&&page.equipmentGroups?.some(other=>other.id===group.id)))throw new Error('Group ID is already in use.');
      const groups=original.equipmentGroups??[];
      const previous=groups.find(other=>other.id===group.id);
      if(previous?.name===group.name&&previous.color===group.color&&previous.deviceIds.length===group.deviceIds.length&&
        previous.deviceIds.every((id,index)=>id===group.deviceIds[index]))return project;
      page={...original,equipmentGroups:previous?groups.map(other=>other===previous?group:other):[...groups,group]};
      break;
    }
    case 'remove-group': {
      const groups=original.equipmentGroups?.filter(group=>group.id!==command.groupId);
      if(!groups||groups.length===original.equipmentGroups?.length)return project;
      page={...original,equipmentGroups:groups.length?groups:undefined};
      break;
    }
    case 'layout-devices': {
      const positions=new Map(command.positions.map(({id,at})=>[id,at]));
      if(positions.size!==command.positions.length||
        original.devices.filter(device=>positions.has(device.id)).length!==positions.size)throw new Error('The selected equipment changed.');
      let changed=false;
      const devices=original.devices.map(device=>{
        const at=positions.get(device.id);
        if(!at)return device;
        if(Math.abs(at.x)>WORLD_LIMIT||Math.abs(at.y)>WORLD_LIMIT)throw new Error('The position is outside the workspace.');
        const next=worldPoint(at);
        if(next.x===device.at.x&&next.y===device.at.y)return device;
        changed=true;
        return {...device,at:next};
      });
      if(!changed)return project;
      page={...original,devices};
      break;
    }
    case 'move-devices': {
      const ids=new Set(command.ids);
      const moving=original.devices.filter(device=>ids.has(device.id));
      if(moving.length!==ids.size)throw new Error('The selected equipment changed.');
      if(!moving.length)return project;
      if(!Number.isFinite(command.delta.x)||!Number.isFinite(command.delta.y))throw new Error('Invalid device position.');
      const delta=boundedTranslation(moving.map(device=>device.at),command.delta);
      if(!delta.x&&!delta.y)return project;
      page={...original,devices:original.devices.map(device=>ids.has(device.id)?{
        ...device,at:worldPoint({x:device.at.x+delta.x,y:device.at.y+delta.y}),
      }:device)};
      break;
    }
    case 'remove-devices': {
      const ids=new Set(command.ids);
      const devices=original.devices.filter(device=>!ids.has(device.id));
      if(original.devices.length-devices.length!==ids.size)throw new Error('The selected equipment changed.');
      if(!ids.size)return project;
      page={...original,devices,cables:original.cables.filter(cable=>!ids.has(cable.from.deviceId)&&!ids.has(cable.to.deviceId))};
      break;
    }
    case 'move': {
      const device = original.devices.find(d => d.id === command.deviceId);
      if (!device) throw new Error('This device is no longer available.');
      const at = worldPoint(command.at);
      if (at.x === device.at.x && at.y === device.at.y) return project;
      page = { ...original, devices: original.devices.map(d => d === device ? { ...d, at } : d) };
      break;
    }
    case 'resize': {
      const device = original.devices.find(item => item.id === command.deviceId);
      if (!device) throw new Error('This equipment is no longer available.');
      const nodeSize = readNodeSize(command.size);
      if (nodeSize?.width === device.nodeSize?.width && nodeSize?.height === device.nodeSize?.height) return project;
      page = { ...original, devices: original.devices.map(item => item === device ? { ...device, nodeSize } : item) };
      break;
    }
    case 'annotate-port': {
      const {endpoint,field}=command;
      const device=original.devices.find(item=>item.id===endpoint.deviceId);
      const port=device?.ports.find(item=>item.id===endpoint.portId);
      if(!device||!port)throw new Error('This port is no longer available.');
      const value=optionalText(command.value,field==='notes'?PORT_NOTES_LIMIT:SIGNAL_LABEL_LIMIT,field==='notes'?'Port Notes':'Signal Label');
      if(value===port[field])return project;
      page={...original,devices:original.devices.map(item=>item===device?{...device,ports:device.ports.map(item=>item===port?{...port,[field]:value}:item)}:item)};
      break;
    }
    case 'declare-format': {
      const {endpoint,format}=command;
      const device=original.devices.find(item=>item.id===endpoint.deviceId);
      const port=device?.ports.find(item=>item.id===endpoint.portId);
      if(!device||!port||!isVideoPort(port))throw new Error('This port has no video format setting.');
      if(format!==undefined&&(!isVideoFormat(format)||!portAcceptsFormat(port,format)))throw new Error('This format is outside the port’s declared signal capabilities.');
      if(port.format===format)return project;
      const next={...device,ports:device.ports.map(item=>item===port?{...port,format}:item)};
      const preview=planDeviceChange(original,next);
      if(preview.invalid.length)throw new Error(preview.invalid[0]!.reason+' Resolve the existing cable before declaring this format.');
      page=preview.page;
      break;
    }
    case 'set-fiber-length': {
      const cable=original.cables.find(item=>item.id===command.cableId);
      if(!cable)throw new Error('This connection is no longer available.');
      const from=endpointPort(original,cable.from),to=endpointPort(original,cable.to);
      if(!from?.optical||!to?.optical)throw new Error('Choose an optical connection.');
      validatePlannedLength(command.lengthMeters,from.optical,to.optical);
      if(command.lengthMeters===cable.lengthMeters)return project;
      page={...original,cables:original.cables.map(item=>item===cable?{...cable,lengthMeters:command.lengthMeters}:item)};
      break;
    }
    case 'install-chain': {
      if(command.remove&&!original.cables.includes(command.remove))throw new Error('The original connection changed. Open the conversion again.');
      const kept=command.remove?withoutCables(original,[command.remove.id]):original;
      const devices=command.devices.map(prepareDevice);
      const allDevices=[...project.pages.flatMap(p=>p.devices),...devices];
      if(kept.devices.length+devices.length>1000||allDevices.length>5000)throw new Error('This diagram has reached its device limit.');
      if(new Set(allDevices.map(device=>device.id)).size!==allDevices.length||new Set(allDevices.map(device=>folded(device.code))).size!==allDevices.length)throw new Error('That equipment ID or code is already in use.');
      const cables=[...kept.cables];
      const allIds=[...project.pages.flatMap(p=>p===original?kept.cables:p.cables),...command.cables].map(cable=>cable.id);
      if(cables.length+command.cables.length>2000||allIds.length>10000)throw new Error('This diagram has reached its connection limit.');
      if(new Set(allIds).size!==allIds.length)throw new Error('A connection ID is already in use.');
      const proposed={...kept,devices:[...kept.devices,...devices],cables};
      for(const cable of command.cables){
        const result=validateCable(proposed,cable);
        if(!result.ok)throw new Error(result.message);
        cables.push(cable);
      }
      if(command.group){
        if(project.pages.some(page=>page.equipmentGroups?.some(group=>group.id===command.group?.id)))throw new Error('Group ID is already in use.');
        const installed=new Set(devices.map(device=>device.id));
        if(command.group.deviceIds.some(id=>!installed.has(id)))throw new Error('The new group must contain only the copied devices.');
        proposed.equipmentGroups=[...(proposed.equipmentGroups??[]),validatedGroup(proposed,command.group)];
      }
      page=proposed;
      break;
    }
    case 'header-color': {
      const device=original.devices.find(item=>item.id===command.deviceId);
      if(!device)throw new Error('This equipment is no longer available.');
      const headerColor=headerHex(command.color);
      if(device.headerColor===headerColor)return project;
      page={...original,devices:original.devices.map(item=>item===device?{...device,headerColor}:item)};
      break;
    }
    case 'color-cables': {
      const ids=new Set(command.cableIds);
      const color=headerHex(command.color,'cable color');
      let changed=false;
      const cables=original.cables.map(cable=>{
        if(!ids.has(cable.id)||cable.color===color)return cable;
        changed=true;
        return {...cable,color};
      });
      if(!changed)return project;
      page={...original,cables};
      break;
    }
    case 'annotate-cable': {
      const cable=original.cables.find(item=>item.id===command.cableId);
      if(!cable)throw new Error('This cable is no longer available.');
      const label=optionalText(command.label,CABLE_LABEL_LIMIT,'Cable label');
      if(label===cable.label)return project;
      page={...original,cables:original.cables.map(item=>item===cable?{...cable,label}:item)};
      break;
    }
    case 'connect': {
      if (original.cables.length >= 2000 || project.pages.reduce((n, p) => n + p.cables.length, 0) >= 10000) throw new Error('This diagram has reached its connection limit.');
      const result = validateLink(original, command.from, command.to, command.acknowledged);
      if (!result.ok) throw new Error(result.message);
      if (!result.choices.includes(command.signal)) throw new Error('Choose a supported signal profile.');
      const cable: Cable = { id: id(), from: { ...command.from }, to: { ...command.to }, signal: command.signal };
      if (command.acknowledged) cable.acknowledgedLoopback = true;
      page = { ...original, cables: [...original.cables, cable] };
      break;
    }
    case 'edit-device': {
      const name=boundedText(command.device.name,120,'Device name'), code=boundedText(command.device.code,32,'Device code');
      if(project.pages.some(p=>p.devices.some(d=>d.id!==command.device.id&&folded(d.code)===folded(code)))) throw new Error('Device code already exists.');
      if(command.device.ports.length>256 || new Set(command.device.ports.map(p=>p.id)).size!==command.device.ports.length ||
        new Set(command.device.ports.map(p=>folded(p.label))).size!==command.device.ports.length) throw new Error('Connector labels and identities must be unique.');
      const preview=planDeviceChange(original,{...command.device,name,code},command.remap);
      if(preview.invalid.some(item=>!command.confirmedDisconnect?.includes(item.cable.id))) throw new Error('Review and resolve the affected connections before saving.');
      page=preview.page;
      break;
    }
    case 'reconnect': {
      const cable=original.cables.find(item=>item.id===command.cableId);
      if(!cable)throw new Error('This connection is no longer available.');
      if(sameEndpoint(cable[command.end],command.target))return project;
      const result=inspectReconnect(withoutCables(original,[cable.id]),cable,command.end,command.target);
      if(!result.ok)throw new Error(result.message);
      const changed=withEndpoint(cable,command.end,command.target);
      page={...original,cables:original.cables.map(item=>item===cable?changed:item)};
      break;
    }
    case 'swap-cables': {
      const [first,second]=swappedCables(original,command.ids,command.end);
      if(first===original.cables.find(cable=>cable.id===first.id))return project;
      page={...original,cables:original.cables.map(item=>item.id===first.id?first:item.id===second.id?second:item)};
      break;
    }
    case 'remove-cables': {
      page=withoutCables(original,command.ids);
      if(page.cables.length===original.cables.length)return project;
      break;
    }
    case 'remove': {
      const isDevice = command.kind === 'device';
      if (isDevice ? !original.devices.some(d => d.id === command.id) : !original.cables.some(c => c.id === command.id)) return project;
      page = {
        ...original,
        devices: isDevice ? original.devices.filter(d => d.id !== command.id) : original.devices,
        cables: original.cables.filter(c => c.id !== command.id && (!isDevice || (c.from.deviceId !== command.id && c.to.deviceId !== command.id))),
      };
    }
  }
  if(page.equipmentGroups?.length&&page.devices.length<original.devices.length){
    const remaining=new Set(page.devices.map(device=>device.id));
    const groups=page.equipmentGroups.flatMap(group=>{
      const deviceIds=group.deviceIds.filter(id=>remaining.has(id));
      return deviceIds.length<2?[]:[deviceIds.length===group.deviceIds.length?group:{...group,deviceIds}];
    });
    page={...page,equipmentGroups:groups.length?groups:undefined};
  }
  return nextRevision(project, reconcileAudio({ ...project, schemaVersion, pages: project.pages.map(candidate => candidate === original ? page : candidate) }));
}
