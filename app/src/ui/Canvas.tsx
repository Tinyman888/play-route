import { cloneElement, forwardRef, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent as ReactPointer, type MouseEvent as ReactMouse } from 'react';
import { Box, Focus, Link2, Maximize, Maximize2, Minus, MoveHorizontal, Plus, Route, X } from 'lucide-react';
import { deviceDomain, type Template } from '../domain/catalog';
import { boundedView, deviceBounds, deviceSize, normals, fitView, getRouteScene, labelPosition, moveWires, portAnchor, previewConnection, previewPath, projectPoint, unprojectPoint, zoomAt, type RouteScene, type Wire } from '../domain/geometry';
import { boundedTranslation, defaultView, diagramGrid, domains, endpointPort, type Cable, type Device, type Domain, type Endpoint, type EquipmentGroup, type NodeSize, type Page, type Point, type Port, type Size, type View, sameEndpoint, signals } from '../domain/model';
import { endLabel,validateLink,type CableEnd } from '../domain/commands';
import type { TargetFeedback } from '../domain/connection-targets';
import { templateDrag } from './Equipment';
import { cableSelectionIds, deviceSelectionIds, selectDevices, type Selection } from './Inspector';
import { EquipmentIcon } from './primitives';
import { nearestMagnet, motionPresets, useMotion, useMotionContext, type Easing } from '../motion';
import { portText } from '../domain/hardware';
import { cableCaption, deriveMapping, endpointKey, mappingFor, type Mapping } from '../domain/mapping';
import { NodeHeading } from './NodeHeading';
import { PatchBody, type PortAnnotationActions } from './PatchBody';
import { useNodeTransition } from './node-transition';
import { patchLayout, resizePatch } from '../domain/patch-layout';
import { contrastInk, headerColorFor } from '../domain/header-color';
import { isFiberMedium } from '../domain/signal-format';
import type { TraceFocus } from '../domain/interactive-trace';
import { FlowPulse, svgPath as path } from './WireFlow';
import { roundedRoute, type RouteStatus } from '../domain/router';

export type ContextEvent=ReactMouse|React.KeyboardEvent;
export type Mode = 'select' | 'marquee' | 'connect' | 'pan';
export type CanvasApi = { visibleHeight:()=>number; center: () => Point; focusDevice: (device: Device,portId?:string,connection?:boolean) => void; fitConnection:(id:string)=>void; fit: () => void; cancelDrag: () => boolean };
type ResizeAxis = 'width' | 'corner';
type Gesture = { kind: 'pan'; pointer: number; start: Point; base: View; moved: boolean } |
  { kind: 'node'; pointer: number; device: Device; start: Point; base: View; moved: boolean; at: Point; duplicate: boolean; equipmentGroupId?:string; group: Device[]; origins: Point[]; delta:Point } |
  { kind:'marquee'; pointer:number; start:Point; base:View; moved:boolean; additive:boolean } |
  { kind: 'resize'; pointer: number; device: Device; start: Point; base: View; size: Size; axis: ResizeAxis; moved: boolean } |
  { kind: 'pinch'; anchor: Point; distance: number; base: View };
type Props = PortAnnotationActions&{
  layoutControls?:ReactNode;
  traceFocus?:TraceFocus;
  onPortTraceMenu?:(event:ContextEvent,end:Endpoint)=>void;
  activeEquipmentGroup?:string;
  onEquipmentGroupSelect?:(group:EquipmentGroup)=>void;
  onEquipmentGroupMenu?:(event:ContextEvent,id:string)=>void;
  placementGhost?:Size&{valid:(point:Point)=>boolean};
  page: Page; laneSpacing?:number; invalidPort?: Endpoint | null; locatedPort?: Endpoint | null; initialView?: View; writeView: (view: View) => void;
  viewer: boolean; mode: Mode; space: boolean; selection: Selection; source: Endpoint | null; placing: Pick<Template,'id'|'name'> | null;
  mapping?: Map<string,Mapping[]>; onLocate?:(mapping:Mapping)=>void; cableLabels?:boolean; adaptations?:ReadonlyMap<string,string>; onCableLabels?:(value:boolean)=>void;
  shownDomains: ReadonlySet<Domain>; onSelection: (selection: Selection) => void; onPort: (endpoint: Endpoint) => void;
  onMoveGroup?:(ids:string[],delta:Point)=>void; onDuplicateGroup?:(ids:string[],delta:Point,equipmentGroupId?:string)=>void;
  onMove: (deviceId: string, at: Point) => void; onResize?: (deviceId: string, size: NodeSize) => void; onPlace: (templateId: string, at: Point) => void;
  onDropEquipment?:(templateId:string, at:Point)=>void; onDuplicate?:(deviceId:string,at:Point)=>void; onNodeMenu?:(event:ContextEvent,id?:string)=>void;
  onCableMenu?:(event:ContextEvent,id:string)=>void;
  targetFeedback?:ReadonlyMap<string,TargetFeedback>;
  portDrag?:Endpoint|null; onPortDrag?:(endpoint:Endpoint|null)=>void; onPortDrop?:(start:Endpoint,end:Endpoint|null)=>void;
  reconnect?:{cable:Cable;end:CableEnd}; onReconnectStart?:(id:string,end:CableEnd)=>void;
  onReconnectPicker?:(id:string,end:CableEnd)=>void; onReconnectDrop?:(endpoint:Endpoint|null)=>void;
  onRouteStatus?:(id:string|undefined,status:RouteStatus|undefined)=>void;
  openLibrary: () => void; openTopology?: () => void; openExample: () => void; choosePort: () => void; cancelAction: () => void;
};
const noHighlights:ReadonlySet<string>=new Set();
const PortHandle=memo(function PortHandle({ device, port, source, page, viewer, trigger, startDrag, feedback, scanning, highlighted, bad, magnetic, related, links, proxy, onNotes, traced }: {
  traced?:boolean;
  device: Device; port: Port; source: Endpoint | null; page: Page; viewer: boolean; trigger: (endpoint: Endpoint, pointer: boolean) => void; startDrag:(event:ReactPointer<HTMLButtonElement>,endpoint:Endpoint)=>void; highlighted: boolean; bad: boolean; magnetic: boolean; related: boolean;
  links:Mapping[]; proxy?:boolean; feedback?:TargetFeedback; scanning?:boolean; onNotes?:PortAnnotationActions['onNotes'];
}) {
  const [tip, setTip] = useState(false);
  const endpoint = { deviceId: device.id, portId: port.id };
  const selection = source && sameEndpoint(source, endpoint);
  const checked = !scanning&&source && !selection&&!proxy ? validateLink(page, source, endpoint) : null;
  const compatible = feedback?.status==='available'||checked && (checked.ok || checked.code === 'loopback');
  const position = portAnchor(device, port);
  const occupied = links.length>0;
  const domain = signals[port.capabilities[0] ?? '']?.domain ?? 'video';
  const label = device.code + ' ' + port.label;
  const status=feedback?.status??(scanning&&!selection?'irrelevant':undefined);
  const reason = feedback?' · '+feedback.message:checked && !checked.ok && checked.code !== 'loopback' ? ' · ' + checked.message : '';
  return <div className={'device-port port-' + port.side + ' domain-' + domain + (proxy?' port-proxy':'') + (compatible ? ' compatible' : '') + (selection ? ' source' : '') + (source && checked && !compatible && !bad ? ' incompatible' : '') + (highlighted ? ' endpoint-lit' : '') + (bad ? ' invalid' : '') + (magnetic ? ' magnetic' : '') + (status?' port-status-'+status:'') + (related ? ' related' : '')}
    data-port-status={status} style={{ left: position.x - device.at.x, top: position.y - device.at.y }}>
    {!device.projection&&<span className="port-name" title={portText(port)}>{portText(port)}</span>}
    {viewer||proxy||port.informational||port.logical ? <span data-port-id={port.id} data-signal-traced={traced||undefined} title={portText(port)} className={'port-target inactive ' + (occupied ? 'connected' : '')}><span className="port-center"/></span> : <button className={'port-target ' + (occupied ? 'connected' : '')}
      aria-label={label} aria-pressed={!!selection} aria-describedby={tip ? 'port-tip-' + port.id : undefined} onMouseEnter={() => setTip(true)} onMouseLeave={() => setTip(false)} onFocus={() => setTip(true)} onBlur={() => setTip(false)}
      data-port-id={port.id} data-signal-traced={traced||undefined} onPointerDown={event => startDrag(event,endpoint)} onClick={event => trigger(endpoint,event.detail>0)}
      onContextMenu={onNotes?event=>{event.preventDefault();event.stopPropagation();onNotes(endpoint);}:undefined}>
      <span className="port-center" aria-hidden="true"/>{status&&status!=='irrelevant'&&<span className="port-status-symbol" aria-hidden="true">{status==='available'?'+':status==='occupied'?'!':status==='converter'?'↗':'×'}</span>}
    </button>}
    {tip && <span className="port-tooltip" role="tooltip" id={'port-tip-' + port.id}><strong>{portText(port)}</strong><span>{port.role} · {port.connector}</span><span>{port.capabilities.map(key => signals[key]?.name ?? key).join(', ')} · {status==='occupied'||occupied ? 'In use' : 'Available'}</span>{port.signalLabel&&<span>Signal Label · {port.signalLabel}</span>}{port.notes&&<span>Port Notes available</span>}{reason && <span>{reason.slice(3)}</span>}</span>}
  </div>;
});

