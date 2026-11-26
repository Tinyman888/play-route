import { forwardRef, memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointer } from 'react';
import { Box, Focus, Link2, Maximize, Minus, Plus, Route, X } from 'lucide-react';
import { deviceDomain, type Template } from '../domain/catalog';
import { boundedView, deviceSize, fitView, getWires, portAnchor, previewPath, projectPoint, unprojectPoint, zoomAt } from '../domain/geometry';
import { defaultView, domains, endpointPort, type Device, type Domain, type Endpoint, type Page, type Point, type Port, type Size, type View, sameEndpoint, signals } from '../domain/model';
import { validateLink } from '../domain/commands';
import { templateDrag } from './Equipment';
import type { Selection } from './Inspector';
import { EquipmentIcon } from './primitives';
import { nearestMagnet, useMotion, useMotionContext } from '../motion';
import { portText } from '../domain/hardware';
import { deriveMapping, mappingFor, type Mapping } from '../domain/mapping';
import { NodeHeading } from './NodeHeading';

export type Mode = 'select' | 'connect' | 'pan';
export type CanvasApi = { center: () => Point; focusDevice: (device: Device) => void; fit: () => void; cancelDrag: () => void };
type Gesture = { kind: 'pan'; pointer: number; start: Point; base: View; moved: boolean } |
  { kind: 'node'; pointer: number; device: Device; start: Point; base: View; moved: boolean; at: Point } |
  { kind: 'pinch'; anchor: Point; distance: number; base: View };
type Props = {
  page: Page; invalidPort?: Endpoint | null; locatedPort?: Endpoint | null; initialView?: View; writeView: (view: View) => void;
  viewer: boolean; mode: Mode; space: boolean; selection: Selection; source: Endpoint | null; placing: Pick<Template,'id'|'name'> | null;
  mapping?: Map<string,Mapping[]>; onLocate?:(mapping:Mapping)=>void;
  shownDomains: ReadonlySet<Domain>; onSelection: (selection: Selection) => void; onPort: (endpoint: Endpoint) => void;
  onMove: (deviceId: string, at: Point) => void; onPlace: (templateId: string, at: Point) => void;
  openLibrary: () => void; openExample: () => void; choosePort: () => void; cancelAction: () => void;
};

const PortHandle=memo(function PortHandle({ device, port, source, page, viewer, trigger, highlighted, bad, magnetic, related, links, onLocate }: {
  device: Device; port: Port; source: Endpoint | null; page: Page; viewer: boolean; trigger: (endpoint: Endpoint) => void; highlighted: boolean; bad: boolean; magnetic: boolean; related: boolean;
  links:Mapping[]; onLocate?: (mapping:Mapping)=>void;
}) {
  const [tip, setTip] = useState(false);
  const endpoint = { deviceId: device.id, portId: port.id };
  const selection = source && sameEndpoint(source, endpoint);
  const checked = source && !selection ? validateLink(page, source, endpoint) : null;
  const compatible = checked && (checked.ok || checked.code === 'loopback');
  const position = portAnchor(device, port);
  const occupied = links.length>0;
  const domain = signals[port.capabilities[0] ?? '']?.domain ?? 'video';
  const label = device.code + ' ' + port.label;
  const reason = checked && !checked.ok && checked.code !== 'loopback' ? ' · ' + checked.message : '';
  return <div className={'device-port port-' + port.side + ' domain-' + domain + (compatible ? ' compatible' : '') + (selection ? ' source' : '') + (source && checked && !compatible && !bad ? ' incompatible' : '') + (highlighted ? ' endpoint-lit' : '') + (bad ? ' invalid' : '') + (magnetic ? ' magnetic' : '') + (related ? ' related' : '')}
    style={{ left: position.x - device.at.x, top: position.y - device.at.y }}>
    <span className="port-name" title={portText(port)}>{portText(port)}</span>
    {viewer||port.informational||port.logical ? <span className={'port-target inactive ' + (occupied ? 'connected' : '')}><span className="port-center"/></span> : <button className={'port-target ' + (occupied ? 'connected' : '')}
      aria-label={label} aria-pressed={!!selection} aria-describedby={tip ? 'port-tip-' + port.id : undefined} onMouseEnter={() => setTip(true)} onMouseLeave={() => setTip(false)} onFocus={() => setTip(true)} onBlur={() => setTip(false)}
      data-port-id={port.id} onPointerDown={event => event.stopPropagation()} onClick={() => trigger(endpoint)}>
      <span className="port-center" aria-hidden="true"/>
    </button>}
    {device.projection?.mapped&&(port.side==='left'||port.side==='right')&&<div className="node-mapping">{links[0]?<button title={links[0].direction+': '+links[0].label} onPointerDown={event=>event.stopPropagation()} onClick={()=>onLocate?.(links[0]!)}>{links[0].direction}: {links[0].label}{links.length>1?' +'+(links.length-1):''}</button>:<span>{port.informational?'Reference only':'Not connected'}</span>}</div>}
    {tip && <span className="port-tooltip" role="tooltip" id={'port-tip-' + port.id}><strong>{port.label}</strong><span>{port.role} · {port.connector}</span><span>{port.capabilities.map(key => signals[key]?.name ?? key).join(', ')} · {occupied ? 'In use' : 'Available'}</span>{reason && <span>{reason.slice(3)}</span>}</span>}
  </div>;
});

