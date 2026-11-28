import { type Cable, type Device, type Point, type Port, type Side, type Size, type View, WORLD_LIMIT } from './model';
import { LaneReservations, laneSpacings } from './lane-routing';
import { patchLayout } from './patch-layout';
import { crossesBox, pathCrossesBox, routeBox, routeClearance, routeOrthogonal, type RouteBox, type RouteStatus } from './router';

export const deviceWidth = 172;
export const rowHeight = 23;
export const firstPortY = 69;
export const minHeight = 99;
export const normals: Record<Side, Point> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 } };

export const ordered = (device: Device, side: Side) =>
  device.ports.filter(p => p.side === side).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));

export function deviceSize(device: Device): Size {
  const layout=patchLayout(device);
  if(layout)return {width:layout.width,height:layout.height};
  const rows = Math.max(ordered(device, 'left').length, ordered(device, 'right').length);
  const columns = Math.max(ordered(device, 'top').length, ordered(device, 'bottom').length);
  return { width: Math.max(deviceWidth, (columns + 1) * 22), height: Math.max(minHeight, firstPortY + rows * rowHeight + 4) };
}

export function portAnchor(device: Device, port: Port): Point {
  const anchor=patchLayout(device)?.anchors.get(port.id);
  if(anchor)return {x:device.at.x+anchor.x,y:device.at.y+anchor.y};
  const siblings = ordered(device, port.side);
  const index = Math.max(0, siblings.findIndex(p => p.id === port.id));
  const { width, height } = deviceSize(device);
  if (port.side === 'left' || port.side === 'right') {
    return { x: device.at.x + (port.side === 'left' ? 0 : width), y: device.at.y + firstPortY + index * rowHeight };
  }
  return { x: device.at.x + width * ((index + 1) / (siblings.length + 1)), y: device.at.y + (port.side === 'top' ? 0 : height) };
}

export function projectPoint(view: View, point: Point): Point {
  return { x: point.x * view.zoom + view.x, y: point.y * view.zoom + view.y };
}
export function unprojectPoint(view: View, point: Point): Point {
  return { x: (point.x - view.x) / view.zoom, y: (point.y - view.y) / view.zoom };
}
export function boundedView(view: View): View {
  const zoom = Number.isFinite(view.zoom) ? Math.max(.1, Math.min(4, view.zoom)) : 1;
  const limit = WORLD_LIMIT * zoom + 10000;
  const axis = (n: number) => Number.isFinite(n) ? Math.max(-limit, Math.min(limit, n)) : 0;
  return { zoom, x: axis(view.x), y: axis(view.y) };
}
export function zoomAt(view: View, zoom: number, center: Point, anchor = unprojectPoint(view, center)): View {
  const factor = boundedView({ x: 0, y: 0, zoom }).zoom;
  return boundedView({ zoom: factor, x: center.x - anchor.x * factor, y: center.y - anchor.y * factor });
}
export type Wire = { cable: Cable; points: Point[]; route?:RouteStatus };
export function previewPath(from: Point, to: Point, out: Side, incoming: Side, offset = 0): Point[] {
  const step = (p: Point, side: Side) => ({ x: p.x + normals[side].x * 20, y: p.y + normals[side].y * 20 });
  const a = step(from, out);
  const b = step(to, incoming);
  const bends: Point[] = [];
  if (normals[out].x && normals[incoming].x) {
    const mid = a.x > b.x && out === 'right' ? Math.max(a.x, b.x) + 28 + offset : (a.x + b.x) / 2 + offset;
    bends.push({ x: mid, y: a.y }, { x: mid, y: b.y });
  } else if (normals[out].y && normals[incoming].y) {
    const mid = (a.y + b.y) / 2 + offset;
    bends.push({ x: a.x, y: mid }, { x: b.x, y: mid });
  } else {
    bends.push(normals[out].x ? { x: b.x, y: a.y } : { x: a.x, y: b.y });
  }
  return [from, a, ...bends, b, to];
}
type CachedWire={signature:string;wire:Wire};
export type RouteScene={boxes:Map<string,RouteBox>;byCable:Map<string,CachedWire>;wires:Wire[];elapsed:number;computed:number;spacing:number};