const CanvasCard=memo(function CanvasCard({device,at,page,source,viewer,selected,related,dim,lift,enter,onEnterDone,bad,snap,located,highlights,motionPorts,mapping,onPort,onPortDragStart,onMoveStart,onSelect,onNodeMenu,onLabel,onNotes,onDirection,onDeckConfig,onLocate,canResize,onResizeStart,onResizeKey,emphasis,portScale,targetFeedback,suspendMotion,tracePorts,traced,onPortTraceMenu}:PortAnnotationActions&{
  tracePorts?:ReadonlySet<string>; traced?:boolean; onPortTraceMenu?:Props['onPortTraceMenu'];
  device:Device;page:Page;source:Endpoint|null;viewer:boolean;selected:boolean;related:boolean;dim:boolean;lift:boolean;enter:boolean;
  at:Point; onEnterDone:(id:string)=>void; targetFeedback?:Props['targetFeedback']; canResize:boolean; emphasis:boolean; portScale:number; suspendMotion:boolean;
  onResizeStart:(event:ReactPointer<HTMLButtonElement>,device:Device,axis:ResizeAxis)=>void;
  onResizeKey:(device:Device,axis:ResizeAxis,dx:number,dy:number)=>void;
  bad?:string;snap?:string;located?:string;highlights:ReadonlySet<string>;motionPorts:ReadonlySet<string>;mapping:Map<string,Mapping[]>;
  onPort:(endpoint:Endpoint,pointer:boolean)=>void;onPortDragStart:(event:ReactPointer<HTMLButtonElement>,endpoint:Endpoint)=>void;onMoveStart:(event:ReactPointer<HTMLElement>,device:Device)=>void;onSelect:(selection:Selection,additive?:boolean)=>void;onNodeMenu:Props['onNodeMenu'];onLocate?:Props['onLocate'];
}) {
  const layout=patchLayout(device);
  const article=useRef<HTMLElement>(null);
  useNodeTransition(article,device,layout,suspendMotion);
  const box=deviceSize(device);
  const header=headerColorFor(device);
  function portMenu(event:ContextEvent) {
    if (!onPortTraceMenu || !(event.target instanceof Element)) return false;
    const item=event.target.closest<HTMLElement>('[data-port-id],[data-patch-port]');
    const port=device.ports.find(port=>port.id===(item?.dataset.portId ?? item?.dataset.patchPort));
    if (!port || port.informational || port.logical) return false;
    event.preventDefault(); event.stopPropagation();
    onPortTraceMenu(event,{deviceId:device.id,portId:port.id});
    return true;
  }
  const style={left:device.at.x,top:device.at.y,...box,'--patch-head-top':(layout?.headTop??0)+'px','--patch-head-height':(layout?.headHeight??45)+'px','--patch-code-width':(layout?.codeWidth??52)+'px',
    ...(at!==device.at?{translate:(at.x-device.at.x)+'px '+(at.y-device.at.y)+'px'}:{}),
    ...(header?{'--node-header':header,'--node-header-ink':contrastInk(header)}:{})} as CSSProperties;
  return <article ref={article} className={'device-card domain-'+deviceDomain(device)+(layout?' patch-node':'')+(selected?' device-selected':'')+(related?' device-related':'')+(dim?' scene-dim':'')+(lift?' device-lifted':'')+(enter?' device-enter':'')}
    onKeyDown={event=>{if(!event.defaultPrevented&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey))portMenu(event);}}
    onContextMenu={event=>{if(portMenu(event))return;if(!viewer&&onNodeMenu&&!(event.target instanceof Element&&event.target.closest('input,textarea,[contenteditable]'))){event.preventDefault();event.stopPropagation();onNodeMenu(event,device.id);}}}
    onAnimationEnd={enter?event=>{if(event.target===event.currentTarget&&event.animationName==='device-in')onEnterDone(device.id);}:undefined}
    data-signal-traced={traced||undefined} data-device-id={device.id} data-world-x={at.x} data-world-y={at.y} data-display-mode={device.projection?.mode} style={style}>
    <button className="device-head" aria-label={'Inspect '+device.name+' '+device.code} aria-pressed={selected}
      onPointerDown={event=>onMoveStart(event,device)} onKeyDown={event=>{if(!viewer&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey))onNodeMenu?.(event,device.id);}} onClick={event=>{if(event.detail===0)onSelect({kind:'device',id:device.id},event.shiftKey);}}><NodeHeading device={device}/></button>
    {layout&&<PatchBody device={device} mapping={mapping} highlighted={highlights} motionPorts={motionPorts} tracePorts={tracePorts} located={located} emphasis={emphasis} portScale={portScale} onLocate={onLocate} onLabel={viewer?undefined:onLabel} onNotes={onNotes} onDirection={viewer?undefined:onDirection} onDeckConfig={viewer?undefined:onDeckConfig}/>}
    {device.ports.map(port=>{
      const proxy=!!layout&&!layout.visible.has(port.id);
      const links=mappingFor(mapping,device,port);
      if(proxy&&!links.length&&located!==port.id&&!tracePorts?.has(port.id))return null;
      return <PortHandle key={port.id} device={device} port={port} source={source} page={page} viewer={viewer} trigger={onPort} startDrag={onPortDragStart} scanning={!!targetFeedback} feedback={targetFeedback?.get(endpointKey({deviceId:device.id,portId:port.id}))} related={related} links={links}
        traced={tracePorts?.has(port.id)} highlighted={located===port.id||highlights.has(port.id)} magnetic={snap===port.id} bad={bad===port.id} proxy={proxy} onNotes={onNotes}/>;
    })}
    {canResize && (['width','corner'] as const).map(axis=><button key={axis} type="button"
      className={'node-resize node-resize-'+axis} data-resize-axis={axis}
      aria-label={(axis==='width'?'Resize width':'Resize width and height')+' · '+device.code}
      title={axis==='width'?'Drag to resize width · Left / Right arrows':'Drag to resize · Arrow keys'}
      onPointerDown={event=>onResizeStart(event,device,axis)}
      onKeyDown={event=>{
        const dx = event.key==='ArrowLeft' ? -1 : event.key==='ArrowRight' ? 1 : 0;
        const dy = event.key==='ArrowUp' ? -1 : event.key==='ArrowDown' ? 1 : 0;
        if (!dx && (!dy || axis==='width')) return;
        event.preventDefault();
        event.stopPropagation();
        const step=event.shiftKey ? 32 : 8;
        onResizeKey(device,axis,dx*step,dy*step);
      }}>{axis==='width'?<MoveHorizontal size={13}/>:<Maximize2 size={12}/>}</button>)}
  </article>;
});

const CanvasWire=memo(function CanvasWire({wire,index,picked,primary,emphasized,dim,glowLevel,endpointPulse,interactive,onPick,onMenu,traced}:{
  traced:boolean;
  wire:Wire;index:number;picked:boolean;primary:boolean;emphasized:boolean;dim:boolean;glowLevel:number;endpointPulse:boolean;interactive:boolean;
  onMenu?:Props['onCableMenu'];
  onPick:(id:string,shift:boolean,event?:React.MouseEvent<SVGPathElement>)=>void;
}) {
  const {cable,points,route}=wire;
  const d=roundedRoute(points);
  const state=route?.state??'provisional';
  const label=(signals[cable.signal]?.name??'Signal')+' cable '+(index+1);
  return <g data-signal-traced={traced||undefined} data-route-state={state} className={'wire domain-'+(signals[cable.signal]?.domain??'video')+(isFiberMedium(cable.signal)?' wire-media':'')+(picked?' wire-selected':'')+(primary?' wire-primary':'')+(emphasized?' wire-related':'')+(dim?' scene-dim':'')} style={{'--glow-level':glowLevel/100,...(cable.color?{'--signal':cable.color,'--wire-contrast':contrastInk(cable.color)}:{})} as CSSProperties}>
    {cable.color&&<path className="wire-contrast" d={d} vectorEffect="non-scaling-stroke"/>}
    {primary&&glowLevel>0&&state!=='blocked'&&<><path className="wire-glow" d={d} vectorEffect="non-scaling-stroke"/><path className="wire-glow-inner" d={d} vectorEffect="non-scaling-stroke"/></>}
    {endpointPulse&&[points[0]!,points.at(-1)!].map((point,index)=><circle key={index}
      className="wire-endpoint-halo" cx={point.x} cy={point.y} r={9} vectorEffect="non-scaling-stroke"/>)}
    <path d={d} vectorEffect="non-scaling-stroke" className="wire-line" data-wire-id={cable.id}/>
    <path d={d} vectorEffect="non-scaling-stroke" className="wire-hit" role="button" tabIndex={0} aria-label={label} aria-pressed={picked} data-hit-wire={cable.id}
      onPointerDown={event=>{if(interactive)event.stopPropagation();}} onClick={event=>{if(interactive)onPick(cable.id,event.shiftKey,event);}}
      onContextMenu={event=>{if(onMenu){event.stopPropagation();onMenu(event,cable.id);}}}
      onKeyDown={event=>{if(onMenu&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)){event.stopPropagation();onMenu(event,cable.id);return;}if(interactive&&(event.key===' '||event.key==='Enter')){event.preventDefault();event.stopPropagation();onPick(cable.id,event.shiftKey);}}}>
      <title>{label+' · '+(state==='routed'?'Routed':state==='blocked'?'Route blocked':'Preview route')+' · Shift-click to add or remove. Click again to cycle overlapping cables.'}</title>
    </path>
  </g>;
});

