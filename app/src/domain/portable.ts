import { boundedText, type Cable, type Device, type Endpoint, folded, id, type Page, type Port, type Project, type Role, type Side, signals, WORLD_LIMIT, worldPoint } from './model';
import { CABLE_LABEL_LIMIT, PORT_NOTES_LIMIT, SIGNAL_LABEL_LIMIT, headerHex, readNodeSize, type ProjectPresentation } from './model';
import { reconcileAudio, validateCable } from './commands';
import { audioPcTemplate, isPlannedAudio, type AudioPortChoice } from './audio-routing';
import { configureOptical, opticalModules, supportsOpticalModules } from './converter-profiles';
import { configureEmbedder,embedderId,televisionId } from './broadcast-equipment';
import { isVideoFormat, portAcceptsFormat } from './signal-format';
import { type HardwareProfile, type PortRule, type Socket, type WorkstationConfig } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { deckBreakoutAllowed, deckBreakoutProfile } from './decklink-breakout';
import { canPairDeck, operatingDeckSockets } from './decklink-mode';
import type { Domain } from './model';
import fixture from './multicamera.fixture.json';
import { assertProjectSchema, AUDIO_ROUTING_SCHEMA, ATEM_ROUTING_SCHEMA, INTERNAL_ROUTING_SCHEMA, LEGACY_COMPATIBLE_SCHEMA, type AtemSource } from './model';
import { validateAtemRouting, validateCrosspoints } from './internal-routing';

export const FILE_LIMIT = 20 * 1024 * 1024;
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The project contains an invalid record.');
  return value as Record<string, unknown>;
};
const text = (value: unknown, max: number, name: string) => {
  if (typeof value !== 'string') throw new Error('Missing ' + name.toLowerCase() + '.');
  return boundedText(value, max, name);
};
const list = (value: unknown, max: number, subject: string): unknown[] => {
  if (!Array.isArray(value) || value.length > max) throw new Error('Invalid ' + subject + ' list.');
  return value;
};
function enumValue<T extends string>(value: unknown, allowed: T[], name: string): T {
  if (!allowed.includes(value as T)) throw new Error('Invalid ' + name + '.');
  return value as T;
}
function integer(raw: unknown, fallback: number, max: number, name: string) {
  if (raw === undefined) return fallback;
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 0 || raw > max) throw new Error('Invalid ' + name + '.');
  return raw;
}
const identifier = (raw: unknown) => text(raw, 96, 'Identifier');

