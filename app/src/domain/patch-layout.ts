import { deckGroups, type DeckGroup, type DeckPort } from './decklink-mode';
import { groupedPort } from './hardware';
import type { Mapping } from './mapping';
import { NODE_SIZE_LIMIT, type Device, type NodeSize, type Point, type Port, type Side, type Size } from './model';

type DeckRow = { group: DeckGroup; item: DeckPort };
type Column = 'input' | 'source' | 'destination' | 'output';
export type PatchRow = { port?: Port; group?: string; top: number; height: number };
export type PatchLayout = {
  width: number; height: number; minWidth: number; minHeight: number;
  headTop: number; headHeight: number; tableTop: number;
  columns: Column[]; tracks: number[]; banks: number[];
  left: PatchRow[]; right: PatchRow[]; top: Port[]; bottom: Port[];
  topHeight: number; bottomHeight: number; anchors: Map<string,Point>; visible: Set<string>;
  deckRows?: ReadonlyMap<string,DeckRow>;
};
export const PATCH_COLUMN_HEADER = 21;
const EDGE_MIN_WIDTH = 104;
const edges = ['left','right','top','bottom'] as const;
const memo = new WeakMap<NonNullable<Device['projection']>, { auto?: PatchLayout; sized: WeakMap<NodeSize,PatchLayout> }>();
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const physical = new WeakMap<Port,{name:string;meta:string;detail:string}>();
const wideCharacter = /[\u2e80-\u{10ffff}]/u;

export function headingMetadata(device: Device) {
  const profile = device.hardware?.profile;
  return [...new Set([profile?.manufacturer, profile?.model || device.category, profile?.workstation?.role].filter(Boolean))].join(' · ');
}

export function physicalText(port: Port) {
  const cached=physical.get(port);
  if (cached) return cached;
  const status = port.logical ? 'Logical' : port.informational ? 'Reference only' : port.connector;
  const prefix = port.component ? port.component + ' · ' : '';
  const component = prefix && port.label.startsWith(prefix) ? port.component : undefined;
  const text = {
    name: component ? port.label.slice(prefix.length) : port.label,
    meta: (component ?? status) + (port.alias ? ' · ' + port.alias : ''),
    detail: [component,status,port.alias ? 'Alias: ' + port.alias : undefined].filter(Boolean).join(' · '),
  };
  physical.set(port,text);
  return text;
}

function lineCount(text: string, width: number, charWidth: number) {
  const capacity = Math.max(1, Math.floor(width / charWidth));
  if (text.length * 2 <= capacity || text.length <= capacity && !wideCharacter.test(text)) return 1;
  let lines = 1, used = 0;
  for (const word of text.trim().split(/\s+/u)) {
    const length = [...word].reduce((units, char) => units + (char.codePointAt(0)! >= 0x2e80 ? 2 : 1), 0);
    if (used && used + 1 + length > capacity) { lines++; used = 0; }
    if (used) used++;
    const total = used + length;
    const more = Math.max(0, Math.ceil(total / capacity) - 1);
    lines += more;
    used = total - more * capacity;
  }
  return lines;
}

const directionSlot=31;
const directionHeight=15;
const metadataWidth=(port:Port,width:number)=>width-24-(port.notes?16:0)-(port.signalLabel?0:15);

export function separateDirectionLine(port:Port,width:number,scale:number){
  return metadataWidth(port,width)-directionSlot<44*scale;
}

function physicalHeight(port: Port, width: number, scale:number, deck?:DeckRow) {
  const {name,meta} = physicalText(port);
  const channel=deck?.item.logical;
  const title=channel===undefined?name:name+' · CH '+channel;
  const hasDirection=!!deck&&!!port.modes?.length;
  const separate=hasDirection&&separateDirectionLine(port,width,scale);
  const inline=hasDirection&&!separate;
  const detailWidth=metadataWidth(port,width)-(inline?directionSlot:0);
  const metaHeight=12*scale*lineCount(meta,detailWidth,6*scale);
  return 7 + 12*scale*lineCount(title,width-24,6.5*scale) + Math.max(metaHeight,inline?directionHeight:0) +
    (port.signalLabel?13*scale*lineCount(port.signalLabel,width-28,6*scale):0) + (separate?directionHeight:0);
}