export const Canvas = forwardRef<CanvasApi, Props>(function Canvas({
  page, traceFocus, onPortTraceMenu, laneSpacing, invalidPort, locatedPort, initialView, writeView, viewer, mode, space, selection, source, portDrag, onPortDrag, onPortDrop, placing, shownDomains, placementGhost, layoutControls, activeEquipmentGroup, onEquipmentGroupSelect, onEquipmentGroupMenu,
  onSelection, onPort, onMove, onMoveGroup, onDuplicateGroup, onResize, onPlace, onDropEquipment, onDuplicate, onNodeMenu, onCableMenu, onRouteStatus, targetFeedback, reconnect, onReconnectStart, onReconnectPicker, onReconnectDrop, openLibrary, openTopology, openExample, choosePort, cancelAction, mapping, onLocate, onLabel, onNotes, onDirection, onDeckConfig, cableLabels=false,adaptations,onCableLabels,
}, api) {
  const portMapping=useMemo(()=>mapping??deriveMapping(page),[mapping,page]);
  const portPointer=useRef<{id:number;origin:Endpoint;start:Point;moved:boolean}|null>(null);
  const suppressPortClick=useRef(false);
  const actions=useRef({onSelection,onPort,onLocate,onLabel,onNotes,onDirection,onDeckConfig,onNodeMenu,onCableMenu,onPortTraceMenu,selection});
  actions.current={onSelection,onPort,onLocate,onLabel,onNotes,onDirection,onDeckConfig,onNodeMenu,onCableMenu,onPortTraceMenu,selection};
  const stable=useMemo(()=>({
    select:(value:Selection,additive=false)=>{
      const {selection,onSelection}=actions.current;
      if(!additive||value?.kind!=='device'){onSelection(value);return;}
      const ids=deviceSelectionIds(selection);
      onSelection(selectDevices(ids.includes(value.id)?ids.filter(id=>id!==value.id):[...ids,value.id]));
    },
    port:(endpoint:Endpoint,pointer:boolean)=>{
      if(pointer&&suppressPortClick.current){suppressPortClick.current=false;return;}
      actions.current.onPort(endpoint);
    },
    locate:(link:Mapping)=>actions.current.onLocate?.(link),
    label:(endpoint:Endpoint,value:string)=>actions.current.onLabel?.(endpoint,value),
    notes:(endpoint:Endpoint)=>actions.current.onNotes?.(endpoint),
    direction:(endpoint:Endpoint)=>actions.current.onDirection?.(endpoint),
    deckConfig:(intent:Parameters<NonNullable<PortAnnotationActions['onDeckConfig']>>[0])=>actions.current.onDeckConfig?.(intent),
    menu:(event:ContextEvent,id?:string)=>actions.current.onNodeMenu?.(event,id),
    portTraceMenu:(event:ContextEvent,end:Endpoint)=>actions.current.onPortTraceMenu?.(event,end),
    cableMenu:(event:ContextEvent,id:string)=>actions.current.onCableMenu?.(event,id),
    wire:(id:string,shift:boolean,event?:React.MouseEvent<SVGPathElement>)=>{
      const selected=actions.current.selection;
      if(shift){
        const previous=cableSelectionIds(selected);
        const ids=previous.includes(id)?previous.filter(item=>item!==id):[...previous,id];
        const primary=ids.at(-1);
        actions.current.onSelection(primary?{kind:'cable',id:primary,...(ids.length>1?{ids}:{})}:null);
        return;
      }
      const ids=event?[...new Set(document.elementsFromPoint(event.clientX,event.clientY).map(node=>node.getAttribute('data-hit-wire')).filter(Boolean))]:[];
      const current=selected?.kind==='cable'?ids.indexOf(selected.id):-1;
      actions.current.onSelection({kind:'cable',id:ids.length>1?ids[(current+1)%ids.length]??id:id});
    },
  }),[]);
  const settings = useMotion(state => state.settings);
  const { reduced, hidden } = useMotionContext(settings.intensity,settings.preset);
  const stage = useRef<HTMLDivElement>(null);
  const camera = useRef<number>(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [snapAt, setSnapAt] = useState<Endpoint | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(()=>new Set());
  const [departures, setDepartures] = useState<Device[]>([]);
  const finishEntrance=useCallback((id:string)=>setNewIds(ids=>{
    if(!ids.has(id))return ids;
    const remaining=new Set(ids);
    remaining.delete(id);
    return remaining;
  }),[]);
  const priorCards = useRef(page.devices);
  useEffect(() => {
    const old = priorCards.current;
    priorCards.current = page.devices;
    if (reduced) {
      setNewIds(ids=>ids.size?new Set():ids);
      setDepartures(items=>items.length?[]:items);
      return;
    }
    if(old===page.devices)return;
    const previousIds = new Set(old.map(device => device.id));
    const next = new Set(page.devices.map(device => device.id));
    const added = page.devices.filter(device => !previousIds.has(device.id));
    const removed = old.filter(device => !next.has(device.id));
    if (added.length || removed.length) setNewIds(ids=>{
      const entering=new Set([...ids].filter(id=>next.has(id)));
      for(const device of added)entering.add(device.id);
      return entering;
    });
    if (removed.length) setDepartures(removed);
  }, [page.devices, reduced]);
  const viewRef = useRef(boundedView(initialView ?? defaultView));
  const [view, setView] = useState(viewRef.current);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [dropOver,setDropOver]=useState(false);
  const [copyGhost,setCopyGhost]=useState<{device:Device;at:Point}|null>(null);
  const [groupDrag,setGroupDrag]=useState<{delta:Point;duplicate:boolean}|null>(null);
  const [marquee,setMarquee]=useState<{start:Point;end:Point}|null>(null);
  const [moving, setMoving] = useState<{ id: string; at: Point } | null>(null);
  const [resizing, setResizing] = useState<{ id: string; size: NodeSize } | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const active = useRef<Gesture | null>(null);
  const reconnectPointer=useRef<{id:number;start:Point}|null>(null);
  const wheelCommit = useRef<number>(undefined);
  const initialFit = useRef(!initialView && page.devices.length > 0);
  const draftDeviceId = moving?.id ?? resizing?.id;
  const draftIndex=useMemo(()=>draftDeviceId?page.devices.findIndex(device=>device.id===draftDeviceId):-1,[page.devices,draftDeviceId]);
  const draftOriginal=page.devices[draftIndex];
  const draftNode = useMemo(()=>{
    if (!draftOriginal) return undefined;
    return moving ? {...draftOriginal,at:moving.at} : {...draftOriginal,nodeSize:resizing?.size};
  },[draftOriginal,moving,resizing]);
  const devices = useMemo(()=>draftNode ? page.devices.map(device=>device.id===draftNode.id ? draftNode : device) : page.devices,[page.devices,draftNode]);
  const previousRoutes=useRef<RouteScene>(undefined);
  const routeScene=useMemo(()=>getRouteScene(page.devices,page.cables,previousRoutes.current,laneSpacing),[page.devices,page.cables,laneSpacing]);
  useLayoutEffect(()=>{previousRoutes.current=routeScene;},[routeScene]);
  const baseWires=routeScene.wires;
  const byId=useMemo(()=>new Map(page.devices.map(device=>[device.id,device])),[page.devices]);
  const deviceIndices=useMemo(()=>new Map(page.devices.map((device,index)=>[device.id,index])),[page.devices]);
  const pickedDevices=useMemo(()=>new Set(deviceSelectionIds(selection)),[selection]);
  const group=useMemo(()=>selection?.kind==='devices'?selection.ids.flatMap(id=>{
    const device=byId.get(id);
    return device?[device]:[];
  }):[],[selection,byId]);
  const groupBounds=useMemo(()=>deviceBounds(group),[group]);
  const equipmentGroups=useMemo(()=>(page.equipmentGroups??[]).flatMap(group=>{
    const members=group.deviceIds.flatMap(id=>{const device=byId.get(id);return device?[device]:[];});
    const bounds=deviceBounds(members);
    return bounds?[{group,members,bounds}]:[];
  }),[page.equipmentGroups,byId]);
  const movedGroup=useMemo(()=>groupDrag?new Map(group.map(device=>[device.id,{
    ...device,at:{x:device.at.x+groupDrag.delta.x,y:device.at.y+groupDrag.delta.y},
  }])):undefined,[groupDrag,group]);
  const indices=useMemo(()=>new Map(page.cables.map((cable,index)=>[cable.id,index])),[page.cables]);
  const wires=useMemo(()=>{
    return draftNode ? moveWires(baseWires,draftNode,byId,indices) : baseWires;
  },[draftNode,baseWires,byId,indices]);
  const primaryId=selection?.kind==='cable'&&!selection.ids?selection.id:undefined;
  const status=primaryId?wires.find(wire=>wire.cable.id===primaryId)?.route:undefined;
  const reportStatus=useRef(onRouteStatus);
  reportStatus.current=onRouteStatus;
  useEffect(()=>{
    reportStatus.current?.(primaryId,status?.state?{state:status.state,reason:status.reason,blocker:status.blocker}:undefined);
  },[primaryId,status?.state,status?.reason,status?.blocker]);
  const writeRef = useRef(writeView);
  writeRef.current = writeView;

  function update(next: View, persist = false) {
    const safe = boundedView(next);
    viewRef.current = safe;
    setView(safe);
    if (persist) writeRef.current(safe);
  }
  function stopCamera(persist = true) {
    if (!camera.current) return;
    cancelAnimationFrame(camera.current);
    camera.current = 0;
    setCameraActive(false);
    if (persist) writeRef.current(viewRef.current);
  }
  function travel(goal: View, duration = 490,easing:Easing=settings.easing) {
    stopCamera(false);
    const from = viewRef.current;
    const target = boundedView(goal);
    if (reduced || !settings.smooth || (Math.abs(from.x-target.x)+Math.abs(from.y-target.y)+Math.abs(from.zoom-target.zoom) < .001)) {
      update(target, true); return;
    }
    const start = performance.now();
    setCameraActive(true);
    const advance = (time: number) => {
      const t = Math.min(1, (time - start) / duration);
      const step=easing==='glide'?t*t*t*(t*(t*6-15)+10):easing==='quick'?t*t*(3-2*t):(1-Math.cos(Math.PI*t))/2;
      update(t === 1 ? target : {x:from.x+(target.x-from.x)*step,y:from.y+(target.y-from.y)*step,zoom:from.zoom*Math.pow(target.zoom/from.zoom,step)},t===1);
      if (t < 1) camera.current = requestAnimationFrame(advance);
      else { camera.current = 0; setCameraActive(false); }
    };
    camera.current = requestAnimationFrame(advance);
  }
  useEffect(() => () => cancelAnimationFrame(camera.current), []);
  useEffect(() => { if (reduced || hidden) stopCamera(); }, [reduced, hidden]);
  function fit() { travel(fitView(devices, wires, size),520); }
  function cancelDrag() {
    const gesture = active.current;
    const reconnecting=reconnectPointer.current;
    const connecting=portPointer.current;
    portPointer.current=null;
    if(connecting){suppressPortClick.current=true;setCursor(null);setSnapAt(null);onPortDrag?.(null);}
    reconnectPointer.current=null;
    if(reconnecting){setCursor(null);setSnapAt(null);onReconnectDrop?.(null);}
    active.current = null;
    pointers.current.clear();
    if (gesture?.kind==='pan' || gesture?.kind==='pinch') update(gesture.base);
    setCopyGhost(null);
    setGroupDrag(null);setMarquee(null);
    setMoving(null);
    setResizing(null);
    setDragging(false);
    return !!gesture||!!reconnecting||!!connecting;
  }
  useImperativeHandle(api, () => ({
    visibleHeight:()=>size.height/viewRef.current.zoom,
    center: () => unprojectPoint(viewRef.current, { x: size.width / 2, y: size.height / 2 }),
    focusDevice(device,portId,connection) {
      device=devices.find(candidate=>candidate.id===device.id)??device;
      const box = deviceSize(device);
      const zoom = Math.max(viewRef.current.zoom, .7);
      const port=device.ports.find(port=>port.id===portId);
      const at=port?portAnchor(device,port):{x:device.at.x+box.width/2,y:device.at.y+box.height/2};
      const x=connection?size.width/2:port?.side==='left'?size.width*.32:size.width/2;
      travel({ zoom, x: x-at.x*zoom, y: size.height/2-at.y*zoom },530,connection?'glide':settings.easing);
    },
    fitConnection(id) {
      const wire=wires.find(item=>item.cable.id===id);
      if(!wire)return;
      const linked=devices.filter(device=>device.id===wire.cable.from.deviceId||device.id===wire.cable.to.deviceId);
      travel(fitView(linked,[wire],size),535,'glide');
    },
    fit, cancelDrag,
  }));
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (initialFit.current && size.width > 0 && size.height > 0) {
      initialFit.current = false;
      update(fitView(devices, wires, size), true);
    }
  });
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const gesture=active.current;
      if(gesture?.kind==='resize'||gesture?.kind==='marquee'||gesture?.kind==='node'&&gesture.group.length>1)return;
      stopCamera();
      const bounds = el.getBoundingClientRect();
      const previous = viewRef.current;
      const center = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 160 : 1);
      update(zoomAt(previous, previous.zoom * Math.exp(-delta * .0018), center));
      window.clearTimeout(wheelCommit.current);
      wheelCommit.current = window.setTimeout(() => { wheelCommit.current = undefined; writeRef.current(viewRef.current); }, 120);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', wheel);
      if (wheelCommit.current !== undefined) {
        window.clearTimeout(wheelCommit.current);
        writeRef.current(viewRef.current);
      }
    };
  }, []);

  function coords(event: { clientX: number; clientY: number }) {
    const bounds = stage.current!.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }
  function capture(event: ReactPointer) {
    try { stage.current?.setPointerCapture(event.pointerId); } catch { /* A completed pointer has nothing left to capture. */ }
  }
  function pair() {
    const [a, b] = [...pointers.current.values()];
    return a && b ? { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) } : null;
  }
  const targetSlots=useMemo(()=>(source||portDrag||reconnect)?devices.flatMap(device=>device.ports.flatMap(port=>{
    if(port.informational||port.logical||device.projection&&!device.projection.visible.includes(port.id))return [];
    const end={deviceId:device.id,portId:port.id};
    const checked=targetFeedback?.get(endpointKey(end));
    const available=checked?.status==='available'||!!portDrag&&checked?.status==='converter'||!targetFeedback&&!!source&&validateLink(page,source,end).ok;
    return [{end,at:portAnchor(device,port),side:port.side,available}];
  })):[],[source,portDrag,reconnect?.cable,reconnect?.end,targetFeedback,devices,page]);
  function snap(point:Point) {
    if(!settings.snap)return;
    return nearestMagnet(point,targetSlots.filter(item=>item.available).map(item=>({...item,at:projectPoint(viewRef.current,item.at)})));
  }
  function reconnectTarget(point:Point){
    let closest:typeof targetSlots[number]|undefined,distance=15;
    for(const item of targetSlots){
      const position=projectPoint(viewRef.current,item.at);
      const gap=Math.hypot(position.x-point.x,position.y-point.y);
      if(gap<distance){closest={...item,at:position};distance=gap;}
    }
    return closest??snap(point);
  }
  function startPortDrag(event:ReactPointer<HTMLButtonElement>,origin:Endpoint){
    event.stopPropagation();
    suppressPortClick.current=false;
    if(event.button!==0||!onPortDrop||viewer||space||mode==='pan'||source||placing||reconnectPointer.current||active.current||portPointer.current)return;
    event.currentTarget.setPointerCapture(event.pointerId);
    portPointer.current={id:event.pointerId,origin,start:coords(event),moved:false};
  }
  function portUnderPointer(event:ReactPointer){
    for(const element of document.elementsFromPoint(event.clientX,event.clientY)){
      const button=element.closest<HTMLButtonElement>('button[data-port-id]');
      const deviceId=button?.closest<HTMLElement>('[data-device-id]')?.dataset.deviceId;
      const portId=button?.dataset.portId;
      if(deviceId&&portId&&stage.current?.contains(button))return {deviceId,portId};
    }
  }
  function startReconnectDrag(event:ReactPointer<HTMLButtonElement>,cable:Cable,end:CableEnd){
    if(event.button!==0||viewer||!onReconnectStart||active.current||reconnectPointer.current)return;
    event.preventDefault();event.stopPropagation();stopCamera();
    const start=coords(event);
    reconnectPointer.current={id:event.pointerId,start};setCursor(start);
    onReconnectStart(cable.id,end);capture(event);
  }
  function startPan(event: ReactPointer<HTMLDivElement>) {
    if (active.current?.kind==='resize' || event.button !== 0 && event.button !== 1) return;
    stopCamera();
    const at = coords(event);
    const target = source && mode === 'connect' && !space && event.button === 0 ? snap(at) : undefined;
    if (target) { onPort(target.end); return; }
    pointers.current.set(event.pointerId, at);
    const two = pair();
    if (two && event.pointerType === 'touch') {
      setMoving(null);setGroupDrag(null);setMarquee(null);setCopyGhost(null);
      active.current = { kind: 'pinch', anchor: unprojectPoint(viewRef.current, two.center), distance: two.distance, base: viewRef.current };
      setDragging(true);
      capture(event);
      return;
    }
    if (placing && !space && mode !== 'pan' && event.button === 0) {
      pointers.current.delete(event.pointerId);
      onPlace(placing.id, unprojectPoint(viewRef.current, at));
      stage.current?.focus();
      return;
    }
    const drawing=!viewer&&!source&&!portDrag&&!space&&event.button===0&&event.pointerType!=='touch'&&
      (mode==='marquee'||mode==='select'&&event.shiftKey);
    active.current = drawing
      ?{kind:'marquee',pointer:event.pointerId,start:at,base:viewRef.current,moved:false,additive:event.shiftKey}
      :{kind:'pan',pointer:event.pointerId,start:at,base:viewRef.current,moved:false};
    capture(event);
    stage.current?.focus();
  }
  function startNode(event: ReactPointer<HTMLElement>, device: Device, equipment?:{group:EquipmentGroup;members:Device[]}) {
    if (event.button !== 0 && event.button !== 1) return;
    event.stopPropagation();
    if (mode === 'pan' || space || event.button === 1 || pointers.current.size >= 1) {
      startPan(event as ReactPointer<HTMLDivElement>);
      return;
    }
    stopCamera();
    if(!equipment&&event.shiftKey&&!viewer&&(mode==='select'||mode==='marquee')){
      stable.select({kind:'device',id:device.id},true);
      return;
    }
    const movingGroup=equipment?.members??(!activeEquipmentGroup&&pickedDevices.has(device.id)?group:[]);
    if(equipment)onEquipmentGroupSelect?.(equipment.group);
    else if(movingGroup.length<2)onSelection({kind:'device',id:device.id});
    if ((mode !== 'select'&&mode!=='marquee') || viewer) return;
    const at = coords(event);
    pointers.current.set(event.pointerId, at);
    active.current = { kind: 'node', pointer: event.pointerId, device, start: at, base: viewRef.current, moved: false, at:device.at,duplicate:event.altKey&&!!onDuplicate,equipmentGroupId:equipment?.group.id,group:movingGroup,origins:movingGroup.map(item=>item.at),delta:{x:0,y:0} };
    capture(event);
  }
  function startResize(event: ReactPointer<HTMLButtonElement>, device: Device, axis: ResizeAxis) {
    event.stopPropagation();
    if (event.button !== 0 || viewer || source || placing || mode!=='select' || space || active.current) return;
    event.preventDefault();
    stopCamera();
    const at = coords(event);
    pointers.current.set(event.pointerId, at);
    active.current = {kind:'resize', pointer:event.pointerId, device, start:at, base:viewRef.current, size:deviceSize(device), axis, moved:false};
    capture(event);
  }
  function resizeTo(gesture: Extract<Gesture,{kind:'resize'}>, at: Point) {
    const dx=(at.x-gesture.start.x)/gesture.base.zoom, dy=(at.y-gesture.start.y)/gesture.base.zoom;
    return resizePatch(gesture.device,gesture.size,dx,gesture.axis==='corner' ? dy : undefined);
  }
  function move(event: ReactPointer) {
    const at = coords(event);
    const connecting=portPointer.current;
    if(connecting?.id===event.pointerId){
      if(!connecting.moved){
        if(Math.hypot(at.x-connecting.start.x,at.y-connecting.start.y)<5)return;
        connecting.moved=true;stopCamera();onPortDrag?.(connecting.origin);
      }
      const candidate=reconnectTarget(at);
      setCursor(candidate?.at??at);
      setSnapAt(previous=>previous&&candidate&&sameEndpoint(previous,candidate.end)?previous:candidate?.end??null);
      return;
    }
    if(reconnectPointer.current?.id===event.pointerId){
      const candidate=reconnectTarget(at);
      setCursor(candidate?.at??at);
      setSnapAt(previous=>previous&&candidate&&sameEndpoint(previous,candidate.end)?previous:candidate?.end??null);
      return;
    }
    if (source) {
      const candidate = snap(at);
      setCursor(candidate?.at ?? at);
      setSnapAt(prior => prior && candidate && sameEndpoint(prior,candidate.end) ? prior : candidate?.end ?? null);
    }
    if(placementGhost&&!space)setCursor(at);
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, at);
    const gesture = active.current;
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      const two = pair();
      if (two) update(zoomAt(gesture.base, gesture.base.zoom * two.distance / gesture.distance, two.center, gesture.anchor));
      return;
    }
    if (gesture.pointer !== event.pointerId) return;
    const dx = at.x - gesture.start.x, dy = at.y - gesture.start.y;
    if (Math.hypot(dx, dy) < 3 && !gesture.moved) return;
    gesture.moved = true;
    if(gesture.kind==='marquee'){
      setMarquee({start:gesture.start,end:at});
      return;
    }
    setDragging(true);
    if (gesture.kind === 'pan') update({ ...gesture.base, x: gesture.base.x + dx, y: gesture.base.y + dy });
    else if (gesture.kind === 'resize') {
      setResizing({id:gesture.device.id,size:resizeTo(gesture,at)});
    } else {
      gesture.at = { x: gesture.device.at.x + dx / gesture.base.zoom, y: gesture.device.at.y + dy / gesture.base.zoom };
      if(gesture.group.length>1){
        const snapAxis=(value:number,origin:number)=>Math.round(value/diagramGrid)*diagramGrid-origin;
        gesture.delta=boundedTranslation(gesture.origins,{
          x:dx?snapAxis(gesture.at.x,gesture.device.at.x):0,y:dy?snapAxis(gesture.at.y,gesture.device.at.y):0,
        });
        const {delta,duplicate}=gesture;
        setGroupDrag(current=>current?.delta.x===delta.x&&current.delta.y===delta.y?current:{delta,duplicate});
      } else if(gesture.duplicate) setCopyGhost({device:gesture.device,at:gesture.at});
      else setMoving({ id: gesture.device.id, at: gesture.at });
    }
  }
  function finish(event: ReactPointer) {
    const connecting=portPointer.current;
    if(connecting?.id===event.pointerId){
      portPointer.current=null;
      const at=coords(event);
      if(!connecting.moved&&Math.hypot(at.x-connecting.start.x,at.y-connecting.start.y)<5)return;
      suppressPortClick.current=true;setCursor(null);setSnapAt(null);
      const target=portUnderPointer(event)??reconnectTarget(at)?.end;
      onPortDrop?.(connecting.origin,target&&!sameEndpoint(connecting.origin,target)?target:null);
      return;
    }
    const editing=reconnectPointer.current;
    if(editing?.id===event.pointerId){
      const at=coords(event);
      const moved=Math.hypot(at.x-editing.start.x,at.y-editing.start.y)>4;
      reconnectPointer.current=null;setCursor(null);setSnapAt(null);
      onReconnectDrop?.(moved?reconnectTarget(at)?.end??null:null);
      return;
    }
    if (!pointers.current.delete(event.pointerId)) return;
    const gesture = active.current;
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      update(viewRef.current, true);
      const remainder = [...pointers.current.entries()][0];
      active.current = remainder ? { kind: 'pan', pointer: remainder[0], start: remainder[1], base: viewRef.current, moved: true } : null;
    } else if (gesture.pointer === event.pointerId) {
      active.current = null;
      if (gesture.kind === 'node') {
        if(!gesture.moved&&gesture.group.length>1&&!gesture.duplicate&&!gesture.equipmentGroupId)onSelection({kind:'device',id:gesture.device.id});
        if(gesture.moved){
          if(gesture.group.length>1){
            const ids=gesture.group.map(device=>device.id);
            if(gesture.duplicate)onDuplicateGroup?.(ids,gesture.delta,gesture.equipmentGroupId);
            else onMoveGroup?.(ids,gesture.delta);
          }else if(gesture.duplicate)onDuplicate?.(gesture.device.id,gesture.at);
          else onMove(gesture.device.id,gesture.at);
        }
      }
      if(gesture.kind==='marquee'){
        const initial=gesture.additive?deviceSelectionIds(selection):[];
        if(!gesture.moved){
          if(!gesture.additive)onSelection(null);
        }else{
          const a=unprojectPoint(gesture.base,gesture.start),b=unprojectPoint(gesture.base,coords(event));
          const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);
          const ids=page.devices.filter(device=>{
            const {width,height}=deviceSize(device);
            return device.at.x<right&&device.at.x+width>left&&device.at.y<bottom&&device.at.y+height>top;
          }).map(device=>device.id);
          onSelection(selectDevices([...new Set([...initial,...ids])]));
        }
      }
      if (gesture.kind === 'resize' && gesture.moved) onResize?.(gesture.device.id, resizeTo(gesture,coords(event)));
      if (gesture.kind === 'pan' && gesture.moved) update(viewRef.current, true);
      if (gesture.kind === 'pan' && !gesture.moved && !source) onSelection(null);
    }
    setCopyGhost(null);
    setGroupDrag(null);setMarquee(null);
    setMoving(null);
    setResizing(null);
    setDragging(false);
  }
  function stepZoom(factor: number) {
    stopCamera(false);
    update(zoomAt(viewRef.current, viewRef.current.zoom * factor, { x: size.width / 2, y: size.height / 2 }), true);
  }
  const fixed=reconnect?reconnect.cable[reconnect.end==='from'?'to':'from']:source??portDrag;
  const draftDevice = fixed ? devices.find(device=>device.id===fixed.deviceId) : undefined;
  const draftPort = fixed ? endpointPort(page,fixed) : undefined;
  const movingSide=snapAt?endpointPort(page,snapAt)?.side:undefined;
  const draft = draftDevice&&draftPort&&cursor
    ? previewPath(portAnchor(draftDevice,draftPort),unprojectPoint(view,cursor),draftPort.side,movingSide??(reconnect?.end==='from'||portDrag&&draftPort.role==='input'?'right':'left')) : null;
  const editableWire=selection?.kind==='cable'&&!selection.ids&&!viewer&&mode==='select'&&!space&&!source&&!portDrag&&!placing&&!draftNode
    ? wires.find(wire=>wire.cable.id===selection.id&&shownDomains.has(signals[wire.cable.signal]?.domain??'video')) : undefined;
  const fromText = draftDevice && draftPort ? draftDevice.code + ' · ' + draftPort.label : '';
  const screenOrigin = projectPoint(view, { x: 0, y: 0 });
  const grid = Math.max(11, diagramGrid * view.zoom);
  const gridOffset = ((view.zoom * diagramGrid) < 11) ? 0 : grid;
  const nodeDown = useRef(startNode);
  nodeDown.current = startNode;
  const selectedIds=useMemo(()=>new Set(cableSelectionIds(selection)),[selection]);
  const related = useMemo(() => {
    const cables = placementRelations();
    return { cables: new Set(cables.map(cable => cable.id)), devices: new Set([
      ...cables.flatMap(cable => [cable.from.deviceId,cable.to.deviceId]),
      ...pickedDevices,
    ]), endpoints: cables.flatMap(cable => [cable.from,cable.to]) };
    function placementRelations() {
      if (selection?.kind === 'cable') return page.cables.filter(cable => selectedIds.has(cable.id));
      if (pickedDevices.size) return page.cables.filter(cable=>pickedDevices.has(cable.from.deviceId)||pickedDevices.has(cable.to.deviceId));
      return [];
    }
  }, [selection,page.cables,selectedIds,pickedDevices]);
  const captions=useMemo(()=>{
    if(!cableLabels)return [];
    const named=wires.flatMap(wire=>{
      const title=cableCaption(wire.cable);
      return title&&shownDomains.has(signals[wire.cable.signal]?.domain??'video')?[{wire,title}]:[];
    });
    if(!named.length)return [];
    const boxes=devices.map(device=>({...device.at,...deviceSize(device)}));
    return named.flatMap(({wire,title})=>{
      const text=[...title].length>31?[...title].slice(0,30).join('')+'…':title;
      const width=Math.max(34,[...text].length*6.6+13);
      const at=labelPosition(wire.points,width,boxes);
      if(!at)return [];
      // Reserve each accepted label so two captions do not occupy the same rectangle.
      boxes.push({x:at.x-width/2,y:at.y-8,width,height:16});
      return [{id:wire.cable.id,title,text,width,at}];
    });
  },[cableLabels,wires,shownDomains,devices]);
  const adapterScale=view.zoom<.3?0:view.zoom<.74?1:2;
  const adapterMarkers=useMemo(()=>{
    if(!adapterScale||!adaptations?.size)return [];
    const boxes=devices.map(device=>({...device.at,...deviceSize(device)}));
    for(const {at,width} of captions)boxes.push({x:at.x-width/2,y:at.y-8,width,height:16});
    return wires.flatMap(wire=>{
      const {id,signal}=wire.cable,title=adaptations.get(id);
      if(!title||wire.route?.state!=='routed'||!shownDomains.has(signals[signal]?.domain??'video'))return [];
      const endpointClearance=56;
      const clear=[...boxes,...[wire.points[0]!,wire.points.at(-1)!].map(point=>({
        x:point.x-endpointClearance,y:point.y-endpointClearance,width:endpointClearance*2,height:endpointClearance*2,
      }))];
      const fullWidth=title.length*6.5+13;
      const full=adapterScale===2?labelPosition(wire.points,fullWidth,clear):undefined;
      const width=full?fullWidth:22,at=full??labelPosition(wire.points,width,clear);
      if(!at)return [];
      boxes.push({x:at.x-width/2,y:at.y-8,width,height:16});
      return [{id,title,text:full?title:'↔',at,width}];
    });
  },[adapterScale,adaptations,wires,devices,captions,shownDomains]);
  const visibleWireIndices=useMemo(()=>baseWires.flatMap(({cable},index)=>(traceFocus?.cables.has(cable.id)||shownDomains.has(signals[cable.signal]?.domain??'video'))?[index]:[]),[baseWires,shownDomains,traceFocus]);
  const wireElements=useMemo(()=>visibleWireIndices.map((wireIndex,index)=>{
    const wire=baseWires[wireIndex]!;
    const {cable}=wire;
    const picked=selectedIds.has(cable.id);
    const primary=selection?.kind==='cable'&&selection.id===cable.id;
    const traced=!!traceFocus?.cables.has(cable.id);
    const emphasized=related.cables.has(cable.id);
    return <CanvasWire key={cable.id} wire={wire} index={index} picked={picked} primary={primary} emphasized={emphasized}
      traced={traced} dim={traceFocus?!traced&&!picked:!!(settings.focus&&selection&&!emphasized)} glowLevel={settings.glow&&!reduced?settings.glowLevel:0} endpointPulse={primary&&settings.endpoints&&settings.strength>0&&!reduced&&!hidden}
      interactive={!space&&mode!=='pan'&&!source&&!portDrag&&!placing} onPick={stable.wire} onMenu={onCableMenu?stable.cableMenu:undefined}/>;
  }),[baseWires,visibleWireIndices,traceFocus,selection,selectedIds,related,source,portDrag,placing,settings.focus,settings.glow,settings.glowLevel,settings.endpoints,settings.strength,reduced,hidden,space,mode,stable.wire,stable.cableMenu,!!onCableMenu]);
  const singlePreviewWires=draftNode?wireElements.map((element,index)=>{
    const wireIndex=visibleWireIndices[index]!;
    const wire=wires[wireIndex]!;
    return wire===baseWires[wireIndex]?element:cloneElement(element,{wire});
  }):wireElements;
  const groupWireIndices=useMemo(()=>groupBounds?visibleWireIndices.flatMap((index,elementIndex)=>
    related.cables.has(baseWires[index]!.cable.id)?[{index,elementIndex}]:[]):[],
    [baseWires,visibleWireIndices,groupBounds,related.cables]);
  const previewWires=useMemo(()=>{
    if(!movedGroup||groupDrag?.duplicate)return singlePreviewWires;
    const elements=singlePreviewWires.slice();
    for(const {index,elementIndex} of groupWireIndices){
      const wire=baseWires[index]!,{cable}=wire;
      elements[elementIndex]=cloneElement(elements[elementIndex]!,{wire:previewConnection(wire,
        movedGroup.get(cable.from.deviceId)??byId.get(cable.from.deviceId),
        movedGroup.get(cable.to.deviceId)??byId.get(cable.to.deviceId),indices.get(cable.id)??0)});
    }
    return elements;
  },[movedGroup,groupDrag?.duplicate,singlePreviewWires,groupWireIndices,baseWires,byId,indices]);
  const lastHighlights=useRef(new Map<string,ReadonlySet<string>>());
  const highlights=useMemo(()=>{
    const byDevice=new Map<string,Set<string>>();
    for(const end of related.endpoints) {
      const ports=byDevice.get(end.deviceId)??new Set();
      ports.add(end.portId);byDevice.set(end.deviceId,ports);
    }
    return new Map([...byDevice].map(([id,ports])=>{
      const previous=lastHighlights.current.get(id);
      return [id,previous?.size===ports.size&&[...ports].every(port=>previous.has(port))?previous:ports] as const;
    }));
  },[related]);
  useLayoutEffect(()=>{lastHighlights.current=highlights;},[highlights]);
  const motionPorts=useMemo(()=>{
    const result=new Map<string,Set<string>>();
    const primary=selection?.kind==='cable'?page.cables.find(cable=>cable.id===selection.id):undefined;
    for(const endpoint of primary?[primary.from,primary.to]:selection?.kind==='device'?related.endpoints:[]){
      const ports=result.get(endpoint.deviceId)??new Set<string>();
      ports.add(endpoint.portId);result.set(endpoint.deviceId,ports);
    }
    return result;
  },[selection,page.cables,related]);
  const portDown=useRef(startPortDrag);
  portDown.current=startPortDrag;
  const startPort=useRef((event:ReactPointer<HTMLButtonElement>,endpoint:Endpoint)=>portDown.current(event,endpoint)).current;
  const startCard=useRef((event:ReactPointer<HTMLElement>,device:Device)=>nodeDown.current(event,device)).current;
  const resizeActions=useRef({startResize,onResize});
  resizeActions.current={startResize,onResize};
  const resizeHandlers=useMemo(()=>({
    start:(event:ReactPointer<HTMLButtonElement>,device:Device,axis:ResizeAxis)=>resizeActions.current.startResize(event,device,axis),
    key:(device:Device,axis:ResizeAxis,dx:number,dy:number)=>resizeActions.current.onResize?.(device.id,resizePatch(device,deviceSize(device),dx,axis==='corner'?dy:undefined)),
  }),[]);
  const allowResize=!!onResize&&!viewer && mode==='select' && !space && !source && !portDrag && !placing;
  const cardElements=useMemo(()=>page.devices.map(device=><CanvasCard key={device.id} device={device} at={device.at} page={page}
    selected={pickedDevices.has(device.id)} related={related.devices.has(device.id)}
    traced={traceFocus?.devices.has(device.id)} tracePorts={traceFocus?.ports.get(device.id)}
    onPortTraceMenu={onPortTraceMenu?stable.portTraceMenu:undefined}
    dim={traceFocus?!traceFocus.devices.has(device.id)&&!pickedDevices.has(device.id):!!(settings.focus&&selection&&!related.devices.has(device.id))} lift={false}
    emphasis={settings.endpoints} portScale={reduced?1:motionPresets[settings.preset].portScale}
    suspendMotion={reduced||hidden||!!targetFeedback}
    canResize={allowResize&&(selection?.kind==='device'&&selection.id===device.id||selection?.kind==='cable'&&related.devices.has(device.id))}
    onResizeStart={resizeHandlers.start} onResizeKey={resizeHandlers.key}
    enter={!reduced&&newIds.has(device.id)} onEnterDone={finishEntrance} source={source??portDrag??null} viewer={viewer} mapping={portMapping} highlights={highlights.get(device.id)??noHighlights} motionPorts={motionPorts.get(device.id)??noHighlights}
    bad={invalidPort?.deviceId===device.id?invalidPort.portId:undefined}
    located={locatedPort?.deviceId===device.id?locatedPort.portId:undefined}
    snap={(source||portDrag)&&snapAt?.deviceId===device.id?snapAt.portId:undefined}
    targetFeedback={targetFeedback} onPort={stable.port} onPortDragStart={startPort} onMoveStart={startCard} onSelect={stable.select} onNodeMenu={stable.menu} onLocate={onLocate?stable.locate:undefined} onLabel={onLabel?stable.label:undefined} onNotes={onNotes?stable.notes:undefined} onDirection={onDirection?stable.direction:undefined} onDeckConfig={onDeckConfig?stable.deckConfig:undefined}/>),
    [page,traceFocus,!!onPortTraceMenu,selection,pickedDevices,related,settings.focus,settings.endpoints,settings.preset,reduced,hidden,allowResize,resizeHandlers,newIds,finishEntrance,source,portDrag,viewer,portMapping,highlights,motionPorts,targetFeedback,invalidPort,locatedPort,snapAt,stable,startPort,startCard,!!onLocate,!!onLabel,!!onNotes,!!onDirection,!!onDeckConfig]);
  const singlePreviewCards=draftNode&&draftOriginal?cardElements.map((element,index)=>index===draftIndex?cloneElement(element,{
    device:resizing?draftNode:draftOriginal,at:draftNode.at,lift:!!moving,suspendMotion:true,
  }):element):cardElements;
  const previewCards=useMemo(()=>{
    if(!movedGroup||groupDrag?.duplicate)return singlePreviewCards;
    const elements=singlePreviewCards.slice();
    for(const [id,device] of movedGroup){
      const index=deviceIndices.get(id)!;
      elements[index]=cloneElement(elements[index]!,{at:device.at,lift:true,suspendMotion:true});
    }
    return elements;
  },[singlePreviewCards,movedGroup,groupDrag?.duplicate,deviceIndices]);
  const animated=selection?.kind==='cable'&&settings.flow&&settings.strength>0&&!reduced&&!hidden?wires.find(wire=>wire.cable.id===selection.id&&shownDomains.has(signals[wire.cable.signal]?.domain??'video')):undefined;
  const flowInView=animated?.points.slice(1).some((point,index)=>{
    const a=projectPoint(view,animated.points[index]!);
    const b=projectPoint(view,point);
    return Math.max(a.x,b.x)>=-12&&Math.min(a.x,b.x)<=size.width+12&&Math.max(a.y,b.y)>=-12&&Math.min(a.y,b.y)<=size.height+12;
  });
  const dual=animated&&settings.pulseStyle!=='spectrum'&&endpointPort(page,animated.cable.from)?.role==='bidirectional'&&endpointPort(page,animated.cable.to)?.role==='bidirectional';
  return <>
    <div className={'canvas-stage ' + (resizing ? 'resizing ' : dragging ? 'dragging ' : '') + ((space || mode === 'pan') ? 'panning ' : '') + (placing||mode==='marquee'&&!space ? 'placement' : '') + (dropOver?' library-drop-active':'')}
      ref={stage} role="region" tabIndex={0} aria-label="Diagram canvas" data-inline-ports={view.zoom>=.55} data-mode={mode} data-camera={cameraActive ? 'moving' : 'idle'} data-route-ms={routeScene.elapsed.toFixed(2)} data-route-computed={routeScene.computed} data-zoom={view.zoom} data-view-x={view.x} data-view-y={view.y}
      style={{ '--grid-size': grid + 'px', '--grid-x': (gridOffset ? screenOrigin.x % grid : 0) + 'px', '--grid-y': (gridOffset ? screenOrigin.y % grid : 0) + 'px' } as CSSProperties}
      onPointerDown={startPan} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={cancelDrag} onLostPointerCapture={event => { if (pointers.current.has(event.pointerId)||reconnectPointer.current?.id===event.pointerId||portPointer.current?.id===event.pointerId) cancelDrag(); }}
      onContextMenu={event=>{if(!viewer&&onNodeMenu&&!(event.target instanceof Element&&event.target.closest('input,textarea,[contenteditable]'))){event.preventDefault();onNodeMenu(event);}}}
      onDragOver={event=>{if(!viewer&&event.dataTransfer.types.includes(templateDrag)){event.preventDefault();event.dataTransfer.dropEffect='copy';setDropOver(true);}}}
      onDragLeave={event=>{if(!(event.relatedTarget instanceof Node)||!event.currentTarget.contains(event.relatedTarget))setDropOver(false);}}
      onDrop={event=>{setDropOver(false);const key=event.dataTransfer.getData(templateDrag);if(key&&!viewer){event.preventDefault();stopCamera();(onDropEquipment??onPlace)(key,unprojectPoint(viewRef.current,coords(event)));}}}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        if(!viewer&&(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)){onNodeMenu?.(event);return;}
        if (event.key === 'Enter' && placing) {
          event.preventDefault();
          onPlace(placing.id, unprojectPoint(viewRef.current, { x: size.width / 2, y: size.height / 2 }));
        }
        const offset: Record<string, Point> = { ArrowLeft: { x: 48, y: 0 }, ArrowRight: { x: -48, y: 0 }, ArrowUp: { x: 0, y: 48 }, ArrowDown: { x: 0, y: -48 } };
        const delta = offset[event.key];
        if (delta) { event.preventDefault(); update({ ...viewRef.current, x: viewRef.current.x + delta.x, y: viewRef.current.y + delta.y }, true); }
      }}>
      {page.devices.length === 0 && !placing && <div className="canvas-empty" onPointerDown={event => event.stopPropagation()}>
        <div className="empty-symbol"><Route size={31} strokeWidth={1.5}/></div>
        <h2>{viewer ? 'This diagram is empty' : 'Build your diagram'}</h2>{!viewer && <><p>{openTopology ? 'Set up PCs and hardware together, or drag equipment from the library.' : 'Add equipment, then connect an output to an input.'}</p>
        <div className="row centered">{openTopology && <button className="button primary" onClick={openTopology}>Topology Setup</button>}
          <button className={openTopology ? 'button secondary' : 'button primary'} onClick={openLibrary}><Plus size={16}/> Add equipment</button>
          <button className="button secondary" onClick={openExample}>Try sample</button></div></>}
      </div>}
      {equipmentGroups.map(entry=>{
        const {group,members,bounds}=entry;
        const preview=movedGroup&&!groupDrag?.duplicate||draftNode
          ?deviceBounds(members.map(device=>!groupDrag?.duplicate&&movedGroup?.get(device.id)||(draftNode?.id===device.id?draftNode:device))):undefined;
        const box=preview??bounds;
        const {x,y}=projectPoint(view,box);
        const width=box.width*view.zoom,height=box.height*view.zoom;
        if(x+width<0||y+height<0||x>=size.width||y>=size.height)return null;
        const color=group.color??'var(--accent-text)';
        return <div key={group.id} className="equipment-group-frame" data-equipment-group={group.id}
          style={{left:x-6,top:y-6,width:width+12,height:height+12,'--equipment-group-color':color} as CSSProperties}>
          {viewer?<span className="equipment-group-header">{group.name} · {members.length} devices</span>:
            <button type="button" className="equipment-group-header" aria-label={'Select group '+group.name}
              aria-pressed={activeEquipmentGroup===group.id}
              onPointerDown={event=>startNode(event,members[0]!,entry)}
              onClick={event=>{if(event.detail===0)onEquipmentGroupSelect?.(group);}}
              onContextMenu={event=>{event.stopPropagation();onEquipmentGroupMenu?.(event,group.id);}}
              onKeyDown={event=>{if(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)onEquipmentGroupMenu?.(event,group.id);}}>
              <span>{group.name}</span><small>{members.length} devices</small>
            </button>}
        </div>;
      })}
      <svg className="wire-layer" aria-label="Diagram cables">
        <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.zoom + ')'}>
          {previewWires}
          {captions.map(({id,title,text,width,at})=><g key={'label-'+id} className={'wire-caption'+((traceFocus?!traceFocus.cables.has(id):settings.focus&&selection&&!related.cables.has(id))?' scene-dim':'')}
            data-cable-label={id} aria-label={title} transform={`translate(${at.x} ${at.y})`}>
            <title>{title}</title><rect x={-width/2} y={-8} width={width} height={16} rx={3}/>
            <text y={3.6} textAnchor="middle">{text}</text>
          </g>)}
          {adapterMarkers.filter(({at})=>{
            const x=at.x*view.zoom+view.x,y=at.y*view.zoom+view.y;
            return x>-140&&x<size.width+140&&y>-32&&y<size.height+32;
          }).map(({id,title,text,width,at})=><g key={'adapter-'+id} data-adapter-indicator={id} aria-label={'Passive adaptation · '+title}
            className={'wire-caption wire-adapter'+((traceFocus?!traceFocus.cables.has(id):settings.focus&&selection&&!related.cables.has(id))?' scene-dim':'')} transform={`translate(${at.x} ${at.y})`}>
            <title>{title}</title><rect x={-width/2} y={-8} width={width} height={16} rx={5}/>
            <text y={3.6} textAnchor="middle">{text}</text>
          </g>)}
          {draft && <path d={path(draft)} className="draft-wire" vectorEffect="non-scaling-stroke"/>}
        </g>
      </svg>
      {animated&&<svg className="wire-layer wire-motion-layer" aria-hidden="true">
        <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.zoom + ')'}>
          <g className={'wire-selected domain-'+(signals[animated.cable.signal]?.domain??'video')+(isFiberMedium(animated.cable.signal)?' wire-media':'')} style={animated.cable.color?{'--signal':animated.cable.color} as CSSProperties:undefined}>
            <FlowPulse key={animated.cable.id} d={roundedRoute(animated.points)} speed={settings.speed} trail={settings.trail} strength={settings.strength} style={settings.pulseStyle} glow={settings.glow?settings.glowLevel:0} unresolved={animated.route?.state==='blocked'} paused={!flowInView||animated.route?.state==='provisional'}/>
            {dual&&<FlowPulse key={animated.cable.id+'-reverse'} d={roundedRoute([...animated.points].reverse())} speed={settings.speed} trail={settings.trail} strength={settings.strength} style={settings.pulseStyle} glow={settings.glow?settings.glowLevel:0} unresolved={animated.route?.state==='blocked'} paused={!flowInView||animated.route?.state==='provisional'}/>}
          </g>
        </g>
      </svg>}
      <div className="device-layer" style={{ transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.zoom + ')' }}>
        {previewCards}
        {groupDrag?.duplicate&&movedGroup&&[...movedGroup.values()].map(device=><div key={device.id} className="device-card duplication-ghost" aria-hidden="true"
          style={{left:device.at.x,top:device.at.y,...deviceSize(device)}}><NodeHeading device={device}/></div>)}
        {placementGhost&&cursor&&placing&&(()=>{
          const center=unprojectPoint(view,cursor);
          return <div className="conversion-placement-ghost" data-clear={placementGhost.valid(center)} aria-hidden="true"
            style={{left:center.x-placementGhost.width/2,top:center.y-placementGhost.height/2,width:placementGhost.width,height:placementGhost.height}}>{placing.name}</div>;
        })()}
        {copyGhost&&<div className="device-card duplication-ghost" aria-hidden="true" style={{left:copyGhost.at.x,top:copyGhost.at.y,...deviceSize(copyGhost.device)}}><NodeHeading device={copyGhost.device}/></div>}
        {!reduced && departures.map(device => <div className="device-card device-exit" key={'exit-'+device.id} aria-hidden="true" style={{left:device.at.x,top:device.at.y,...deviceSize(device)}} onAnimationEnd={() => setDepartures(items => items.filter(item => item.id!==device.id))}/>) }
      </div>
      {groupBounds&&<div className="node-group-bounds" aria-hidden="true" style={{
        left:(groupBounds.x+(groupDrag?.delta.x??0))*view.zoom+view.x,
        top:(groupBounds.y+(groupDrag?.delta.y??0))*view.zoom+view.y,
        width:groupBounds.width*view.zoom,height:groupBounds.height*view.zoom,
      }}/>}
      {marquee&&<div className="node-marquee" aria-hidden="true" style={{
        left:Math.min(marquee.start.x,marquee.end.x),top:Math.min(marquee.start.y,marquee.end.y),
        width:Math.abs(marquee.end.x-marquee.start.x),height:Math.abs(marquee.end.y-marquee.start.y),
      }}/>}
      {layoutControls&&!dragging&&!marquee&&!resizing&&<div className="node-layout-bar" role="group" aria-label="Arrange selected devices"
        onPointerDown={event=>event.stopPropagation()} onContextMenu={event=>event.stopPropagation()}>{layoutControls}</div>}
      {editableWire&&onReconnectStart&&(['from','to'] as const).map(end=>{
        const endpoint=editableWire.cable[end],port=endpointPort(page,endpoint);
        if(!port)return null;
        const anchor=projectPoint(view,end==='from'?editableWire.points[0]!:editableWire.points.at(-1)!);
        if(anchor.x<-38||anchor.y<-38||anchor.x>size.width+38||anchor.y>size.height+38)return null;
        const normal=normals[port.side];
        return <button key={end} className="cable-reconnect-handle" data-reconnect-end={end}
          aria-label={'Drag '+endLabel(end).toLowerCase()+' endpoint'} title={'Drag '+endLabel(end).toLowerCase()+' endpoint · Enter opens port selector'}
          style={{left:anchor.x+normal.x*23,top:anchor.y+normal.y*23}} onPointerDown={event=>startReconnectDrag(event,editableWire.cable,end)}
          onClick={event=>{if(event.detail===0)onReconnectPicker?.(editableWire.cable.id,end);}}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4h8M2 8h8"/></svg></button>;
      })}
      {reconnect&&<div className="canvas-banner reconnect-banner" role="status"><Link2 size={16}/><div><strong>Change {endLabel(reconnect.end).toLowerCase()}</strong>
        <span>{snapAt?targetFeedback?.get(endpointKey(snapAt))?.message??'Choose a physical port.':'Release on a port. + Available · ! Occupied · × Incompatible.'}</span></div>
        <button className="icon-button" aria-label="Cancel reconnection" onClick={cancelAction}><X size={17}/></button></div>}
      {portDrag&&<div className="canvas-banner reconnect-banner" role="status"><Link2 size={16}/><div><strong>Drag to connect</strong>
        <span>{snapAt?targetFeedback?.get(endpointKey(snapAt))?.message??'Choose a compatible physical port.':'Release on a port. + Available · ↗ Converter required · ! Occupied · × Incompatible.'}</span></div></div>}
      {(placing || source) && <div className="canvas-banner" onPointerDown={event => event.stopPropagation()} role="status">
        {source ? <Link2 size={17}/> : <Box size={17}/>}
        <div><strong>{source ? fromText : placing?.name}</strong><span>{source ? 'Choose an input port.' : 'Click the canvas to place it.'}</span></div>
        {source && <button className="button secondary" onClick={choosePort}>Choose port</button>}
        <button className="icon-button" aria-label="Cancel canvas action" onClick={cancelAction}><X size={17}/></button>
      </div>}
    </div>
    <div className="canvas-status">
      <span className="canvas-count"><i/>{page.devices.length} {page.devices.length === 1 ? 'device' : 'devices'} <b>·</b> {page.cables.length} {page.cables.length === 1 ? 'cable' : 'cables'}</span>
      {pickedDevices.size>1&&<span className="node-selection-count" role="status">{pickedDevices.size} devices selected</span>}
      {page.cables.length > 0 && <span className="route-key"><span/> Routed cables <b>·</b><span className="unresolved-key"/> Unresolved / preview</span>}
      {onCableLabels&&<label className="canvas-label-toggle" title="Show custom cable labels and names on the canvas"><input type="checkbox" aria-label="Cable Labels on Canvas" checked={cableLabels} onChange={event=>onCableLabels(event.target.checked)}/> Cable labels</label>}
      <div className="zoom-controls">
        <button className="icon-button" title="Fit diagram" aria-label="Fit diagram" onClick={fit}><Maximize size={16}/></button>
        <button className="icon-button" title="Zoom out" aria-label="Zoom out" onClick={() => stepZoom(1 / 1.2)}><Minus size={16}/></button>
        <button className="zoom-readout" title="Reset to 100%" aria-label="Reset zoom to 100%"
          onClick={() => travel(zoomAt(viewRef.current, 1, { x: size.width / 2, y: size.height / 2 }))}><Focus size={14}/>{Math.round(view.zoom * 100)}%</button>
        <button className="icon-button" title="Zoom in" aria-label="Zoom in" onClick={() => stepZoom(1.2)}><Plus size={16}/></button>
      </div>
    </div>
  </>;
});

export function SignalFilters({ shown, toggle }: { shown: ReadonlySet<Domain>; toggle: (domain: Domain) => void }) {
  return <div className="signal-filters" aria-label="Signal domains">
    {Object.entries(domains).map(([domain, label]) => <button key={domain} aria-pressed={shown.has(domain as Domain)}
      className={'signal-filter domain-' + domain} onClick={() => toggle(domain as Domain)}><i aria-hidden="true"/>{label}</button>)}
  </div>;
}
