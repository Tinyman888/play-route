import { boundedText, type Cable, type Device, type Endpoint, endpointPort, folded, id, newPage, type Page, type Point, type Project, sameEndpoint, signals, worldPoint } from './model';
import { CABLE_LABEL_LIMIT, PORT_NOTES_LIMIT, SIGNAL_LABEL_LIMIT, headerHex, optionalText, readNodeSize, type NodeSize } from './model';

export type LinkError = 'missing' | 'same-port' | 'direction' | 'connector' | 'profile' | 'duplicate' | 'capacity' | 'loopback' | 'mode' | 'interface';
export type LinkResult = { ok: false; code: LinkError; message: string } |
  { ok: true; choices: string[]; cycle: boolean; provisional: boolean };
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

export function validateLink(page: Page, from: Endpoint, to: Endpoint, acknowledged = false): LinkResult {
  const source = endpointPort(page, from);
  const target = endpointPort(page, to);
  if (!source || !target) return linkError('missing', 'One of these ports is missing.');
  if (source.informational || target.informational || source.logical || target.logical) return linkError('interface','This interface is informational and cannot be patched.');
  if (sameEndpoint(from, to)) return linkError('same-port', 'A port cannot connect to itself.');
  if ([source,target].some(port=>port.modes?.length&&!port.modes.includes(port.role))) return linkError('mode','Assign an input or output operating mode before patching this socket.');
  if (source.role === 'input' || target.role === 'output') return linkError('direction', 'Connect an output to an input. Bidirectional ports can take either role.');
  const usbPath = source.capabilities.includes('usb') && target.capabilities.includes('usb') &&
    [source.connector,target.connector].includes('USB-A') && [source.connector,target.connector].some(c=>c==='USB-B'||c==='USB-C');
  const comboPath = [source.connector,target.connector].includes('XLR/TRS combo') && [source.connector,target.connector].some(c=>c==='XLR'||c==='TRS 6.35mm');
  const custom=source.connector.startsWith('Custom:')||target.connector.startsWith('Custom:');
  const knownCustom=!!source.compatibility&&!!target.compatibility&&folded(source.compatibility)===folded(target.compatibility);
  if (custom?!knownCustom:!usbPath&&!comboPath&&source.connector!==target.connector) return linkError('connector', source.connector + ' cannot connect directly to ' + target.connector + '. Add a compatible converter or verify the custom connector.');
  const choices = source.capabilities.filter(signal => signal !== 'unknown' && target.capabilities.includes(signal) && signals[signal]);
  const provisional = choices.length === 0 && (source.capabilities.includes('unknown') || target.capabilities.includes('unknown'));
  if (choices.length === 0 && !provisional) return linkError('profile', 'These ports have no signal profile in common.');
  const attached = (end: Endpoint) => page.cables.filter(cable => sameEndpoint(cable.from, end) || sameEndpoint(cable.to, end)).length;
  if (page.cables.some(cable => (sameEndpoint(cable.from, from) && sameEndpoint(cable.to, to)) ||
    (sameEndpoint(cable.from, to) && sameEndpoint(cable.to, from)))) return linkError('duplicate', 'These ports are already connected.');
  if (attached(from) >= source.capacity || attached(to) >= target.capacity) return linkError('capacity', 'A port is already in use. Use a separate port or a distribution device.');
  if ([{port:source,end:from},{port:target,end:to}].some(({port,end})=>port.exclusive && page.devices.find(d=>d.id===end.deviceId)?.ports.some(other => 
    other.id!==port.id && other.exclusive===port.exclusive && attached({deviceId:end.deviceId,portId:other.id})>0))) return linkError('mode','A socket sharing this physical channel is already in use.');
  if (from.deviceId === to.deviceId && !acknowledged) return linkError('loopback', 'These ports are on the same device. Confirm the loopback to connect them.');
  return { ok: true, choices: provisional ? ['unknown'] : choices, provisional, cycle: reachable(page, to.deviceId, from.deviceId) };
}