export function getRouteScene(devices:Device[],cables:Cable[],previous?:RouteScene,spacing:number=laneSpacings.Balanced):RouteScene {
  const started=performance.now();
  const byId=new Map(devices.map(device=>[device.id,device]));
  const boxes=new Map(devices.map(device=>[device.id,routeBox(device.id,device.at,deviceSize(device))]));
  const obstacles=[...boxes.values()];
  const changed=obstacles.filter(box=>{
    const old=previous?.boxes.get(box.id);
    return !old||old.left!==box.left||old.right!==box.right||old.top!==box.top||old.bottom!==box.bottom;
  });
  if(previous?.spacing!==spacing)previous=undefined;
  const sceneChanged=changed.length>0||!!previous&&[...previous.boxes.keys()].some(id=>!boxes.has(id));
  const lanes=new Map<string, {id:string;order:number;target:number}[]>();
  const endpointPairs=cables.flatMap(cable=>{
    const from=byId.get(cable.from.deviceId),to=byId.get(cable.to.deviceId);
    const a=from?.ports.find(port=>port.id===cable.from.portId),b=to?.ports.find(port=>port.id===cable.to.portId);
    if(!from||!to||!a||!b)return [];
    const key=JSON.stringify([from.id,to.id,a.side,b.side]);
    const neighbors=lanes.get(key)??[];
    neighbors.push({id:cable.id,order:a.order,target:b.order});lanes.set(key,neighbors);
    return [{cable,from,to,a,b,key}];
  });
  const positions=new Map<string,number>();
  for(const group of lanes.values()){
    group.sort((a,b)=>a.order-b.order||a.target-b.target||a.id.localeCompare(b.id));
    group.forEach(({id},index)=>positions.set(id,index));
  }
  let computed=0;
  const byCable=new Map<string,CachedWire>();
  const reservations=new LaneReservations(spacing);
  const requests=endpointPairs.map(pair=>{
    const {cable,from,to,a,b,key}=pair;
    const origin=portAnchor(from,a),destination=portAnchor(to,b);
    const index=positions.get(cable.id)!;
    const normal=normals[a.side];
    const forward=normal.x*(destination.x-origin.x)+normal.y*(destination.y-origin.y);
    const shift=normal.x*(destination.y-origin.y)+normal.y*(destination.x-origin.x);
    const targetNormal=normals[b.side];
    const facing=normal.x===-targetNormal.x&&normal.y===-targetNormal.y;
    const spread=Math.min(index,12)*spacing*(facing&&forward>0&&shift>0?-1:1);
    const signature=JSON.stringify([key,a.id,b.id,origin.x,origin.y,destination.x,destination.y]);
    const ends={from:JSON.stringify([from.id,a.id]),to:JSON.stringify([to.id,b.id])};
    return {...pair,origin,destination,index,spread,signature,ends};
  });
  const terminals=new Set<string>();
  for(const {origin,destination,a,b,ends} of requests){
    if(!terminals.has(ends.from)){reservations.protect(origin,a.side,routeClearance,ends.from);terminals.add(ends.from);}
    if(!terminals.has(ends.to)){reservations.protect(destination,b.side,routeClearance,ends.to);terminals.add(ends.to);}
  }
  const inputsChanged=sceneChanged||previous?.byCable.size!==requests.length||
    requests.some(({cable,signature})=>previous.byCable.get(cable.id)?.signature!==signature);
  for(const {cable,from,to,signature,ends} of requests){
    const old=previous?.byCable.get(cable.id);
    if(old?.signature===signature){
      const points=old.wire.points;
      const invalid=old.wire.route?.state==='routed'?changed.some(box=>points.some((point,i)=>{
        if(!i||i===1&&box.id===from.id||i===points.length-1&&box.id===to.id)return false;
        return crossesBox(points[i-1]!,point,box);
      })):inputsChanged;
      if(!invalid){
        const wire=old.wire.cable===cable?old.wire:{...old.wire,cable};
        byCable.set(cable.id,{signature,wire});
        if(wire.route?.state==='routed')reservations.reserve(points,ends);
      }
    }
  }
  for(const {cable,from,to,a,b,origin,destination,index,spread,signature,ends} of requests){
    if(byCable.has(cable.id))continue;
    computed++;
    const result=routeOrthogonal({id:from.id,point:origin,side:a.side},{id:to.id,point:destination,side:b.side},obstacles,index,spread,reservations,ends);
    const points=result.points??previewPath(origin,destination,a.side,b.side,Math.max(-26,Math.min(26,spread)));
    if(result.points)reservations.reserve(points,ends);
    byCable.set(cable.id,{signature,wire:{cable,points,route:result.status}});
  }
  const wires=requests.map(({cable})=>byCable.get(cable.id)!.wire);
  return {boxes,byCable,wires,elapsed:performance.now()-started,computed,spacing};
}