function decodePort(value: unknown, legacy: boolean): Port {
  const p = object(value);
  const role = enumValue<Role>(legacy ? p.direction : p.role, ['input', 'output', 'bidirectional'], 'port direction');
  const caps = list(legacy ? p.capabilityIds : p.capabilities, 24, 'capability').map(key => {
    const field = identifier(key);
    if (!Object.hasOwn(signals, field)) throw new Error('Unsupported signal profile: ' + field + '.');
    return field;
  });
  if (!caps.length && !(p.informational === true || p.logical === true)) throw new Error('A port must describe at least one signal profile.');
  return {
    id: identifier(p.id), label: text(legacy ? p.name : p.label, 60, 'Port name'), role,
    side: enumValue<Side>(p.side, ['left', 'top', 'right', 'bottom'], 'port side'),
    order: integer(p.order, 0, 256, 'port order'), connector: text(p.connector, 40, 'Connector'),
    capacity: legacy ? 1 : Math.max(1, integer(p.capacity, 1, 32, 'port capacity')),
    capabilities: [...new Set(caps)],
    ...extras(p),

  };
}
function extras(p:Record<string,unknown>) {
  const extra:Partial<Port>={};
  for(const [key,max] of [['key',150],['group',60],['alias',60],['function',100],['component',60],['source',1000],['exclusive',160],['technical',240],['compatibility',60]] as const) {
    if(typeof p[key]==='string' && p[key]) extra[key]=text(p[key],max,key);
  }
  if(typeof p.informational==='boolean') extra.informational=p.informational;
  if(p.logical===true) extra.logical=true;
  if(Array.isArray(p.modes)) extra.modes=p.modes.slice(0,3).map(value=>enumValue<Role>(value,['input','output','bidirectional'],'socket mode'));
  return extra;
}
function optional(value:unknown,max:number) {
  return typeof value==='string' && value.trim()?text(value,max,'Metadata'):undefined;
}
export function decodeHardwareProfile(value:unknown):HardwareProfile {
  const raw=object(value);
  const kind=enumValue(raw.kind, ['manufacturer','custom','workstation','software'] as HardwareProfile['kind'][], 'equipment kind');
  const decodeSocket=(obj:unknown)=>{
    const row=object(obj), key=text(row.key,150,'Connector key');
    const {id:_id,...port}=decodePort({...row,id:'port'},false);
    return {...port,key,group:text(row.group,60,'Port group'),function:text(row.function,100,'Port function')} satisfies Socket;
  };
  const sockets=list(raw.sockets,256,'socket').map(decodeSocket);
  if(new Set(sockets.map(item=>item.key)).size!==sockets.length ||
     new Set(sockets.map(item=>folded(item.label))).size!==sockets.length) throw new Error('Duplicate physical connector key or label.');
  const profile:HardwareProfile={
    id:identifier(raw.id), version:Math.max(1,integer(raw.version,1,1000000,'profile version')), kind,
    name:text(raw.name,120,'Equipment name'), manufacturer:optional(raw.manufacturer,100)??'', model:optional(raw.model,120)??'',
    category:text(raw.category,40,'Equipment category'), domain:enumValue<Domain>(raw.domain,['video','audio','network','control','sync','power'],'signal domain'),
    code:text(raw.code,32,'Device code'), sockets,
  };
  for(const field of ['description','sku','revision','icon','color','notes','variant','host','designNotes'] as const) {
    const val=optional(raw[field],field==='notes'||field==='description'||field==='designNotes'?400:120);
    if(val) profile[field]=val;
  }
  if(kind==='custom'&&profile.id===televisionId&&raw.television){
    const m=object(raw.television);
    profile.television={screenSize:optional(m.screenSize,32),resolution:optional(m.resolution,60),intendedUse:optional(m.intendedUse,100)};
  }
  const catalogProfile=manufacturerProfiles.find(item=>item.id===profile.id && item.version===profile.version);
  const module=opticalModules.find(item=>item.id===raw.opticalModule);
  let trusted=catalogProfile&&module&&supportsOpticalModules(catalogProfile)?configureOptical(catalogProfile,module.id):catalogProfile;
  if(trusted?.id===embedderId&&raw.variant==='AES/EBU Digital')trusted=configureEmbedder(trusted,'AES/EBU Digital');
  if(trusted&&deckBreakoutAllowed(trusted.id,raw.deckBreakout))trusted=deckBreakoutProfile(trusted,raw.deckBreakout);
  if(trusted&&raw.deckMode==='paired'&&canPairDeck(trusted.id))trusted={...trusted,deckMode:'paired',sockets:operatingDeckSockets(trusted,'paired',{})};
  else if(trusted&&raw.deckMode==='independent'&&trusted.id.startsWith('decklink-'))trusted={...trusted,deckMode:'independent'};
  if(kind==='manufacturer') {
    const physical = (port:Socket)=>[port.key,port.label,port.connector,port.capabilities,port.informational===true,port.logical===true,port.exclusive??null,port.capacity];
    if(trusted&&sockets.length===trusted.sockets.length&&sockets.every((port,index)=>{
      const expected=trusted.sockets[index]!;
      return JSON.stringify(physical(port))===JSON.stringify(physical(expected))&&(port.role===expected.role||trusted.deckMode!=='paired'&&expected.modes?.includes(port.role));
    })) return { ...trusted, code:profile.code, sockets:trusted.sockets.map((expected,index)=>({...expected,role:sockets[index]!.role,side:sockets[index]!.side})) };
    profile.kind='custom';
  }
  if(raw.provenance && profile.kind==='custom') {
    const src=object(raw.provenance);
    if(typeof src.url === 'string' && /^https:\/\/[a-z0-9][^\s]+$/i.test(src.url) && src.url.length<=1000) {
      profile.provenance={publisher:optional(src.publisher,120)??'User-supplied', url:src.url,
        section:optional(src.section,160)??'User-supplied reference',reviewed:optional(src.reviewed,32)??'',scope:'user-created'};
    }
  }
  if(profile.kind==='custom'&&raw.rules) {
    profile.rules=list(raw.rules,256,'port rule').map(value=>{
      const row=object(value);
      return {id:identifier(row.id),quantity:Math.max(1,integer(row.quantity,1,256,'group quantity')),
        prefix:text(row.prefix,55,'Port naming prefix'),start:integer(row.start,1,9999,'numbering start'),digits:integer(row.digits,2,4,'number padding'),
        socket:decodeSocket(row.socket)} satisfies PortRule;
    });
    if(new Set(profile.rules.map(item=>item.id)).size!==profile.rules.length||profile.rules.reduce((sum,item)=>sum+item.quantity,0)>256) throw new Error('Invalid group identities or total port count.');
  }
  if(raw.internalLinks) {
    const keys=new Set(sockets.map(item=>item.key));
    profile.internalLinks=list(raw.internalLinks,256,'internal assignment').map(value=>{
      const row=object(value), fromKey=text(row.fromKey,150,'Internal source'),toKey=text(row.toKey,150,'Internal destination');
      if(!keys.has(fromKey)||!keys.has(toKey)||fromKey===toKey) throw new Error('Internal assignment must reference two distinct existing ports.');
      return {fromKey,toKey,kind:enumValue<'fixed'|'assignable'>(row.kind,['fixed','assignable'],'internal assignment')};
    });
  }
  if(kind==='workstation' && raw.workstation) {
    const w=object(raw.workstation);
    const cg=typeof w.audio==='object'&&w.audio!==null?object(w.audio):null;
    const config:WorkstationConfig={
      name:text(w.name,120,'Workstation name'),code:text(w.code,32,'Device code'),role:text(w.role,40,'Workstation role'),software:optional(w.software,100)??'',
      gpus:list(w.gpus,8,'GPU').map(value=>{
        const row=object(value), counts=object(row.outputs);
        return {id:identifier(row.id),label:text(row.label,22,'GPU label'),model:optional(row.model,120)??'',
          outputs:Object.fromEntries(['HDMI','DisplayPort','USB-C display','DVI','VGA'].map(key=>[key,integer(counts[key],0,24,'GPU count')]))};
      }),
      cards:list(w.cards,12,'card').map(value=>{
        const row=object(value);
        const entries=Object.entries(object(row.modes));
        if(entries.length>64) throw new Error('Too many socket modes.');
        const profileId=identifier(row.profileId);
        const deckMode=row.deckMode==='paired'&&canPairDeck(profileId)?'paired' as const:row.deckMode==='independent'?'independent' as const:undefined;
        const modes=Object.fromEntries(entries.map(([key,mode])=>[identifier(key),enumValue<Role>(mode,['input','output','bidirectional'],'card mode')]));
        const canonical=manufacturerProfiles.find(item=>item.id===profileId);
        if(deckMode==='paired'&&canonical)operatingDeckSockets(canonical,deckMode,modes);
        return {id:identifier(row.id),label:text(row.label,22,'Card label'),profileId,deckMode,modes,deckBreakout:deckBreakoutAllowed(profileId,row.deckBreakout)?row.deckBreakout:undefined};
      }),
      audio:cg?{id:identifier(cg.id),profileId:identifier(cg.profileId),style:enumValue<'standalone'|'integrated'>(cg.style,['standalone','integrated'],'audio placement')}:null,
      ethernet:integer(w.ethernet,0,24,'Ethernet count'),usbA:integer(w.usbA,0,24,'USB-A count'),usbC:integer(w.usbC,0,24,'USB-C count'),power:integer(w.power,0,24,'power count'),
      custom:w.custom ? list(w.custom,64,'workstation custom sockets').map(value => {
        const port=object(value); const {id:_id,...fields}=decodePort({...port,id:'custom'},false);
        return {...fields,key:text(port.key,150,'Connector key'),group:text(port.group,60,'Port group'),function:text(port.function,100,'Port function')};
      }):undefined,
    };
    profile.workstation=config;
    const componentVersions=new Map((Array.isArray(raw.components)?raw.components.slice(0,96):[]).flatMap(value=>{
      if(!value||typeof value!=='object')return [];
      const row=object(value);
      return typeof row.id==='string'&&typeof row.profileId==='string'&&typeof row.version==='number'&&
        Number.isInteger(row.version)&&row.version>=1&&row.version<=1000000?[[row.id+'|'+row.profileId,row.version] as const]:[];
    }));
    const componentProfile=(id:string,profileId:string)=>{
      const known=manufacturerProfiles.find(item=>item.id===profileId);
      return {model:known?.name??profileId,profileId,version:componentVersions.get(id+'|'+profileId)??known?.version};
    };
    profile.components=[
      ...config.gpus.map(row=>({id:row.id,label:row.label,model:row.model||'User-specified GPU'})),
      ...config.cards.map(row=>({id:row.id,label:row.label,...componentProfile(row.id,row.profileId),modes:row.modes})),
      ...(config.audio?.style==='integrated'?[{id:config.audio.id,label:'Audio Interface',...componentProfile(config.audio.id,config.audio.profileId)}]:[]),
    ];
  }
  if(profile.kind==='workstation'&&raw.presetDefaults&&typeof raw.presetDefaults==='object'&&!Array.isArray(raw.presetDefaults)) {
    const {mode,headerColor,nodeSize}=object(raw.presetDefaults);
    profile.presetDefaults={
      mode:mode==='compact'||mode==='connected'||mode==='full'?mode:undefined,
      headerColor:typeof headerColor==='string'&&/^#[a-f\d]{6}$/i.test(headerColor)?headerHex(headerColor):undefined,
      nodeSize:readNodeSize(nodeSize),
    };
  }
  return profile;
}
function decodeDevice(value: unknown, schema:1|Project['schemaVersion']): Device {
  const legacy=schema===1;
  const d = object(value);
  const at = object(legacy ? d.position : d.at);
  if (typeof at.x !== 'number' || typeof at.y !== 'number' ||
      Math.abs(at.x) > WORLD_LIMIT || Math.abs(at.y) > WORLD_LIMIT) throw new Error('Device coordinates are out of range.');
  let ports = list(d.ports, 256, 'port').map(raw => {
    const fields=object(raw);
    const port=decodePort(raw,legacy);
    const format=isVideoFormat(fields.format)?fields.format:undefined;
    if(fields.format!==undefined&&(!format||!portAcceptsFormat(port,format)))throw new Error('Invalid declared port format.');
    return {...port,format,signalLabel:optional(fields.signalLabel,SIGNAL_LABEL_LIMIT),notes:optional(fields.notes,PORT_NOTES_LIMIT)};
  });
  if (new Set(ports.map(p => p.id)).size !== ports.length || new Set(ports.map(p => folded(p.label))).size !== ports.length) {
    throw new Error('Duplicate port ID or label.');
  }
  const profile = !legacy && d.hardware ? decodeHardwareProfile(object(d.hardware).profile) : undefined;
  if(profile?.kind==='manufacturer') {
    const expected=new Map(profile.sockets.map(port=>[port.key,port]));
    if(ports.length!==expected.size||new Set(ports.map(port=>port.key)).size!==expected.size||ports.some(port=>{
      const original=expected.get(port.key??'');
      return !original||port.label!==original.label||port.role!==original.role||port.connector!==original.connector||
        (port.informational===true)!==(original.informational===true)||port.exclusive!==original.exclusive||
        (port.logical===true)!==(original.logical===true)||port.capacity!==original.capacity||
        JSON.stringify(port.capabilities)!==JSON.stringify(original.capabilities)||JSON.stringify(port.modes)!==JSON.stringify(original.modes);
    })) {profile.kind='custom';profile.provenance=profile.provenance?{...profile.provenance,scope:'user-created'}:undefined;}
    else ports=ports.map(port=>{
      const socket=expected.get(port.key??'')!;
      const canonical={...port,optical:socket.optical,videoFormats:socket.videoFormats};
      if(canonical.format&&!portAcceptsFormat(canonical,canonical.format))throw new Error('The manufacturer port does not support its declared video format.');
      return canonical;
    });
  }
  const device:Device = {
    hardware:profile?{profileId:profile.id,version:profile.version,manufacturer:profile.manufacturer,model:profile.model,kind:profile.kind,
      provenance:profile.provenance,components:profile.components,workstation:profile.workstation,profile}:undefined,
    id: identifier(d.id), templateId: identifier(legacy ? object(d.template ?? { id: 'custom' }).id : d.templateId),
    code: text(d.code, 32, 'Device code'), name: text(d.name, 120, 'Device name'),
    category: text(legacy ? d.type : d.category, 40, 'Equipment category'), at: worldPoint({ x: at.x, y: at.y }), ports,
    defaultMode:d.defaultMode==='compact'||d.defaultMode==='connected'||d.defaultMode==='full'?d.defaultMode:undefined,
    nodeSize:readNodeSize(d.nodeSize),
    headerColor:typeof d.headerColor==='string'&&/^#[a-f\d]{6}$/i.test(d.headerColor)?headerHex(d.headerColor):undefined,
  };
  if(d.internalRouting!==undefined){
    if(schema<INTERNAL_ROUTING_SCHEMA) throw new Error('Internal routing requires project version 5.');
    const routing=object(d.internalRouting);
    if(routing.kind==='crosspoints'){
      const assignments=list(routing.assignments,40,'crosspoint').map(value=>{
        const row=object(value);
        return {outputKey:identifier(row.outputKey),inputKey:identifier(row.inputKey)};
      });
      device.internalRouting=validateCrosspoints(device,assignments);
    }else if(routing.kind==='atem'){
      if(schema<ATEM_ROUTING_SCHEMA) throw new Error('ATEM routing requires project version 6.');
      const buses=list(routing.buses,8,'ATEM M/E bus').map(value=>{
        const row=object(value);
        return {busKey:identifier(row.busKey),inputKey:identifier(row.inputKey)};
      });
      const outputs=list(routing.outputs,24,'ATEM AUX output').map(value=>{
        const row=object(value), rawSource=object(row.source);
        const kind=enumValue<AtemSource['kind']>(rawSource.kind,['input','bus'],'ATEM source');
        const source:AtemSource=kind==='input'
          ? {kind,inputKey:identifier(rawSource.inputKey)} : {kind,busKey:identifier(rawSource.busKey)};
        return {outputKey:identifier(row.outputKey),source};
      });
      device.internalRouting=validateAtemRouting(device,{kind:'atem',buses,outputs});
    }else throw new Error('Unsupported internal routing configuration.');
  }
  return device;
}
function decodeEndpoint(value: unknown): Endpoint {
  const endpoint = object(value);
  return { deviceId: identifier(endpoint.deviceId), portId: identifier(endpoint.portId) };
}
export function decodeProject(input: unknown): Project {
  const envelope = object(input);
  const raw = object(envelope.project ?? envelope);
  const schema=raw.schemaVersion;
  assertProjectSchema(schema);
  const legacy = schema === 1;
  const pageIds = new Set<string>(), pageNames = new Set<string>(), deviceIds = new Set<string>(), codes = new Set<string>(), cableIds = new Set<string>(), groupIds = new Set<string>();
  function unique(value: string, set: Set<string>, field: string) {
    if (set.has(value)) throw new Error('Duplicate ' + field + ' in project.');
    set.add(value);
  }
  const pages = list(raw.pages, 50, 'page').map(value => {
    const p = object(value);
    const page: Page = {
      id: identifier(p.id), title: text(legacy ? p.name : p.title, 80, 'Page title'), cables: [],
      devices: list(legacy ? p.equipment : p.devices, 1000, 'device').map(device => decodeDevice(device, schema)),
    };
    if (p.audioRouting !== undefined) {
      if (schema < AUDIO_ROUTING_SCHEMA) throw new Error('Audio Routing requires project version 7.');
      const audio = object(p.audioRouting);
      const decodeChoice = (value: unknown): AudioPortChoice | undefined => {
        if (value === undefined) return;
        const choice = object(value);
        return enumValue(choice.kind, ['planned', 'physical'], 'audio port selection') === 'planned'
          ? { kind: 'planned' } : { kind: 'physical', portId: identifier(choice.portId) };
      };
      page.audioRouting = { sourcePageId: identifier(audio.sourcePageId), pcs: list(audio.pcs, 1000, 'linked PC').map(value => {
        const link = object(value);
        return { sourceId: identifier(link.sourceId), deviceId: identifier(link.deviceId), input: decodeChoice(link.input), output: decodeChoice(link.output) };
      }) };
    }
    if (page.devices.some(device => device.ports.some(isPlannedAudio) && device.templateId !== audioPcTemplate))
      throw new Error('Planned PC audio ports require a linked PC.');
    unique(page.id, pageIds, 'page ID');
    unique(folded(page.title), pageNames, 'page name');
    for (const device of page.devices) {
      unique(device.id, deviceIds, 'device ID');
      unique(folded(device.code), codes, 'device code');
    }
    if(p.equipmentGroups!==undefined){
      const onPage=new Set(page.devices.map(device=>device.id)),assigned=new Set<string>();
      const groups=list(p.equipmentGroups,500,'group').map(rawGroup=>{
        const group=object(rawGroup);
        const id=identifier(group.id),name=text(group.name,80,'Group name');
        unique(id,groupIds,'group ID');
        const deviceIds=list(group.deviceIds,1000,'group member').map(value=>{
          const member=identifier(value);
          if(!onPage.has(member)||assigned.has(member))throw new Error('Invalid group membership.');
          assigned.add(member);
          return member;
        });
        if(deviceIds.length<2)throw new Error('A group needs at least two devices.');
        if(group.color!==undefined&&typeof group.color!=='string')throw new Error('Invalid group color.');
        const color=headerHex(group.color,'group color');
        return {id,name,deviceIds,...(color?{color}:{})};
      });
      if(groups.length)page.equipmentGroups=groups;
    }
    for (const rawLink of list(legacy ? p.connections : p.cables, 2000, 'connection')) {
      const link = object(rawLink);
      const from = decodeEndpoint(link.from), to = decodeEndpoint(link.to);
      const signal = identifier(legacy ? link.signalId : link.signal);
      const acknowledged = !legacy && link.acknowledgedLoopback === true && from.deviceId === to.deviceId;
      const cable: Cable = { id: identifier(link.id), from, to, signal };
      if(link.lengthMeters!==undefined){
        if(typeof link.lengthMeters!=='number')throw new Error('Invalid planned fiber length.');
        cable.lengthMeters=link.lengthMeters;
      }
      if(acknowledged)cable.acknowledgedLoopback=true;
      const outcome=validateCable(page,cable);
      if(!outcome.ok)throw new Error('Invalid imported cable: '+outcome.message);
      const name=optional(link.name,CABLE_LABEL_LIMIT),label=optional(link.label??link.customLabel,CABLE_LABEL_LIMIT);
      if(name)cable.name=name;
      if(label)cable.label=label;
      if(typeof link.color==='string'&&/^#[a-f\d]{6}$/i.test(link.color))cable.color=headerHex(link.color);
      unique(cable.id, cableIds, 'cable ID');
      page.cables.push(cable);
    }
    return page;
  });
  if (!pages.length || deviceIds.size > 5000 || cableIds.size > 10000) throw new Error('The project exceeds the supported document limits.');
  return reconcileAudio({
    schemaVersion: schema===INTERNAL_ROUTING_SCHEMA||schema===ATEM_ROUTING_SCHEMA||schema===AUDIO_ROUTING_SCHEMA?schema:LEGACY_COMPATIBLE_SCHEMA, id: identifier(raw.id), title: text(raw.title, 120, 'Project title'),
    updatedAt: typeof raw.updatedAt === 'string' && Number.isFinite(Date.parse(raw.updatedAt)) ? raw.updatedAt : new Date().toISOString(),
    revision: integer(raw.revision, 0, Number.MAX_SAFE_INTEGER - 1, 'revision'), pages,
    presentation:readPresentation(raw.presentation,deviceIds),
  }, true);
}
function readPresentation(raw:unknown,ids:Set<string>):ProjectPresentation|undefined {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return undefined;
  const {modes,cableLabels}=raw as ProjectPresentation;
  return {
    modes:modes&&typeof modes==='object'?Object.fromEntries(Object.entries(modes).filter(([key,mode])=>ids.has(key)&&['compact','connected','full'].includes(mode))):undefined,
    cableLabels:typeof cableLabels==='boolean'?cableLabels:undefined,
  };
}
export const asNewProject = (project: Project): Project =>
  ({ ...project, id: id(), revision: 0, updatedAt: new Date().toISOString() });

export async function fromFile(file: File) {
  if (file.size > FILE_LIMIT) throw new Error('This project is larger than 20 MiB.');
  let data: unknown;
  try { data = JSON.parse(await file.text()); } catch { throw new Error('Choose a valid Play Route JSON project.'); }
  return asNewProject(decodeProject(data));
}
export function downloadProject(project: Project) {
  const content = JSON.stringify(project, null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  if (blob.size > FILE_LIMIT) throw new Error('The project is too large for the 20 MiB recovery format.');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = project.title.normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 70) || 'project';
  link.href = url;
  link.download = slug + '.btopo.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function demoProject(): Project {
  const demo = asNewProject(decodeProject(fixture));
  const positions = [{ x: 30, y: 26 }, { x: 30, y: 174 }, { x: 30, y: 322 }, { x: 334, y: 145 }, { x: 648, y: 79 }, { x: 648, y: 274 }];
  const names = ['Studio Camera 1', 'Studio Camera 2', 'Studio Camera 3', 'Production Switcher', 'Multiview Monitor', 'Program Recorder'];
  const codes = ['CAM-01', 'CAM-02', 'CAM-03', 'SW-01', 'MON-01', 'REC-01'];
  const page = demo.pages[0]!;
  return {
    ...demo, title: 'Studio A / Live Production',
    pages: [{ ...page, devices: page.devices.map((device, i) => ({
      ...device, at: positions[i] ?? device.at, name: names[i] ?? device.name, code: codes[i] ?? device.code,
      category: ['Camera', 'Camera', 'Camera', 'Switcher', 'Display', 'Recorder'][i] ?? device.category,
      ports: device.ports.map(port => ({ ...port, label: port.label.replace(/SDI input /i, 'SDI IN ').replace(/SDI output /i, 'SDI OUT ') })),
    })) }],
  };
}