export const Canvas = forwardRef<CanvasApi, Props>(function Canvas({
  page, invalidPort, locatedPort, initialView, writeView, viewer, mode, space, selection, source, placing, shownDomains,
  onSelection, onPort, onMove, onPlace, openLibrary, openExample, choosePort, cancelAction, mapping, onLocate,
}, api) {
  const portMapping=useMemo(()=>mapping??deriveMapping(page),[mapping,page]);
  const settings = useMotion(state => state.settings);
  const { reduced, hidden } = useMotionContext(settings.intensity);
  const stage = useRef<HTMLDivElement>(null);
  const camera = useRef<number>(0);
  const [cameraActive, setCameraActive] = useState(false);
  const [snapAt, setSnapAt] = useState<Endpoint | null>(null);
  const liveIds = useRef(new Set(page.devices.map(device => device.id)));
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [departures, setDepartures] = useState<Device[]>([]);
  const priorCards = useRef(page.devices);
  useEffect(() => {
    const old = priorCards.current;
    const next = new Set(page.devices.map(device => device.id));
    priorCards.current = page.devices;
    if (!reduced) {
      const added = page.devices.filter(device => !liveIds.current.has(device.id));
      const removed = old.filter(device => !next.has(device.id));
      if (added.length) setNewIds(new Set(added.map(device => device.id)));
      if (removed.length) setDepartures(removed);
    }
    liveIds.current = next;
  }, [page.devices, reduced]);
  const viewRef = useRef(boundedView(initialView ?? defaultView));
  const [view, setView] = useState(viewRef.current);
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [moving, setMoving] = useState<{ id: string; at: Point } | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, Point>());
  const active = useRef<Gesture | null>(null);
  const wheelCommit = useRef<number>(undefined);
  const initialFit = useRef(!initialView && page.devices.length > 0);
  const devices = useMemo(() => moving ? page.devices.map(d => d.id === moving.id ? { ...d, at: moving.at } : d) : page.devices, [page.devices, moving]);
  const wires = useMemo(() => getWires(devices, page.cables), [devices, page.cables]);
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
  function travel(goal: View) {
    stopCamera(false);
    const from = viewRef.current;
    const target = boundedView(goal);
    if (reduced || !settings.smooth || (Math.abs(from.x-target.x)+Math.abs(from.y-target.y)+Math.abs(from.zoom-target.zoom) < .001)) {
      update(target, true); return;
    }
    const start = performance.now();
    setCameraActive(true);
    const advance = (time: number) => {
      const t = Math.min(1, (time - start) / 310);
      const step = 1 - (1-t) ** 3;
      update({x:from.x+(target.x-from.x)*step,y:from.y+(target.y-from.y)*step,zoom:from.zoom+(target.zoom-from.zoom)*step},t===1);
      if (t < 1) camera.current = requestAnimationFrame(advance);
      else { camera.current = 0; setCameraActive(false); }
    };
    camera.current = requestAnimationFrame(advance);
  }
  useEffect(() => () => cancelAnimationFrame(camera.current), []);
  useEffect(() => { if (reduced || hidden) stopCamera(); }, [reduced, hidden]);
  function fit() { travel(fitView(devices, wires, size)); }
  function cancelDrag() {
    const gesture = active.current;
    active.current = null;
    pointers.current.clear();
    if (gesture) update(gesture.base);
    setMoving(null);
    setDragging(false);
  }
  useImperativeHandle(api, () => ({
    center: () => unprojectPoint(viewRef.current, { x: size.width / 2, y: size.height / 2 }),
    focusDevice(device) {
      device=devices.find(candidate=>candidate.id===device.id)??device;
      const box = deviceSize(device);
      const zoom = Math.max(viewRef.current.zoom, .7);
      travel({ zoom, x: size.width / 2 - (device.at.x + box.width / 2) * zoom, y: size.height / 2 - (device.at.y + box.height / 2) * zoom });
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
  const compatibleTargets = useMemo(() => source && settings.snap ? devices.flatMap(device => device.ports.flatMap(port => {
    if(device.projection&&!device.projection.visible.includes(port.id)) return [];
    const end = { deviceId: device.id, portId: port.id };
    return validateLink(page, source, end).ok ? [{ at:portAnchor(device,port), end }] : [];
  })) : [], [source, settings.snap, devices, page]);
  function snap(point: Point) { return nearestMagnet(point, compatibleTargets.map(t => ({ ...t, at:projectPoint(viewRef.current,t.at) }))); }
  function startPan(event: ReactPointer<HTMLDivElement>) {
    if (event.button !== 0 && event.button !== 1) return;
    stopCamera();
    const at = coords(event);
    const target = source && mode === 'connect' && !space && event.button === 0 ? snap(at) : undefined;
    if (target) { onPort(target.end); return; }
    pointers.current.set(event.pointerId, at);
    const two = pair();
    if (two && event.pointerType === 'touch') {
      setMoving(null);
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
    active.current = { kind: 'pan', pointer: event.pointerId, start: at, base: viewRef.current, moved: false };
    capture(event);
    stage.current?.focus();
  }
  function startNode(event: ReactPointer<HTMLElement>, device: Device) {
    if (event.button !== 0 && event.button !== 1) return;
    event.stopPropagation();
    if (mode === 'pan' || space || event.button === 1 || pointers.current.size >= 1) {
      startPan(event as ReactPointer<HTMLDivElement>);
      return;
    }
    stopCamera();
    onSelection({ kind: 'device', id: device.id });
    if (mode !== 'select' || viewer) return;
    const at = coords(event);
    pointers.current.set(event.pointerId, at);
    active.current = { kind: 'node', pointer: event.pointerId, device, start: at, base: viewRef.current, moved: false, at: device.at };
    capture(event);
  }
  function move(event: ReactPointer) {
    const at = coords(event);
    if (source) {
      const candidate = snap(at);
      setCursor(candidate?.at ?? at);
      setSnapAt(prior => prior && candidate && sameEndpoint(prior,candidate.end) ? prior : candidate?.end ?? null);
    }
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
    setDragging(true);
    if (gesture.kind === 'pan') update({ ...gesture.base, x: gesture.base.x + dx, y: gesture.base.y + dy });
    else {
      gesture.at = { x: gesture.device.at.x + dx / gesture.base.zoom, y: gesture.device.at.y + dy / gesture.base.zoom };
      setMoving({ id: gesture.device.id, at: gesture.at });
    }
  }
  function finish(event: ReactPointer) {
    if (!pointers.current.delete(event.pointerId)) return;
    const gesture = active.current;
    if (!gesture) return;
    if (gesture.kind === 'pinch') {
      update(viewRef.current, true);
      const remainder = [...pointers.current.entries()][0];
      active.current = remainder ? { kind: 'pan', pointer: remainder[0], start: remainder[1], base: viewRef.current, moved: true } : null;
    } else if (gesture.pointer === event.pointerId) {
      active.current = null;
      if (gesture.kind === 'node' && gesture.moved) onMove(gesture.device.id, gesture.at);
      if (gesture.kind === 'pan' && gesture.moved) update(viewRef.current, true);
      if (gesture.kind === 'pan' && !gesture.moved && !source) onSelection(null);
    }
    setMoving(null);
    setDragging(false);
  }
  function stepZoom(factor: number) {
    update(zoomAt(viewRef.current, viewRef.current.zoom * factor, { x: size.width / 2, y: size.height / 2 }), true);
  }
  const draftDevice = source ? devices.find(device => device.id === source.deviceId) : undefined;
  const draftPort = source ? endpointPort(page, source) : undefined;
  const draft = draftDevice && draftPort && cursor ? previewPath(portAnchor(draftDevice, draftPort), unprojectPoint(view, cursor), draftPort.side, 'left') : null;
  const fromText = draftDevice && draftPort ? draftDevice.code + ' · ' + draftPort.label : '';
  const path = (points: Point[]) => points.map((p, index) => (index ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
  const screenOrigin = projectPoint(view, { x: 0, y: 0 });
  const grid = Math.max(11, 24 * view.zoom);
  const gridOffset = ((view.zoom * 24) < 11) ? 0 : grid;
  const nodeDown = useRef(startNode);
  nodeDown.current = startNode;
  const related = useMemo(() => {
    const cables = placementRelations();
    return { cables: new Set(cables.map(cable => cable.id)), devices: new Set([
      ...cables.flatMap(cable => [cable.from.deviceId,cable.to.deviceId]),
      ...(selection?.kind === 'device' ? [selection.id] : []),
    ]), endpoints: cables.flatMap(cable => [cable.from,cable.to]) };
    function placementRelations() {
      if (selection?.kind === 'cable') return page.cables.filter(cable => cable.id === selection.id);
      if (selection?.kind === 'device') return page.cables.filter(cable => cable.from.deviceId === selection.id || cable.to.deviceId === selection.id);
      return [];
    }
  }, [selection,page.cables]);
  const wireElements = useMemo(() => wires.filter(wire => shownDomains.has(signals[wire.cable.signal]?.domain ?? 'video')).map(({ cable, points }, index) => {
            const picked = selection?.kind === 'cable' && selection.id === cable.id;
            const emphasized = selectedRelation(cable.id);
            const flow = picked && settings.flow && !reduced && !hidden;
            const dual = picked && endpointPort(page,cable.from)?.role === 'bidirectional' && endpointPort(page,cable.to)?.role === 'bidirectional';
            const d = path(points);
            const label = (signals[cable.signal]?.name ?? 'Signal') + ' cable ' + (index + 1);
            return <g className={'wire domain-' + (signals[cable.signal]?.domain ?? 'video') + (picked ? ' wire-selected' : '') + (emphasized ? ' wire-related' : '') + (settings.focus && selection && !emphasized ? ' scene-dim' : '')} key={cable.id}>
              {picked && settings.glow && <path className="wire-glow" d={d} vectorEffect="non-scaling-stroke"/>}
              {flow && <g className="wire-flow" aria-hidden="true"><circle r={settings.intensity === 'enhanced' ? 4.6 : 3.4}><animateMotion dur="1.65s" repeatCount="indefinite" path={d}/></circle>
                {dual && <circle r="3.4"><animateMotion dur="1.65s" begin=".2s" repeatCount="indefinite" path={path([...points].reverse())}/></circle>}</g>}
              <path d={d} vectorEffect="non-scaling-stroke" className="wire-line" data-wire-id={cable.id} />
              <path d={d} vectorEffect="non-scaling-stroke" className="wire-hit" role="button" tabIndex={0} aria-label={label}
                onPointerDown={event => { if (!space && mode !== 'pan') event.stopPropagation(); }}
                onClick={event => {
                  if (space || mode === 'pan') return;
                  const ids = [...new Set(document.elementsFromPoint(event.clientX,event.clientY).map(node => node.getAttribute('data-hit-wire')).filter(Boolean))];
                  const current = selection?.kind === 'cable' ? ids.indexOf(selection.id) : -1;
                  const id = ids.length > 1 ? ids[(current+1)%ids.length] ?? cable.id : cable.id;
                  onSelection({ kind: 'cable', id });
                }} data-hit-wire={cable.id}
                onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); onSelection({ kind: 'cable', id: cable.id }); } }}>
                <title>{label + (dual ? ' · Bidirectional sockets' : ' · Source to destination') + ' · Preview route. Click again to cycle overlapping cables.'}</title>
              </path>
            </g>;
          }), [wires, shownDomains, selection, mode, space, onSelection, settings, reduced, hidden, related, page]);
  function selectedRelation(id: string) {return related.cables.has(id);}
  const cardElements = useMemo(() => devices.map(device => {
          const box = deviceSize(device);
          const picked = selection?.kind === 'device' && selection.id === device.id;
          const domain = deviceDomain(device);
          return <article className={'device-card domain-' + domain + (picked ? ' device-selected' : '') + (related.devices.has(device.id) ? ' device-related' : '') + (settings.focus && selection && !related.devices.has(device.id) ? ' scene-dim' : '') + (moving?.id === device.id ? ' device-lifted' : '') + (newIds.has(device.id) ? ' device-enter' : '')}
            key={device.id} data-device-id={device.id} data-world-x={device.at.x} data-world-y={device.at.y}
            style={{ left: device.at.x, top: device.at.y, width: box.width, height: box.height,
              ...(/^#[0-9a-f]{6}$/i.test(device.hardware?.profile.color??'')?{'--node-accent':device.hardware?.profile.color}:{}) } as CSSProperties}>
            <button className="device-head" aria-label={'Inspect ' + device.name + ' ' + device.code} aria-pressed={picked}
              onPointerDown={event => nodeDown.current(event, device)} onClick={event => { if (event.detail === 0) onSelection({ kind: 'device', id: device.id }); }}>
              <NodeHeading device={device}/>
            </button>
            {device.projection&&<span className="node-socket-count" title={[device.hardware?.manufacturer,device.hardware?.model,device.category].filter(Boolean).join(' · ')}>
              {device.ports.filter(port=>mappingFor(portMapping,device,port).length).length}/{device.ports.length} in use · {device.projection.mode}{device.ports.length>device.projection.visible.length?' · more in Inspector':''}</span>}
            {device.ports.filter(port=>!device.projection||device.projection.visible.includes(port.id)).map(port => <PortHandle key={port.id} device={device} port={port} source={source} page={page} viewer={viewer} trigger={onPort} related={related.devices.has(device.id)} links={mappingFor(portMapping,device,port)} onLocate={onLocate}
              highlighted={related.endpoints.some(end => end.deviceId === device.id && end.portId === port.id) || !!(locatedPort?.deviceId===device.id && locatedPort.portId===port.id)}
              magnetic={!!(source && snapAt?.deviceId===device.id && snapAt.portId===port.id)}
              bad={!!(invalidPort?.deviceId===device.id && invalidPort.portId===port.id)}/>)}
          </article>;
        }), [devices, selection, source, page, viewer, onPort, onSelection, settings.focus, related, moving, newIds, invalidPort, locatedPort, snapAt, portMapping, onLocate]);
  return <>
    <div className={'canvas-stage ' + (dragging ? 'dragging ' : '') + ((space || mode === 'pan') ? 'panning ' : '') + (placing ? 'placement' : '')}
      ref={stage} role="region" tabIndex={0} aria-label="Diagram canvas" data-mode={mode} data-camera={cameraActive ? 'moving' : 'idle'} data-zoom={view.zoom} data-view-x={view.x} data-view-y={view.y}
      style={{ '--grid-size': grid + 'px', '--grid-x': (gridOffset ? screenOrigin.x % grid : 0) + 'px', '--grid-y': (gridOffset ? screenOrigin.y % grid : 0) + 'px' } as CSSProperties}
      onPointerDown={startPan} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={cancelDrag} onLostPointerCapture={event => { if (pointers.current.has(event.pointerId)) cancelDrag(); }}
      onDragOver={event => { if (!viewer && event.dataTransfer.types.includes(templateDrag)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } }}
      onDrop={event => { const template = event.dataTransfer.getData(templateDrag); if (template && !viewer) { event.preventDefault(); onPlace(template, unprojectPoint(viewRef.current, coords(event))); } }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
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
        <h2>{viewer ? 'This diagram is empty' : 'Start your signal plan'}</h2>{!viewer && <><p>Add equipment from the library, then connect compatible ports.</p>
        <div className="row centered"><button className="button primary" onClick={openLibrary}><Plus size={16}/> Add equipment</button>
          <button className="button secondary" onClick={openExample}>Try sample</button></div></>}
      </div>}
      <svg className="wire-layer" aria-label="Diagram cables">
        <g transform={'translate(' + view.x + ' ' + view.y + ') scale(' + view.zoom + ')'}>
          {wireElements}
          {draft && <path d={path(draft)} className="draft-wire" vectorEffect="non-scaling-stroke"/>}
        </g>
      </svg>
      <div className="device-layer" style={{ transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.zoom + ')' }}>
        {cardElements}
        {!reduced && departures.map(device => <div className="device-card device-exit" key={'exit-'+device.id} aria-hidden="true" style={{left:device.at.x,top:device.at.y,...deviceSize(device)}} onAnimationEnd={() => setDepartures(items => items.filter(item => item.id!==device.id))}/>) }
      </div>
      {(placing || source) && <div className="canvas-banner" onPointerDown={event => event.stopPropagation()} role="status">
        {source ? <Link2 size={17}/> : <Box size={17}/>}
        <div><strong>{source ? fromText : placing?.name}</strong><span>{source ? 'Choose an input port.' : 'Click the canvas to place it.'}</span></div>
        {source && <button className="button secondary" onClick={choosePort}>Choose port</button>}
        <button className="icon-button" aria-label="Cancel canvas action" onClick={cancelAction}><X size={17}/></button>
      </div>}
    </div>
    <div className="canvas-status">
      <span className="canvas-count"><i/>{page.devices.length} {page.devices.length === 1 ? 'device' : 'devices'} <b>·</b> {page.cables.length} {page.cables.length === 1 ? 'cable' : 'cables'}</span>
      {page.cables.length > 0 && <span className="route-key"><span/> Preview routes</span>}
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