function mappingHeight(links: Mapping[], width: number, scale:number) {
  return links.reduce((sum, link) => {
    const name = link.deviceName ?? '';
    const label = link.signalLabel ? name + ' · ' + link.signalLabel : name;
    return sum + 4 + scale*(lineCount(label,width - 14,6.5*scale) * 12 + lineCount(link.portName ?? '',width - 14,6*scale) * 11);
  }, 0);
}

function patchRowHeight(port:Port,widths:[number,number],projection:NonNullable<Device['projection']>,deck?:DeckRow){
  const scale=projection.scale??1,links=projection.mappings?.get(port.id)??[];
  const base=32+Math.max(0,(projection.counts.get(port.id)??0)-1)*27;
  return Math.max(base,Math.ceil(physicalHeight(port,widths[0],scale,deck)*1.1+2),Math.ceil(mappingHeight(links,widths[1],scale)*1.1)+4);
}
function sideRows(ports: Port[], widths: [number,number], projection: NonNullable<Device['projection']>, showGroups: boolean, deckRows?:ReadonlyMap<string,DeckRow>) {
  const rows: PatchRow[] = [];
  let top = 0, previous = '';
  for (const port of ports) {
    const group = groupedPort(port);
    if (showGroups && group !== previous) {
      const height = Math.max(16, 4 + lineCount(group,widths[0]+widths[1]-18,6)*11);
      rows.push({group,top,height});
      top += height;
      previous = group;
    }
    const height=patchRowHeight(port,widths,projection,deckRows?.get(port.id));
    rows.push({port,top,height});
    top += height;
  }
  return {rows,total:top};
}

function physicalCardRows(device:Device,left:Port[],right:Port[],leftWidths:[number,number],rightWidths:[number,number],showGroups:boolean,groups:DeckGroup[],deckRows?:ReadonlyMap<string,DeckRow>){
  const projection=device.projection!;
  if(!groups.length)return;
  const sections=groups.filter(group=>group.ordered&&group.ports.some(({port})=>port.modes?.length));
  if(!sections.length)return;
  const listed=new Set([...left,...right].map(port=>port.id));
  if(!sections.some(group=>group.ports.some(({port})=>listed.has(port.id))))return;
  const cardIds=new Set(sections.flatMap(group=>group.ports.map(({port})=>port.id)));
  const first=Math.min(...sections.flatMap(group=>group.ports.map(({port})=>port.order)));
  const generic=(ports:Port[],widths:[number,number],before:boolean)=>sideRows(ports.filter(port=>
    !cardIds.has(port.id)&&(port.order<first)===before),widths,projection,showGroups,deckRows);
  const l=generic(left,leftWidths,true),r=generic(right,rightWidths,true);
  let top=Math.max(l.total,r.total);
  for(const group of sections){
    const ports=group.ports.filter(({port})=>listed.has(port.id));
    if(!ports.length)continue;
    if(showGroups){
      const name=group.label;
      const height=Math.max(16,4+lineCount(name,Math.min(leftWidths[0]+leftWidths[1],rightWidths[0]+rightWidths[1])-18,6)*11);
      if(left.length)l.rows.push({group:name,top,height});
      if(right.length)r.rows.push({group:name,top,height});
      top+=height;
    }
    for(const {port} of ports){
      const dest=port.side==='right'?r:l;
      const height=patchRowHeight(port,port.side==='right'?rightWidths:leftWidths,projection,deckRows?.get(port.id));
      dest.rows.push({port,top,height});
      top+=height;
    }
  }
  const tail=(side:typeof l,remaining:typeof l)=>{
    side.rows.push(...remaining.rows.map(row=>({...row,top:row.top+top})));
    side.total=top+remaining.total;
  };
  tail(l,generic(left,leftWidths,false));tail(r,generic(right,rightWidths,false));
  return {left:l,right:r};
}

