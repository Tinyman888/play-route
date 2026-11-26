import { createRoot } from 'react-dom/client';
import { useState, type CSSProperties } from 'react';
import { ReactFlow, type Node, type NodeProps, type Edge, type EdgeProps, Position, Handle, BaseEdge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '../src/styles.css';
import { Canvas } from '../src/ui/Canvas';
import { deviceSize, getWires, portAnchor } from '../src/domain/geometry';
import { type Cable, type Device, type Domain, type Endpoint, type Page, type Point, type Side, type View } from '../src/domain/model';

const params = new URLSearchParams(location.search);
const count = Number(params.get('nodes') ?? 100);
const links = count === 250 ? 400 : 150;
const zoom = Number(params.get('zoom') ?? 1);
const graph: Page = { id: 'scenario', title: 'Renderer scenario', devices: [], cables: [] };
const sides = ['left','top','right','bottom'] as const;
for (let i = 0; i < count; i++) {
  graph.devices.push({ id: 'node-' + i, at: { x: (i % 10) * 246 + .137, y: Math.floor(i / 10) * 158 + .427 }, name: 'Device ' + i,
    code: 'UNIT-' + i, templateId: 'switcher', category: 'Switcher',
    ports: sides.map((side, s) => ({ id: 'p' + s, label: 'Port ' + s, role: side === 'right' ? 'output' : 'input',
      order: 0, connector: 'BNC', capacity: 1, side, capabilities: ['sdi3g'] })) });
}
for (let i = 0; i < links; i++) {
  const from = i % (count - 11), to = from + (i < count ? 1 : 10);
  graph.cables.push({ id: 'link-' + i, from: { deviceId: 'node-' + from, portId: 'p2' },
    to: { deviceId: 'node-' + to, portId: 'p0' }, signal: 'sdi3g' });
}
const viewport: View = { x: 250 - (graph.devices[0]!.at.x + 86) * zoom, y: 158 - (graph.devices[0]!.at.y + 30) * zoom, zoom };
const wirePaths = getWires(graph.devices, graph.cables);
const allowed = new Set<Domain>(['video']);
const markerPositions: Record<Side, Position> = { left: Position.Left, right: Position.Right, bottom: Position.Bottom, top: Position.Top };
let selectPort: (endpoint: Endpoint) => void = () => {};
let selectCable: (key: string) => void = () => {};
type DeviceNode = Node<{device: Device}, 'equipment'>;
type WireEdge = Edge<{points: Point[]}, 'cable'>;

function NodeCard({ data }: NodeProps<DeviceNode>) {
  const d = data.device;
  const box = deviceSize(d);
  return <div className="device-card domain-video" style={box} data-device-id={d.id}>
    <div className="device-head"><div className="device-head-copy"><span className="device-code">{d.code}</span><strong>{d.name}</strong></div></div>
    {d.ports.map(port => {
      const a = portAnchor(d, port);
      const style: CSSProperties = { left: a.x - d.at.x, top: a.y - d.at.y, bottom: 'auto', right: 'auto', transform: 'translate(-50%,-50%)' };
      return <Handle style={style} key={port.id} id={port.id} type={port.role === 'output' ? 'source' : 'target'}
        className="bench-handle" position={markerPositions[port.side]} isConnectable={false}>
        <button className="port-target nodrag nopan" aria-label={d.code + ' ' + port.label} data-port-id={port.id} onClick={() => selectPort({ deviceId: d.id, portId: port.id })}>
          <span className="port-center"/>
        </button>
      </Handle>;
    })}
  </div>;
}
function Wire({ id, data }: EdgeProps<WireEdge>) {
  if (!data) return null;
  const d = data.points.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
  return <g className="wire domain-video">
    <BaseEdge id={id} path={d} className="wire-line" vectorEffect="non-scaling-stroke" />
    <path data-wire-id={id} d={d} className="wire-hit nopan" vectorEffect="non-scaling-stroke" role="button" tabIndex={0} aria-label={'Benchmark cable ' + id}
      onClick={() => selectCable(id)} onKeyDown={e => { if (e.key === 'Enter') selectCable(id); }}/>
  </g>;
}
const nodes = graph.devices.map((device): DeviceNode => ({ id: device.id, data: { device }, position: device.at, type: 'equipment', ...deviceSize(device) }));
const edges = wirePaths.map(({ cable, points }): WireEdge => ({ id: cable.id, source: cable.from.deviceId, sourceHandle: cable.from.portId,
  target: cable.to.deviceId, targetHandle: cable.to.portId, type: 'cable', data: { points } }));
const nodeTypes = { equipment: NodeCard };
const edgeTypes = { cable: Wire };
const noop = () => {};
const compareXYFlow = params.get('renderer') === 'xyflow';

function Bench() {
  const [ports, setPorts] = useState<string[]>([]);
  const [picked, setPicked] = useState('');
  selectPort = endpoint => setPorts(list => [...list, endpoint.deviceId + ':' + endpoint.portId]);
  selectCable = setPicked;
  return <div style={{height:'100vh', display:'flex', flexDirection:'column', background:'var(--canvas)'}} data-ports={ports.length} data-picked={picked}>
    {compareXYFlow ? <div style={{flex:1, minHeight:0}}><ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} defaultViewport={viewport}
      minZoom={.1} maxZoom={4} nodesDraggable={false} nodesConnectable={false} panOnDrag proOptions={{hideAttribution:true}} /></div> :
      <Canvas page={graph} initialView={viewport} writeView={noop} mode="select" space={false} selection={picked ? {kind:'cable',id:picked} : null} viewer={false}
        source={null} placing={null} shownDomains={allowed} onSelection={item => { if (item?.kind === 'cable') selectCable(item.id); }}
        onPort={selectPort} onMove={noop} onPlace={noop} openLibrary={noop} openExample={noop} choosePort={noop} cancelAction={noop} />}
    <style>{'.bench-handle.react-flow__handle { width:0; height:0; min-width:0; min-height:0; border:0; background:transparent; pointer-events:auto !important; } .bench-handle button { pointer-events:auto; }'}</style>
  </div>;
}
createRoot(document.getElementById('experiment')!).render(<Bench/>);