export function getWires(devices:Device[],cables:Cable[]):Wire[] {
  return getRouteScene(devices,cables).wires;
}

export function moveWires(wires:Wire[],device:Device,byId:Map<string,Device>,indices:Map<string,number>) {
  const obstacle=routeBox(device.id,device.at,deviceSize(device));
  const provisional:RouteStatus={state:'provisional',reason:'dragging'};
  return wires.map(wire=>{
    const {cable}=wire;
    if(cable.from.deviceId!==device.id&&cable.to.deviceId!==device.id){
      return wire.route?.state==='routed'&&pathCrossesBox(wire.points,obstacle)?{...wire,route:provisional}:wire;
    }
    const from=cable.from.deviceId===device.id?device:byId.get(cable.from.deviceId);
    const to=cable.to.deviceId===device.id?device:byId.get(cable.to.deviceId);
    return previewConnection(wire,from,to,indices.get(cable.id)??0);
  });
}
export function previewConnection(wire:Wire,from:Device|undefined,to:Device|undefined,index:number):Wire {
  const {cable}=wire;
  const a=from?.ports.find(port=>port.id===cable.from.portId),b=to?.ports.find(port=>port.id===cable.to.portId);
  if(!from||!to||!a||!b)return wire;
  return {cable,points:previewPath(portAnchor(from,a),portAnchor(to,b),a.side,b.side,(index%5-2)*11),route:{state:'provisional',reason:'dragging'}};
}

export function deviceBounds(devices:readonly Device[]):BoxBounds|undefined {
  if(!devices.length)return;
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
  for(const device of devices){
    const {width,height}=deviceSize(device);
    x=Math.min(x,device.at.x); y=Math.min(y,device.at.y);
    right=Math.max(right,device.at.x+width); bottom=Math.max(bottom,device.at.y+height);
  }
  return {x,y,width:right-x,height:bottom-y};
}
export type BoxBounds=Point&Size;
export function labelPosition(points:Point[],width:number,boxes:BoxBounds[]):Point|undefined {
  const segments=points.slice(1).map((b,i)=>({a:points[i]!,b})).slice(1,-1);
  const free=(x:number,y:number)=>!boxes.some(box=>x+width/2+3>box.x&&x-width/2-3<box.x+box.width&&y+9>box.y&&y-9<box.y+box.height);
  const horizontal=segments.filter(({a,b})=>a.y===b.y&&Math.abs(a.x-b.x)>36)
    .sort((a,b)=>Math.abs(b.a.x-b.b.x)-Math.abs(a.a.x-a.b.x));
  for(const minimum of [width+24,36]) {
    for(const {a,b} of horizontal) {
      if(Math.abs(a.x-b.x)<=minimum)continue;
      const x=(a.x+b.x)/2;
      if(free(x,a.y-11))return {x,y:a.y-11};
      if(free(x,a.y+11))return {x,y:a.y+11};
    }
  }
  const vertical=segments.filter(({a,b})=>a.x===b.x&&Math.abs(a.y-b.y)>36)
    .sort((a,b)=>Math.abs(b.a.y-b.b.y)-Math.abs(a.a.y-a.b.y));
  for(const {a,b} of vertical) {
    const y=(a.y+b.y)/2;
    for(const direction of [1,-1]) {
      const x=a.x+direction*(width/2+8);
      if(free(x,y))return {x,y};
    }
  }
}
export function fitView(devices: Device[], wires: Wire[], size: Size): View {
  if (!devices.length || size.width <= 0 || size.height <= 0) return { x: 0, y: 0, zoom: 1 };
  const points = devices.flatMap(device => {
    const { width, height } = deviceSize(device);
    return [device.at, { x: device.at.x + width, y: device.at.y + height }];
  }).concat(wires.flatMap(wire => wire.points));
  const x1 = Math.min(...points.map(p => p.x)), y1 = Math.min(...points.map(p => p.y));
  const x2 = Math.max(...points.map(p => p.x)), y2 = Math.max(...points.map(p => p.y));
  const margin = Math.min(48, size.width / 9, size.height / 9);
  const zoom = Math.max(.1, Math.min(4, (size.width - margin * 2) / Math.max(1, x2 - x1), (size.height - margin * 2) / Math.max(1, y2 - y1)));
  return boundedView({ zoom, x: (size.width - (x1 + x2) * zoom) / 2, y: (size.height - (y1 + y2) * zoom) / 2 });
}