function columnDemand(ports:Port[],links:Map<string,Mapping[]>|undefined,scale:number,header:string){
  const mapMin=Math.ceil(header.length*5.5+16);
  let physical=90,mapping=mapMin,mapped=false;
  for(const port of ports){
    const {name,meta}=physicalText(port);
    const title=name.length+(port.modes?.length?7:0);
    physical=Math.max(physical,24+5.7*scale*Math.max(title,meta.length)+
      (port.modes?.length?18:0)+(port.notes?8:0));
    for(const link of links?.get(port.id)??[]){
      mapped=true;
      const length=Math.max((link.deviceName?.length??0)+(link.signalLabel?.length??0)+3,link.portName?.length??0);
      mapping=Math.max(mapping,16+Math.min(length,30)*5.5*scale);
    }
  }
  return {physical:Math.min(219,physical),mapping:Math.min(166,mapping),mapMin,mapped};
}

export function patchLayout(device: Device): PatchLayout | undefined {
  const projection = device.projection;
  if (!projection) return;
  const bucket = memo.get(projection) ?? {sized:new WeakMap<NodeSize,PatchLayout>()};
  const cached = device.nodeSize ? bucket.sized.get(device.nodeSize) : bucket.auto;
  if (cached) return cached;

  const scale=projection.scale??1;
  const compact = projection.mode === 'compact';
  const visible = new Set(projection.visible);
  const side = (key: Side) => device.ports.filter(port => port.side===key).sort((a,b) => a.order-b.order || a.id.localeCompare(b.id));
  const overall = {left:side('left'),right:side('right'),top:side('top'),bottom:side('bottom')};
  const shown = (edge: Side) => overall[edge].filter(port => visible.has(port.id));
  const top = shown('top'), bottom = shown('bottom'), left = shown('left'), right = shown('right');
  const hasLeft = overall.left.length>0, hasRight = overall.right.length>0, both = hasLeft && hasRight;
  const columns: Column[] = compact ? [] : [...(hasLeft ? ['input','source'] as const : []),...(hasRight ? ['destination','output'] as const : [])];
  const leftDemand=columnDemand(overall.left,projection.mappings,scale,'SOURCE');
  const rightDemand=columnDemand(overall.right,projection.mappings,scale,'DESTINATION');
  const leftTotal=leftDemand.physical+leftDemand.mapping,rightTotal=rightDemand.physical+rightDemand.mapping;
  const minWidth=Math.max(compact?180:both?304:184,Math.max(top.length,bottom.length)*EDGE_MIN_WIDTH);
  const text=headingMetadata(device);
  const headingWidth=(compact?218:both?328:202)+Math.min(96,Math.max(device.name.length-32,text.length-38,0)*3.25);
  const tableWidth=compact?0:clamp((hasLeft?leftTotal:0)+(hasRight?rightTotal:0),0,both?528:340);
  const automatic=Math.ceil(Math.max(headingWidth,tableWidth)/8)*8;
  const width=Math.max(minWidth,device.nodeSize?.width??automatic);
  const leftBank=both?Math.round(clamp(width*leftTotal/(leftTotal+rightTotal),
    Math.max(leftDemand.mapMin+70,width*.40),Math.min(width-rightDemand.mapMin-70,width*.60))):width;
  const rightBank=both?width-leftBank:width;
  const tracksFor=(bank:number,demand:typeof leftDemand):[number,number]=>{
    const mapping=demand.mapped?clamp(Math.round(demand.mapping),demand.mapMin,Math.max(demand.mapMin,Math.round(bank*.46))):demand.mapMin;
    return [bank-mapping,mapping];
  };
  const leftTracks = tracksFor(leftBank,leftDemand), rightTracks = tracksFor(rightBank,rightDemand);
  const tracks = compact ? [] : [...(hasLeft ? leftTracks : []),...(hasRight ? [...rightTracks].reverse() : [])];
  const banks = both ? [leftBank,rightBank] : [width];
  const groups = projection.mode==='full' && !!device.hardware;
  const cards=deckGroups(device);
  const deckRows=cards.length?new Map(cards.flatMap(group=>group.ports.map(item=>[item.port.id,{group,item}] as const))):undefined;
  const aligned=physicalCardRows(device,left,right,leftTracks,rightTracks,groups,cards,deckRows);
  const leftRows=aligned?.left??sideRows(left,leftTracks,projection,groups,deckRows);
  const rightRows=aligned?.right??sideRows(right,rightTracks,projection,groups,deckRows);
  const bankHeight = (ports: Port[]) => {
    if (!ports.length) return 0;
    const cell = width / ports.length;
    return Math.max(44,...ports.map(port=>12+physicalHeight(port,cell,scale,deckRows?.get(port.id))+mappingHeight(projection.mappings?.get(port.id) ?? [],cell,scale)));
  };
  const topHeight = bankHeight(top), bottomHeight = bankHeight(bottom);
  const codeWidth = clamp(device.code.length*6+8,25,width*.28);
  const headWidth = width-codeWidth-52;
  const headHeight = Math.max(45,12+scale*(lineCount(device.name,headWidth,8*scale)*16+lineCount(text,headWidth,6.5*scale)*12));
  const tableTop = topHeight+headHeight+23+(columns.length ? PATCH_COLUMN_HEADER : 0);
  const minHeight = Math.max(93,tableTop+Math.max(leftRows.total,rightRows.total,compact ? 23 : 10)+bottomHeight+4);
  const height = Math.max(minHeight,device.nodeSize?.height ?? 0);
  const anchors = new Map<string,Point>();
  for (const [edge,rows] of [['left',leftRows.rows],['right',rightRows.rows]] as const) {
    for (const row of rows) if (row.port) anchors.set(row.port.id,{x:edge==='left' ? 0 : width,y:tableTop+row.top+15});
  }
  for (const [edge,ports] of [['top',top],['bottom',bottom]] as const) {
    ports.forEach((port,index)=>anchors.set(port.id,{x:width*(index+.5)/ports.length,y:edge==='top' ? 0 : height}));
  }
  for (const edge of edges) {
    const hidden = overall[edge].filter(port=>!anchors.has(port.id));
    const inUse = new Map(hidden.filter(port=>projection.counts.get(port.id)).map((port,index)=>[port.id,index]));
    for (const port of hidden) {
      const index=inUse.get(port.id);
      const fraction=index===undefined ? .5 : (index+1)/(inUse.size+1);
      const lateral=edge==='left'||edge==='right';
      anchors.set(port.id,lateral ? {x:edge==='left' ? 0 : width,y:height-18+fraction*11} :
        {x:width*fraction,y:edge==='top' ? 0 : height});
    }
  }
  const layout: PatchLayout = {width,height,minWidth,minHeight,headTop:topHeight,headHeight,tableTop,columns,tracks,banks,
    left:leftRows.rows,right:rightRows.rows,top,bottom,topHeight,bottomHeight,anchors,visible,deckRows};
  if (device.nodeSize) bucket.sized.set(device.nodeSize,layout);
  else bucket.auto = layout;
  memo.set(projection,bucket);
  return layout;
}

export function resizePatch(device: Device, base: Size, dx: number, dy?: number): NodeSize {
  const current = patchLayout(device)!;
  const width = clamp(Math.round(base.width+dx),current.minWidth,NODE_SIZE_LIMIT);
  const pending = {...device.nodeSize,width};
  if (dy === undefined) return pending;
  const minHeight = patchLayout({...device,nodeSize:pending})!.minHeight;
  return {...pending,height:Math.max(minHeight,Math.min(NODE_SIZE_LIMIT,Math.round(base.height+dy)))};
}