export type Command =
  | { type: 'rename'; title: string }
  | { type: 'add-page' }
  | { type: 'rename-page'; pageId: string; title: string }
  | { type: 'add-device'; pageId: string; device: Device; companion?: Device }
  | { type: 'resize'; pageId: string; deviceId: string; size?: NodeSize }
  | { type: 'move'; pageId: string; deviceId: string; at: Point }
  | { type: 'connect'; pageId: string; from: Endpoint; to: Endpoint; signal: string; acknowledged?: boolean }
  | { type: 'edit-device'; pageId: string; device: Device; remap?: Record<string,string>; confirmedDisconnect?: string[] }
  | { type:'annotate-port';pageId:string;endpoint:Endpoint;field:'signalLabel'|'notes';value:string }
  | { type:'header-color';pageId:string;deviceId:string;color?:string }
  | { type:'annotate-cable';pageId:string;cableId:string;label:string }
  | { type:'color-cables';pageId:string;cableIds:string[];color?:string }
  | { type: 'remove'; pageId: string; kind: 'device' | 'cable'; id: string };

export function nextRevision(project: Project, content: Project): Project {
  return { ...content, schemaVersion:4, revision: project.revision + 1, updatedAt: new Date().toISOString() };
}

export function planDeviceChange(page:Page,device:Device,remap:Record<string,string>={}) {
  const old=page.devices.find(entry=>entry.id===device.id);
  if(!old) throw new Error('This device is no longer available.');
  const incident=(c:Cable)=>c.from.deviceId===device.id||c.to.deviceId===device.id;
  const valid:Page={...page,devices:page.devices.map(item=>item.id===device.id?device:item),cables:page.cables.filter(c=>!incident(c))};
  const invalid:{cable:Cable; reason:string}[]=[];
  const moveEndpoint=(end:Endpoint)=>end.deviceId===device.id&&remap[end.portId]?{...end,portId:remap[end.portId]!}:end;
  for(const cable of page.cables.filter(incident)) {
    const linked={...cable,from:moveEndpoint(cable.from),to:moveEndpoint(cable.to)};
    const result=validateLink(valid,linked.from,linked.to,cable.acknowledgedLoopback);
    if(!result.ok) invalid.push({cable,reason:result.message});
    else if(!result.choices.includes(linked.signal)) invalid.push({cable,reason:'The selected profile is no longer supported by that connector.'});
    else valid.cables.push(linked);
  }
  const newer=new Map(device.ports.map(port=>[port.id,port]));
  const before=new Set(old.ports.map(port=>port.id));
  const removed=old.ports.filter(port=>!newer.has(port.id));
  const added=device.ports.filter(port=>!before.has(port.id));
  const changed=old.ports.filter(port=>newer.has(port.id)&&JSON.stringify(port)!==JSON.stringify(newer.get(port.id)));
  const byId=new Map(valid.cables.map(cable=>[cable.id,cable]));
  return {page:{...valid,cables:page.cables.flatMap(cable=>byId.has(cable.id)?[byId.get(cable.id)!]:[])}, invalid, added, removed, changed};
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
  let page = original;
  switch (command.type) {
    case 'rename-page': {
      const title = boundedText(command.title, 80, 'Page title');
      if (title === original.title) return project;
      if (project.pages.some(candidate => candidate !== original && folded(candidate.title) === folded(title))) throw new Error('A page with that title already exists.');
      page = {...original,title};
      break;
    }
    case 'add-device': {
      const devices=[command.device,...(command.companion?[command.companion]:[])].map(device=>({...device,at:worldPoint(device.at)}));
      if (original.devices.length+devices.length > 1000 || project.pages.reduce((n, p) => n + p.devices.length, 0)+devices.length > 5000) throw new Error('This diagram has reached its device limit.');
      const all=[...project.pages.flatMap(p=>p.devices),...devices];
      if (new Set(all.map(d=>d.id)).size!==all.length||new Set(all.map(d=>folded(d.code))).size!==all.length) throw new Error('That equipment ID or code is already in use.');
      page = { ...original, devices: [...original.devices, ...devices] };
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
  return nextRevision(project, { ...project, pages: project.pages.map(candidate => candidate === original ? page : candidate) });
}
