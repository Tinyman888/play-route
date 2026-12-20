import { arrangeSignalFlow } from './domain/arrange-flow';
import { PanelsTopLeft, PanelLeft, PanelRight, SlidersHorizontal, Search, Radio, Camera, Gamepad2, AudioLines } from 'lucide-react';
import { AudioPcSetup } from './ui/AudioPcSetup';
import { TopologySetup } from './ui/TopologySetup';
import { describeTrace, resolveTraceOrigin, type TraceMode, type TraceOrigin } from './domain/interactive-trace';
import { createSignalIndexCache } from './domain/signal-graph';
import { collectSignalDiagnostics, type DiagnosticTarget } from './domain/signal-diagnostics';
import { CableSchedule } from './ui/CableSchedule';
import { PackList } from './ui/PackList';
import { PatchList } from './ui/PatchList';
import { DiagnosticsPanel } from './ui/DiagnosticsPanel';
import { TraceInspector } from './ui/TraceInspector';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type MouseEvent as ReactMouse } from 'react';
import { AlignHorizontalJustifyStart, AlignHorizontalJustifyCenter, AlignHorizontalJustifyEnd, AlignVerticalJustifyStart, AlignVerticalJustifyCenter, AlignVerticalJustifyEnd, AlignHorizontalSpaceBetween, AlignVerticalSpaceBetween } from 'lucide-react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, Box, ChevronDown, Check, CircleHelp, Clock3, CloudOff, Crosshair, Folder, FolderOpen, Hand, Link2, Menu, Monitor, Moon, MousePointer2, Pencil, Plus, Printer, Redo2, Route, Scan, Sun, Undo2, Upload, Settings as SettingsIcon, Workflow, X } from 'lucide-react';
import productConfig from './product-config.json';
import { catalog, newDevice, type Template } from './domain/catalog';
import { patchLayout } from './domain/patch-layout';
import { ColorEditor } from './ui/ColorEditor';
import type { RouteStatus } from './domain/router';
import { deviceBounds, deviceSize } from './domain/geometry';
import { layoutActions, planNodeLayout, type LayoutAction } from './domain/node-layout';
import { laneSpacings } from './domain/lane-routing';
import { connectionTargets, orderConnection } from './domain/connection-targets';
import { assessConversion, assessFiber, canPlanFiber, convertibleConnectors, placementPreview, planChain, type Assist, type ChainOption } from './domain/conversion';
import { configureOptical } from './domain/converter-profiles';
import { ConversionDialog, OpticalModuleDialog } from './ui/ConversionDialogs';
import { copyGraph, nodeClipboard, type ClipboardNode } from './domain/equipment-copy';
import { decodeHardwareProfile, demoProject, downloadProject, fromFile } from './domain/portable';
import { endLabel, inspectReconnect, planDeviceChange, swappedCables, validateLink, withoutCables, type CableEnd, type Command } from './domain/commands';
import { boundedText, domains, endpointPort, id, sameEndpoint, signals, type Cable, type Device, type EquipmentGroup, type Domain, type Endpoint, type Page, type Point, type Project, type Theme, type Role } from './domain/model';
import { instantiate, reviseDevice, type HardwareProfile } from './domain/hardware';
import { deriveMapping, type Mapping } from './domain/mapping';
import { defaultDisplayMode, projectPorts } from './domain/port-view';
import type { DisplayMode } from './domain/hardware';
import { PortNoteEditor } from './ui/AnnotationDialogs';
import { configureDeckDevice, standaloneAudio, workstationProfile } from './domain/workstation';
import { HardwareDetail } from './ui/HardwareDetail';
import { deckGroups, type DeckMode } from './domain/decklink-mode';
import { QuickPortConfig, type DeckConfigIntent } from './ui/QuickPortConfig';
import { WorkstationBuilder } from './ui/WorkstationBuilder';
import { WorkstationPreset } from './ui/WorkstationPreset';
import { DeviceImpact, type PortDirectionReview } from './ui/DeviceImpact';
import { DeviceBuilder } from './ui/DeviceBuilder';
import { customCopy, readEquipment } from './domain/custom-equipment';
import { productionDemo } from './domain/production-demo';
import { esportsDemo } from './domain/esports-demo';
import { rehearsalDemo } from './domain/rehearsal-demo';
import { usePlayRoute } from './store';
import { Canvas, SignalFilters, type CanvasApi, type ContextEvent, type Mode } from './ui/Canvas';
import { Equipment, workstationDrag } from './ui/Equipment';
import { equipmentProfiles } from './domain/manufacturers';
import { configurableBroadcastProfile } from './domain/broadcast-equipment';
import { Inspector, cableSelectionIds, deviceSelectionIds, selectDevices, type InspectorEdit, type Selection } from './ui/Inspector';
import { Modal, Popover } from './ui/primitives';
import { useMotion } from './motion';
import { Settings } from './ui/Settings';
import { EditorMenu as ContextMenu } from './ui/EditorMenu';
import { ReconnectPicker } from './ui/ReconnectPicker';
import { VideohubRoutingDialog } from './ui/VideohubRoutingDialog';
import { AtemRoutingDialog } from './ui/AtemRoutingDialog';
import { atemPorts } from './domain/internal-routing';
import { connectionAdaptations } from './domain/passive-adapters';
import { fontScale, usePreferences } from './preferences';

const identity = productConfig.identity;
const policies = {
  settings: { title: 'Settings', paragraphs: [] },
  help: { title: 'Play Route help', paragraphs: [
    'Choose a library item and click the canvas to place it. Use the plus beside a template to add it at the center. Drag a card header to move it.',
    'Select an output port and then an input. The editor explains mismatched ports. Press Escape to cancel an action. On a small screen, tap Choose port for a list of destinations.',
    'Scroll or pinch to zoom. Drag the background or hold Space to pan. Use Fit to see the full diagram. V selects, C connects and H pans.',
    'Projects save in this browser at this local address. Use Project → Download project for a portable backup. Import opens a separate copy.',
  ] },
  privacy: { title: 'Privacy in this preview', paragraphs: [
    'The M1 preview runs locally. It stores your project and view in this browser using IndexedDB, and your theme preference in local storage.',
    'The preview has no account, cloud synchronization or optional telemetry. A backup is a file that you choose to download. Browser data clearing can remove locally stored projects.',
  ] },
  terms: { title: 'M1 preview terms', paragraphs: [
    'This preview is for the product review. Generic templates are planning examples. Confirm equipment models, ports and site constraints before using any diagram for installation.',
    'The cable display is a preview. It does not calculate physical clearance or certify a route. Keep a JSON backup of work you wish to retain.',
  ] },
};
type Policy = keyof typeof policies;
type Notify = (message: string, kind?: 'info' | 'error') => void;
const nav = (projectId?: string, viewer = false) => {
  window.location.hash = projectId ? '#/project/' + encodeURIComponent(projectId) + (viewer ? '/view' : '') : '#/';
};
function listenHash(callback: () => void) {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}
function getHash() { return window.location.hash; }

function Header({ project, status, showPolicy, rename }: { project?: Project; status?: string; showPolicy: (policy: Policy) => void; rename?: () => void }) {
  return <header className="topbar">
    <a href="#/" className="brand" aria-label="Play Route home"><img src="./mark.svg" alt="" width="34" height="34"/>
      <span><strong>{identity.productName}</strong><small>by {identity.parentBrand}</small></span>
    </a>
    {project && <div className="header-project"><span/>
      {rename ? <button className="header-title" onClick={rename} title="Rename project" aria-label="Edit project title"><Folder size={15}/><span>{project.title}</span><Pencil size={13}/></button>
        : <div className="header-title"><Folder size={15}/><span>{project.title}</span></div>}</div>}
    <div className="topbar-end">
      {status && <span data-save={status} className={'save-status ' + (status === 'Memory only' ? 'warn' : '')} role="status"><i/>{status}</span>}
      <button className="icon-button button tool" title="Settings" aria-label="Settings" onClick={() => showPolicy('settings')}><SettingsIcon size={17}/></button>
      <div className="top-help"><button className="icon-button button tool" aria-label="Help" title="Help" onClick={() => showPolicy('help')}><CircleHelp size={19}/></button></div>
      {!project && <div className="phone-nav"><Popover label="Menu" alignment="right" button={<><Menu size={18}/><span>Menu</span></>}>
        {close => (Object.entries(policies) as [Policy, (typeof policies)[Policy]][]).map(([key, policy]) =>
          <button key={key} className="menu-row" onClick={() => { close(); showPolicy(key); }}><span>{policy.title}</span></button>)}
      </Popover></div>}
    </div>
  </header>;
}

function Home({ projects, create, demo, hardwareDemo, esports, rehearsal, upload, showPolicy, missing }: {
  projects: Project[]; create: () => void; demo: () => void; hardwareDemo:()=>void; esports:()=>void; rehearsal:()=>void; upload: () => void; showPolicy: (policy: Policy) => void; missing: boolean;
}) {
  const [query, setQuery] = useState('');
  const sorted = projects.filter(project => project.title.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const samples = [
    { title: 'Studio A', label: 'Open sample', detail: 'Three cameras, switcher and recorder', Icon: Camera, open: demo },
    { title: 'Control Room', label: 'Open Control Room sample', detail: 'Hardware and port mapping', Icon: PanelsTopLeft, open: hardwareDemo },
    { title: 'Esports Lab', label: 'Open Esports Lab sample', detail: 'Workstations and patch tables', Icon: Gamepad2, open: esports },
    { title: 'Arena Signal Rehearsal', label: 'Open Arena Signal Rehearsal', detail: 'Multi-page broadcast routing', Icon: Radio, open: rehearsal },
  ];
  return <main className="home">
    <div className="home-inner">
      {missing && <div className="home-warning" role="alert">This local project was not found. Open a project below or import its backup.</div>}
      <div className="workspace-head">
        <div><h1>Project workspace</h1><p>Projects are saved locally in this browser.</p></div>
        <div className="row">
          <button className="button secondary" onClick={upload}><Upload size={16}/> Import project</button>
          <button className="button primary" onClick={create}><Plus size={18}/> New project</button>
        </div>
      </div>
      <section className="sample-shelf">
        <h2>Explore a sample</h2>
        <div className="sample-grid">{samples.map(({ title, label, detail, Icon, open }) =>
          <button key={title} aria-label={label} onClick={open}>
            <span className="sample-art" aria-hidden="true"><Icon size={26}/><i/><i/><i/></span>
            <strong>{title}<ArrowRight size={16}/></strong><small>{detail}</small>
          </button>)}</div>
      </section>
      <section className="recent"><div className="recent-title"><h2><Folder size={20}/> Local projects</h2>{projects.length > 0 && <label className="search"><Search size={15}/><input aria-label="Search projects" placeholder="Search projects" value={query} onChange={event => setQuery(event.target.value)}/></label>}<span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span></div>
        {sorted.length ? <div className="recent-list">{sorted.map(project => <button key={project.id} className="recent-item" onClick={() => nav(project.id)}>
          <FolderOpen size={18}/><strong>{project.title}</strong><span>{project.pages.length} {project.pages.length === 1 ? 'page' : 'pages'}</span>
          <span><Clock3 size={14}/>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(project.updatedAt))}</span><ArrowRight size={16}/>
        </button>)}</div> : <p className="recent-empty">{query ? 'No matching projects. Try another name.' : 'Your projects will appear here.'}</p>}
      </section>
      <footer className="home-footer"><span>Play Route by PlayMedia</span><div><button onClick={() => showPolicy('help')}>Help</button><button onClick={() => showPolicy('privacy')}>Privacy</button><button onClick={() => showPolicy('terms')}>Preview terms</button></div></footer>
    </div>
  </main>;
}

function RenameDialog({ title, onClose, onSubmit }: { title: string; onClose: () => void; onSubmit: (name: string) => void }) {
  const [text, setText] = useState(title);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    try { onSubmit(text); onClose(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not rename project.'); }
  }
  return <Modal title="Rename project" close={onClose}>
    <form className="modal-content" onSubmit={submit}>
      <label className="field">Project title<input autoFocus value={text} aria-invalid={!!error} onChange={event => { setText(event.target.value); setError(''); }} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer className="modal-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" type="submit">Save title</button></footer>
    </form>
  </Modal>;
}

type EditorMenu={port?:Endpoint;kind:'port'|'canvas'|'device'|'cable'|'page'|'group';id?:string;x:number;y:number;focus:Element};
type ReconnectIntent={id:string;original:Cable;end:CableEnd;pageId:string;kind:'picker'|'drag'};
const layoutIcons:Record<LayoutAction['id'],typeof AlignHorizontalJustifyStart>={
  left:AlignHorizontalJustifyStart, 'horizontal-center':AlignHorizontalJustifyCenter, right:AlignHorizontalJustifyEnd,
  top:AlignVerticalJustifyStart, 'vertical-middle':AlignVerticalJustifyCenter, bottom:AlignVerticalJustifyEnd,
  'distribute-horizontal':AlignHorizontalSpaceBetween, 'distribute-vertical':AlignVerticalSpaceBetween,
};
let copiedDevices:{nodes:ClipboardNode[];cables:Cable[]}|undefined;

type LinkChoice = { from: Endpoint; to: Endpoint; loop: boolean; choices: string[]; cycle: boolean; provisional: boolean };

function EquipmentGroupEditor({group,page,close,save}:{group:EquipmentGroup;page:Page;close:()=>void;save:(group:EquipmentGroup)=>void}){
  const [name,setName]=useState(group.name);
  const [members,setMembers]=useState(()=>new Set(group.deviceIds));
  const otherMembers=new Set(page.equipmentGroups?.filter(other=>other.id!==group.id).flatMap(other=>other.deviceIds));
  return <Modal title="Edit Equipment Group" close={close}>
    <form className="modal-content" onSubmit={event=>{event.preventDefault();save({...group,name,deviceIds:[...members]});}}>
      <label className="field">Group name<input autoFocus maxLength={80} value={name} onChange={event=>setName(event.target.value)} required/></label>
      <fieldset><legend>Group members</legend><div className="equipment-group-members">
        {page.devices.map(device=><label key={device.id}>
          <input type="checkbox" checked={members.has(device.id)} disabled={otherMembers.has(device.id)} onChange={event=>{
            const next=new Set(members);
            if(event.target.checked)next.add(device.id);else next.delete(device.id);
            setMembers(next);
          }}/>
          {device.name} · {device.code}{otherMembers.has(device.id)?' (in another group)':''}
        </label>)}
      </div></fieldset>
      <div className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button type="submit" className="button primary" disabled={members.size<2||!name.trim()} title={members.size<2?'Select at least two devices.':undefined}>Save Group</button></div>
    </form>
  </Modal>;
}

function Editor({ project, viewer, openDemo, create, upload, showPolicy, notify }: {
  project: Project; viewer: boolean; openDemo: () => void; create: () => void; upload: () => void; showPolicy: (policy: Policy) => void; notify: Notify;
}) {
  const workspace = usePlayRoute(state => state.workspace);
  const commit = usePlayRoute(state => state.command);
  const choosePage = usePlayRoute(state => state.choosePage);
  const storeView = usePlayRoute(state => state.view);
  const present=usePlayRoute(state=>state.present);
  const status = usePlayRoute(state => state.badges[project.id]);
  const detail = usePlayRoute(state => state.failures[project.id]);
  const history = usePlayRoute(state => state.history[project.id]);
  const personal=usePlayRoute(state=>state.equipment);
  const projects=usePlayRoute(state=>state.projects);
  const writeEquipment=usePlayRoute(state=>state.writeEquipment);
  const rewind = usePlayRoute(state => state.rewind);
  const page = project.pages.find(p => p.id === workspace.pages[project.id]) ?? project.pages[0]!;
  const [report, setReport] = useState<'patch' | 'schedule' | 'pack'>();
  const [topologySetup, setTopologySetup] = useState(false);
  const [pcAudioSetup, setPcAudioSetup] = useState(false);
  const mainAudioPage = project.pages.find(item => item.id === page.audioRouting?.sourcePageId);
  const [selection, select] = useState<Selection>(null);
  const [trace,setTrace]=useState<{pageId:string;origin:TraceOrigin;mode:TraceMode}>();
  const [signalIndex]=useState(createSignalIndexCache);
  const [diagnosticsOpen,setDiagnosticsOpen]=useState(false);
  const anchor=trace?.pageId===page.id ? resolveTraceOrigin(page,trace.origin) : undefined;
  const index=anchor||diagnosticsOpen ? signalIndex(page) : undefined;
  const diagnosticIndex=diagnosticsOpen?index:undefined;
  const findings=useMemo(()=>diagnosticIndex?collectSignalDiagnostics(page,diagnosticIndex):[],[diagnosticIndex]);
  const traceDescription=useMemo(()=>index&&anchor&&trace ? describeTrace(index,anchor,trace.mode) : undefined,
    [index,anchor,trace?.mode]);
  useEffect(()=>{if(trace&&!anchor)setTrace(undefined);},[trace,anchor]);
  const [selectedGroupId,setSelectedGroupId]=useState<string>();
  const [groupEditing,setGroupEditing]=useState<{id:string;kind:'details'|'color'}>();
  const matchingGroup=useMemo(()=>{
    if(selection?.kind!=='devices')return undefined;
    const ids=new Set(selection.ids);
    return page.equipmentGroups?.find(group=>group.deviceIds.length===ids.size&&group.deviceIds.every(id=>ids.has(id)));
  },[selection,page.equipmentGroups]);
  const activeGroup=matchingGroup?.id===selectedGroupId?matchingGroup:undefined;
  const canCreateGroup=useMemo(()=>{
    if(selection?.kind!=='devices')return false;
    const existing=new Set(page.equipmentGroups?.flatMap(group=>group.deviceIds));
    return selection.ids.every(id=>!existing.has(id));
  },[selection,page.equipmentGroups]);
  const editedGroup=groupEditing?page.equipmentGroups?.find(group=>group.id===groupEditing.id):undefined;
  const [route,setRoute]=useState<{id:string;status:RouteStatus}|null>(null);
  const [mode, setMode] = useState<Mode>('select');
  const [source, setSource] = useState<Endpoint | null>(null);
  const [portDrag,setPortDrag]=useState<Endpoint|null>(null);
  const [invalidPort, setInvalidPort] = useState<Endpoint | null>(null);
  const [placing, setPlacing] = useState<Template | HardwareProfile | null>(null);
  const [profile, setProfile] = useState<HardwareProfile|null>(null);
  const [buildWorkstation,setBuildWorkstation]=useState<Device|'new'|null>(null);
  const [pendingDrop,setPendingDrop]=useState<Point|null>(null);
  const [pageEdit,setPageEdit]=useState<{id:string;text:string}|null>(null);
  const [menu,setMenu]=useState<EditorMenu|null>(null);
  const [inspectorEdit,setInspectorEdit]=useState<InspectorEdit|null>(null);
  const [reconnect,setReconnect]=useState<ReconnectIntent|null>(null);
  const [assist,setAssist]=useState<{pageId:string;value:Assist}|null>(null);
  const [chainPlacement,setChainPlacement]=useState<{value:Assist;option:ChainOption;length?:number;positions:Point[]}|null>(null);
  const [opticalDevice,setOpticalDevice]=useState<Device|null>(null);
  const [routingDeviceId,setRoutingDeviceId]=useState<string>();
  const routingDevice=routingDeviceId ? page.devices.find(device=>device.id===routingDeviceId) : undefined;
  const [swap,setSwap]=useState<{ids:[string,string];end:CableEnd;pageId:string}|null>(null);
  const [preset,setPreset]=useState<{profile:HardwareProfile;intent:'save'|'import'|'manage'|'replace';expected?:number}|null>(null);
  const [editPreset,setEditPreset]=useState<HardwareProfile|null>(null);
  const [presetError,setPresetError]=useState('');
  const [editHardware,setEditHardware]=useState<Device|null>(null);
  const [builder,setBuilder]=useState<{initial?:HardwareProfile; editing?:boolean; importing?:boolean}|null>(null);
  const importEquipment=useRef<HTMLInputElement>(null);
  const [impact,setImpact]=useState<{before:Device; device:Device;portReview?:PortDirectionReview}|null>(null);
  const [deckConfig,setDeckConfig]=useState<DeckConfigIntent|null>(null);
  const [located,setLocated]=useState<Endpoint|null>(null);
  const [note,setNote]=useState<Endpoint|null>(null);
  const localPresentation=workspace.presentation?.[project.id];
  const layouts=useMemo(()=>({...project.presentation?.modes,...localPresentation?.modes}),[project.presentation?.modes,localPresentation?.modes]);
  const showCableLabels=localPresentation?.cableLabels??project.presentation?.cableLabels??true;
  const preferences=usePreferences(state=>state.values);
  const updatePreferences = usePreferences(state => state.update);
  const [hideLibrary, setHideLibrary] = useState(false);
  const [hideInspector, setHideInspector] = useState(false);
  const scale=fontScale[preferences.fontSize];
  const adaptations=useMemo(()=>preferences.showAdapters?connectionAdaptations(page.devices,page.cables):undefined,
    [preferences.showAdapters,page.devices,page.cables]);
  const mapping=useMemo(()=>deriveMapping(page),[page.devices,page.cables]);
  const activeCable=reconnect?.pageId===page.id?page.cables.find(item=>item.id===reconnect.id):undefined;
  const dragReconnect=useMemo(()=>activeCable&&reconnect?.kind==='drag'?{cable:activeCable,end:reconnect.end}:undefined,
    [activeCable,reconnect?.kind,reconnect?.end]);
  const targetState=useMemo(()=>connectionTargets(page,source,dragReconnect,portDrag),[page,source,dragReconnect,portDrag]);
  const revealed=source||dragReconnect||portDrag?targetState.reveal:undefined;
  const visualDevices=useMemo(()=>page.devices.map(device=>{
    const preferred=layouts[device.id];
    const display=['compact','connected','full'].includes(preferred??'')?preferred!:defaultDisplayMode(device);
    return {...device,projection:projectPorts(device,display,mapping,located??source??portDrag,scale,revealed?.get(device.id))};
  }),[page.devices,layouts,mapping,located,source,portDrag,scale,revealed]);
  const visuals=useMemo(()=>({...page,devices:visualDevices}),[page,visualDevices]);
  const layoutPlans=useMemo(()=>{
    if(viewer||selection?.kind!=='devices'||source||portDrag||reconnect||placing||chainPlacement)return undefined;
    const boxes=visuals.devices.map(device=>({id:device.id,...device.at,...deviceSize(device)}));
    const ids=new Set(selection.ids);
    return new Map(layoutActions.map(action=>[action.id,planNodeLayout(boxes,ids,action)]));
  },[viewer,selection,source,portDrag,reconnect,placing,chainPlacement,visuals.devices]);
  function applyLayout(action:LayoutAction) {
    const plan=layoutPlans?.get(action.id);
    if(!plan?.positions)return;
    canvasApi.current?.cancelDrag();
    try{command({type:'layout-devices',pageId:page.id,positions:plan.positions});}
    catch(error){tellError(error);}
  }
  const chainGhost=useMemo(()=>chainPlacement?placementPreview(chainPlacement.option,chainPlacement.positions,visuals.devices,scale):undefined,
    [chainPlacement,visuals.devices,scale]);
  const [drawer, setDrawer] = useState<'library' | 'inspector' | null>(null);
  const [space, setSpace] = useState(false);
  const [vis, setVis] = useState<ReadonlySet<Domain>>(() => new Set(Object.keys(domains) as Domain[]));
  const [rename, setRename] = useState(false);
  const [picker, setPicker] = useState(false);
  const [choice, setChoice] = useState<LinkChoice | null>(null);
  const [removal, setRemoval] = useState<NonNullable<Selection> | null>(null);
  const canvasApi = useRef<CanvasApi>(null);
  const small = () => window.matchMedia('(max-width: 1050px)').matches;
  const badge = viewer ? 'Read-only preview' : status === 'saving' ? 'Saving…' : status === 'memory' ? 'Memory only' : 'Saved locally';

  useEffect(() => {
    if (!drawer || !window.matchMedia('(max-width: 1050px)').matches) return;
    const previous = document.activeElement;
    const panel = document.querySelector('.side-panel.is-open');
    panel?.querySelector<HTMLButtonElement>('.drawer-close')?.focus();
    return () => {
      if (panel?.contains(document.activeElement) && previous instanceof HTMLElement) previous.focus();
    };
  }, [drawer]);

  function command(action: Command) {
    if (viewer) return project;
    return commit(project.id, action);
  }
  function saveRouting(action: Command) {
    try {
      command(action);
      setRoutingDeviceId(undefined);
    } catch(error){tellError(error);}
  }
  function startTrace(origin:TraceOrigin) {
    setHideInspector(false);
    setTrace({pageId:page.id,origin,mode:'both'});
    if (small()) setDrawer('inspector');
  }
  function locateDiagnostic(target:DiagnosticTarget) {
    if(target.kind==='cable') {
      selectItem({kind:'cable',id:target.id});
      canvasApi.current?.fitConnection(target.id);
      return;
    }
    const device=page.devices.find(device=>device.id===(target.kind==='device'?target.id:target.endpoint.deviceId));
    if(!device) return;
    selectItem({kind:'device',id:device.id});
    if(target.kind==='port') setLocated(target.endpoint);
    canvasApi.current?.focusDevice(device,target.kind==='port'?target.endpoint.portId:undefined);
  }
  function clearTrace() {
    setTrace(undefined);
    document.querySelector<HTMLElement>('.canvas-stage')?.focus({preventScroll:true});
  }
  function switchPage(target: Page) {
    if(target.id===page.id){setMenu(null);return;}
    setPcAudioSetup(false);setTopologySetup(false);
    setPageEdit(null);setMenu(null);setPendingDrop(null);setReconnect(null);setSwap(null);setRemoval(null);setInspectorEdit(null);setAssist(null);setChainPlacement(null);setOpticalDevice(null);setRoutingDeviceId(undefined);
    canvasApi.current?.cancelDrag();
    setSource(null);
    setPlacing(null);
    select(null);
    setPicker(false);
    setChoice(null);
    setLocated(null);
    setNote(null);setDeckConfig(null);
    setDrawer(null);
    choosePage(project.id, target.id);
  }
  function openAudioRouting() {
    try {
      const next = project.pages.find(target => target.audioRouting?.sourcePageId === page.id) ??
        command({ type: 'create-audio-page', pageId: page.id }).pages.find(target => target.audioRouting?.sourcePageId === page.id);
      if (next) {
        switchPage(next);
        setPcAudioSetup(true);
      }
    } catch (error) { tellError(error); }
  }
  function tellError(error: unknown) { notify(error instanceof Error ? error.message : 'The action could not be completed.', 'error'); }
  function saveFile() { try { downloadProject({...project,presentation:{modes:layouts,cableLabels:showCableLabels}}); } catch (error) { tellError(error); } }
  useEffect(()=>{
    const available=new Set(page.devices.map(device=>device.id));
    select(current=>{
      const ids=deviceSelectionIds(current);
      const remaining=ids.filter(id=>available.has(id));
      return remaining.length===ids.length?current:selectDevices(remaining);
    });
  },[page.devices]);
  function selectItem(value: Selection) {
    setSelectedGroupId(undefined);
    setLocated(null);
    select(current=>value?.kind==='device'&&current?.kind==='device'&&current.id===value.id?current:value);
    if (value && value.kind!=='devices' && small() && !source) setDrawer('inspector');
  }
  function cancelAction() {
    canvasApi.current?.cancelDrag();
    setPlacing(null); setSource(null); setPortDrag(null); setPicker(false); setChoice(null); setSpace(false);setReconnect(null);setChainPlacement(null);
  }
  function chooseMode(next: Mode) {
    if (viewer && next === 'connect') return;
    cancelAction();
    setMode(next);
  }
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('dialog[open]')) return;
      const target = event.target as HTMLElement | null;
      if (event.key === 'Escape') {
        if(menu){dismissMenu();return;}
        if (source || portDrag || placing || reconnect || chainPlacement) cancelAction();
        else if (diagnosticsOpen) { event.preventDefault(); setDiagnosticsOpen(false); }
        else if (anchor) { event.preventDefault(); clearTrace(); }
        else if(!target?.closest('input,textarea,select,[contenteditable]')) {
          const interrupted=canvasApi.current?.cancelDrag();
          setDrawer(null);
          if(!interrupted&&(selection?.kind==='cable'||selection?.kind==='devices')){select(null);setLocated(null);}
        }
        return;
      }
      if (target?.closest('input,textarea,select,[contenteditable]')) return;
      if (event.code === 'Space' && !target?.closest('button,a,[role=button]')) {
        event.preventDefault();
        setSpace(true);
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !viewer) {
        event.preventDefault(); cancelAction();rewind(project.id, !event.shiftKey);
      } else if ((event.ctrlKey||event.metaKey)&&!viewer&&!event.altKey) {
        const key=event.key.toLowerCase();
        const ids=deviceSelectionIds(selection);
        if(key==='c'&&ids.length&&!window.getSelection()?.toString()){event.preventDefault();copyDevices(ids);}
        if(key==='v'&&copiedDevices){event.preventDefault();pasteDevice(event.shiftKey);}
        if(key==='d'&&ids.length&&!event.shiftKey){event.preventDefault();activeGroup?duplicateEquipmentGroup(activeGroup):duplicateDevices(ids);}
      } else if (!event.ctrlKey && !event.metaKey && !event.altKey) {
        if(event.key==='F2'&&target?.closest('.page-scroll')&&!viewer&&!event.defaultPrevented){
          event.preventDefault();startPageEdit(page);return;
        }
        if(event.key==='F2'&&selection?.kind==='device'&&!viewer){
          event.preventDefault();setInspectorEdit({kind:'rename',id:selection.id});return;
        }
        const key = event.key.toLowerCase();
        if (key === 'v') chooseMode('select');
        if (key === 'c') chooseMode('connect');
        if (key === 'b'&&!viewer) chooseMode('marquee');
        if (key === 'h') chooseMode('pan');
        if (key === 'f') canvasApi.current?.fit();
        if (event.key === 'Delete' && selection && !viewer) {
          event.preventDefault();
          if(activeGroup)removeEquipmentGroup(activeGroup);
          else setRemoval(selection);
        }
      }
    };
    const up = (event: KeyboardEvent) => { if (event.code === 'Space') setSpace(false); };
    const blur = () => {setSpace(false);canvasApi.current?.cancelDrag();if(reconnect?.kind==='drag')setReconnect(null);};
    window.addEventListener('keydown', keys);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', keys); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  });

  function place(templateId: string, center: Point) {
    if(templateId==='conversion-placement'&&chainPlacement){
      if(!chainGhost?.valid(center)){notify('Choose a position with room around the equipment.','error');return;}
      const points=[...chainPlacement.positions,center];
      if(points.length<chainPlacement.option.hops.length){setChainPlacement({...chainPlacement,positions:points});return;}
      try{
        const done=installChain(chainPlacement.value,chainPlacement.option,chainPlacement.length,points);
        if(!done){setChainPlacement({...chainPlacement,positions:[]});notify('Choose clear positions with room around both devices.','error');}
      }catch(error){setChainPlacement(null);tellError(error);}
      return;
    }
    const template = placing?.id===templateId?placing:catalog.find(item => item.id === templateId);
    if(template)placeTemplate(template,center);
  }
  function dropEquipment(key:string,center:Point) {
    if(viewer||chainPlacement)return;
    cancelAction();setMode('select');
    if(key===workstationDrag){setPendingDrop(center);setBuildWorkstation('new');return;}
    const equipment=[...equipmentProfiles,...personal].find(item=>item.id===key);
    if(equipment&&equipment.kind!=='workstation'&&(configurableBroadcastProfile(equipment)||equipment.sockets.some(port=>port.modes?.length))){
      setPendingDrop(center);setProfile(equipment);return;
    }
    const template=equipment??catalog.find(item=>item.id===key);
    if(template)placeTemplate(template,center,true);
  }
  function finishDrop(template:HardwareProfile) {
    if(pendingDrop){setPendingDrop(null);placeTemplate(template,pendingDrop,true);}
    else pick(template);
  }
  function placeTemplate(template:Template|HardwareProfile,center:Point,dropped=false) {
    if(viewer)return;
    const codes=project.pages.flatMap(item=>item.devices.map(d=>d.code));
    const device = 'sockets' in template?instantiate(template,center,codes):newDevice(template, center, codes);
    if(dropped||device.hardware?.kind==='workstation') device.defaultMode=preferences.placement;
    const projected={...device,projection:projectPorts(device,defaultDisplayMode(device),mapping,null,scale)};
    const box = deviceSize(projected);
    const height=canvasApi.current?.visibleHeight()??Infinity;
    const header=dropped&&box.height>height*.7?patchLayout(projected):undefined;
    const verticalAnchor=header?header.headTop+header.headHeight/2:box.height/2;
    device.at = { x: center.x - box.width / 2, y: center.y - verticalAnchor };
    const audio='sockets' in template&&template.workstation?standaloneAudio(template.workstation):undefined;
    const companion=audio?instantiate(audio,{x:device.at.x+box.width+105,y:device.at.y},[...codes,device.code]):undefined;
    try { command({ type: 'add-device', pageId: page.id, device, companion }); } catch (error) { tellError(error); return; }
    setPlacing(null);
    if(preferences.autoSelect){
      const next={ kind: 'device', id: device.id } as const;
      if(dropped) selectItem(next);
      else select(next);
    }
  }
  function devicesFor(ids:readonly string[]) {
    const selected=new Set(ids);
    return page.devices.filter(device=>selected.has(device.id));
  }
  function internalCables(ids:readonly string[]) {
    const selected=new Set(ids);
    return page.cables.filter(cable=>selected.has(cable.from.deviceId)&&selected.has(cable.to.deviceId));
  }
  function clipboardNode(device:Device) {
    return nodeClipboard(device,layouts[device.id]??defaultDisplayMode(device),personal);
  }
  function copyDevices(ids:string[]) {
    try {
      const nodes=devicesFor(ids).map(clipboardNode);
      if(!nodes.length)return;
      copiedDevices={nodes,cables:ids.length>1?structuredClone(internalCables(ids)):[]};
      const first=nodes[0]!;
      notify(nodes.length===1?first.attributes.name+' copied. '+first.policy:nodes.length+' devices copied.');
    } catch(error){tellError(error);}
  }
  function pasteDevice(withAttributes=false) {
    if(!copiedDevices)return;
    const nodes=copiedDevices.nodes.map(node=>({source:withAttributes?node.attributes:node.base,identity:node.attributes}));
    const box=deviceBounds(nodes.map(({source})=>({...source,projection:projectPorts(source,defaultDisplayMode(source),new Map(),null,scale)})));
    if(!box)return;
    const center=canvasApi.current?.center()??box;
    addCopies(nodes,withAttributes?copiedDevices.cables:[],{x:center.x-box.x-box.width/2,y:center.y-box.y-box.height/2});
  }
  function duplicateDevice(deviceId:string,at:Point) {
    const original=page.devices.find(device=>device.id===deviceId);
    if(original)duplicateDevices([deviceId],{x:at.x-original.at.x,y:at.y-original.at.y});
  }
  function duplicateDevices(ids:string[],delta={x:32,y:32},withAttributes=true) {
    try{
      const nodes=devicesFor(ids).map(identity=>({identity,source:withAttributes?{
        ...identity,defaultMode:layouts[identity.id]??defaultDisplayMode(identity),
      }:clipboardNode(identity).base}));
      addCopies(nodes,withAttributes&&ids.length>1?internalCables(ids):[],delta);
    }catch(error){tellError(error);}
  }
  function addCopies(nodes:{source:Device;identity:Device}[],cables:Cable[],delta:Point,sourceGroup?:EquipmentGroup) {
    if(viewer||!nodes.length)return;
    try{
      const graph=copyGraph(nodes,cables,delta,project.pages.flatMap(candidate=>candidate.devices));
      const deviceIds=graph.devices.map(device=>device.id);
      const group=sourceGroup?{...sourceGroup,id:id(),name:[...sourceGroup.name].slice(0,75).join('')+' Copy',deviceIds}:undefined;
      command({type:'install-chain',pageId:page.id,...graph,group});
      if(group)selectEquipmentGroup(group);
      else selectItem(selectDevices(deviceIds));
    }catch(error){tellError(error);}
  }
  function selectEquipmentGroup(group:EquipmentGroup) {
    selectItem(selectDevices(group.deviceIds));
    setSelectedGroupId(group.id);
  }
  function saveEquipmentGroup(group:EquipmentGroup){
    if(viewer)return;
    try{command({type:'save-group',pageId:page.id,group});selectEquipmentGroup(group);setGroupEditing(undefined);}
    catch(error){tellError(error);}
  }
  function createEquipmentGroup(){
    if(!canCreateGroup||selection?.kind!=='devices')return;
    const names=new Set(page.equipmentGroups?.map(group=>group.name));
    let number=1;
    while(names.has('Group '+number))number++;
    saveEquipmentGroup({id:id(),name:'Group '+number,deviceIds:selection.ids});
  }
  function removeEquipmentGroup(group:EquipmentGroup){
    try{command({type:'remove-group',pageId:page.id,groupId:group.id});setSelectedGroupId(undefined);}
    catch(error){tellError(error);}
  }
  function duplicateEquipmentGroup(group:EquipmentGroup,delta={x:32,y:32}){
    const nodes=devicesFor(group.deviceIds).map(identity=>({identity,source:{
      ...identity,defaultMode:layouts[identity.id]??defaultDisplayMode(identity),
    }}));
    addCopies(nodes,internalCables(group.deviceIds),delta,group);
  }
  function startPageEdit(target:Page) {
    setMenu(null);
    setPageEdit({id:target.id,text:target.title});
  }
  function openMenu(event:ContextEvent,kind:EditorMenu['kind'],itemId?:string,port?:Endpoint) {
    if(viewer)return;
    event.preventDefault();
    const bounds=event.currentTarget.getBoundingClientRect();
    const x='clientX' in event?event.clientX||bounds.left:bounds.left;
    const y='clientY' in event?event.clientY||bounds.bottom:bounds.bottom;
    if(kind==='device'&&itemId&&!deviceSelectionIds(selection).includes(itemId)){setLocated(null);select({kind:'device',id:itemId});}
    if(kind==='cable'&&itemId&&!cableSelectionIds(selection).includes(itemId)){setLocated(null);select({kind:'cable',id:itemId});setSelectedGroupId(undefined);}
    if(kind==='device')setSelectedGroupId(undefined);
    if(kind==='group'){
      const group=page.equipmentGroups?.find(group=>group.id===itemId);
      if(!group)return;
      selectEquipmentGroup(group);
    }
    setMenu({kind,id:itemId,x,y,focus:event.currentTarget,port});
  }
  function dismissMenu(restore=true){
    if(restore&&(menu?.focus instanceof HTMLElement||menu?.focus instanceof SVGElement))menu.focus.focus({preventScroll:true});
    setMenu(null);
  }
  function startReconnect(id:string,end:CableEnd,kind:ReconnectIntent['kind']='picker'){
    const original=page.cables.find(item=>item.id===id);
    if(viewer||!original)return;
    if(kind==='picker')cancelAction();
    setLocated(null);setSource(null);setPlacing(null);setReconnect({id,original,end,pageId:page.id,kind});
    select(current=>current?.kind==='cable'&&current.id===id&&!current.ids?current:{kind:'cable',id});
  }
  function proposeSwap(ids:[string,string],end:CableEnd){
    if(viewer)return false;
    try {
      const [first,second]=swappedCables(page,ids,end);
      if(sameEndpoint(first[end],second[end]))throw new Error('Both cables already use the same port.');
      setReconnect(null);setSwap({ids,end,pageId:page.id});
      return true;
    } catch(error){tellError(error);return false;}
  }
  function reconnectTo(target:Endpoint|null){
    const intent=reconnect;
    if(!intent||intent.pageId!==page.id||viewer)return;
    if(!target){setReconnect(null);return;}
    const cable=page.cables.find(item=>item.id===intent.id);
    if(cable!==intent.original){setReconnect(null);if(cable)notify('The cable changed while the port picker was open. Try again.','error');return;}
    const verdict=inspectReconnect(withoutCables(page,[cable.id]),cable,intent.end,target);
    if(!verdict.ok){
      if(['capacity','duplicate'].includes(verdict.code)){
        const other=page.cables.find(item=>item.id!==cable.id&&sameEndpoint(item[intent.end],target));
        if(other&&proposeSwap([cable.id,other.id],intent.end))return;
      }
      const from=intent.end==='from'?target:cable.from,to=intent.end==='to'?target:cable.to;
      const result=assessConversion(page,from,to,{original:cable,retain:intent.end==='from'?'to':'from'});
      if(result.options.length){setReconnect(null);setAssist({pageId:page.id,value:result});return;}
      if(intent.kind==='drag')setReconnect(null);
      tellError(new Error(result.status==='direct'?verdict.message:result.reason));return;
    }
    try {
      command({type:'reconnect',pageId:page.id,cableId:cable.id,end:intent.end,target});
      setReconnect(null);setLocated(target);select({kind:'cable',id:cable.id});
    } catch(error){tellError(error);}
  }
  function confirmSwap(){
    if(!swap||swap.pageId!==page.id||viewer)return;
    try{
      command({type:'swap-cables',pageId:page.id,ids:swap.ids,end:swap.end});
      select({kind:'cable',id:swap.ids[1],ids:swap.ids});setLocated(null);setSwap(null);
    }catch(error){tellError(error);}
  }
  function saveDevicePreset(device:Device) {
    const profile=device.hardware?.profile;
    if(!profile?.workstation)return;
    const ports=new Map(device.ports.map(port=>[port.key,port]));
    const saved=personal.find(item=>item.id===profile.id&&item.kind==='workstation');
    setPreset({intent:saved?'replace':'save',expected:saved?.version,profile:{...profile,name:device.name,code:device.code,
      workstation:{...profile.workstation,name:device.name,code:device.code},
      presetDefaults:{mode:layouts[device.id]??defaultDisplayMode(device),headerColor:device.headerColor,nodeSize:device.nodeSize},
      sockets:profile.sockets.map(port=>({...port,alias:ports.get(port.key)?.alias??port.alias}))}});
  }
  async function persistPreset(profile:HardwareProfile,name:string,expected:number|null) {
    const title=boundedText(name,120,'Preset name');
    if(!profile.workstation)throw new Error('This file has no workstation configuration.');
    const configuration={...profile.workstation,name:title};
    const canonical=workstationProfile(configuration,expected===null?id():profile.id,(expected??0)+1);
    const aliases=new Map(profile.sockets.map(port=>[port.key,port.alias]));
    const ready=decodeHardwareProfile({...canonical,presetDefaults:profile.presetDefaults,
      sockets:canonical.sockets.map(port=>({...port,alias:aliases.get(port.key)??port.alias}))});
    await writeEquipment({profile:ready,expected});
    setPreset(null);setEditPreset(null);notify(ready.name+' saved to Workstation Presets.');
    return ready;
  }
  function placeAtCenter(template: Template) {
    const center = canvasApi.current?.center() ?? { x: 0, y: 0 };
    const offset = page.devices.filter(device => Math.abs(device.at.x + deviceSize(device).width / 2 - center.x) < 130 &&
      Math.abs(device.at.y + deviceSize(device).height / 2 - center.y) < 125).length;
    setDrawer(null);
    place(template.id, { x: center.x + (offset % 6) * 24, y: center.y + (offset % 6) * 22 });
  }
  function pick(template: Template | HardwareProfile) {
    if (viewer) return;
    cancelAction();
    setMode('select');
    setPlacing(template);
    if (small()) setDrawer(null);
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.canvas-stage')?.focus());
  }
  function viewPorts(device:Device,mode:DisplayMode) {void present(project.id,{modes:{[device.id]:mode}}).catch(tellError);setLocated(null);}
  function showEndpoint(endpoint:Endpoint, cableId?:string) {
    const found=page.devices.find(device=>device.id===endpoint.deviceId);
    const port=found?.ports.find(value=>value.id===endpoint.portId);
    if(!found||!port) return;
    setLocated(endpoint);
    select({kind:cableId?'cable':'device',id:cableId??found.id});
    if(small()) setDrawer(null);
    requestAnimationFrame(()=>canvasApi.current?.focusDevice(found,port.id,!!cableId));
  }
  const locate=(link:Mapping)=>showEndpoint(link.other,link.cable.id);
  function highlightPhysical(end:Endpoint){
    if(!endpointPort(page,end))return;
    select({kind:'device',id:end.deviceId});setLocated(end);
  }
  function openDeckConfig(intent:DeckConfigIntent){
    if(viewer)return;
    cancelAction();setMode('select');setDeckConfig(intent);
  }
  const deckDevice=deckConfig?page.devices.find(device=>device.id===deckConfig.deviceId):undefined;
  const deckGroup=deckDevice?deckGroups(deckDevice).find(group=>group.id===deckConfig?.groupId):undefined;
  function applyDeckConfig(intent:DeckConfigIntent,mode:DeckMode,modes:Record<string,Role>){
    if(viewer)return;
    const before=page.devices.find(device=>device.id===intent.deviceId);
    const group=before&&deckGroups(before).find(value=>value.id===intent.groupId);
    if(!before||!group)throw new Error('This card is no longer available.');
    const updated=configureDeckDevice(before,group.id,mode,modes);
    const changed=updated.ports.filter(port=>before.ports.find(previous=>previous.id===port.id)?.role!==port.role);
    if(!changed.length&&group.mode===mode){setDeckConfig(null);return;}
    const result=planDeviceChange(page,updated);
    if(result.invalid.length){
      setDeckConfig(null);
      setImpact({before,device:updated,portReview:{card:group.label.includes(group.model.replace(/^DeckLink /,''))?group.label:group.label+' · '+group.model,
        directions:changed.flatMap(port=>{
          const original=before.ports.find(candidate=>candidate.id===port.id);
          return original?[{original,role:port.role}]:[];
        })}});
    }else{
      command({type:'edit-device',pageId:page.id,device:updated});
      setDeckConfig(null);
    }
  }
  function quickDirection(end:Endpoint){
    if(viewer)return;
    const before=page.devices.find(device=>device.id===end.deviceId);
    if(!before)return;
    const group=deckGroups(before).find(group=>group.ports.some(item=>item.port.id===end.portId));
    const port=group?.ports.find(item=>item.port.id===end.portId);
    if(!group||!port||!port.port.modes||group.mode==='paired')return;
    const intent={deviceId:before.id,groupId:group.id,portId:end.portId};
    if(port.port.role==='bidirectional'){openDeckConfig(intent);return;}
    cancelAction();setMode('select');
    const modes=Object.fromEntries(group.ports.flatMap(({key,port})=>port.modes&&port.role!=='bidirectional'?[[key,port.role]]:[]));
    modes[port.key]=port.port.role==='input'?'output':'input';
    try{applyDeckConfig(intent,'independent',modes);}catch(error){tellError(error);}
  }
  function changeHardware(before:Device,next:HardwareProfile) {setImpact({before,device:reviseDevice(before,next)});}
  const latest=selection?.kind==='device'?page.devices.find(device=>device.id===selection.id)?.hardware:undefined;
  const available=latest&&personal.find(item=>item.id===latest.profileId&&item.version>latest.version);
  function copyToBuilder(value:HardwareProfile,importing=false) {
    setProfile(null);setBuilder({initial:customCopy(value,personal.map(item=>item.name),importing),importing});
  }
  function startFiber(cable:Cable) {
    if(viewer)return;
    const result=assessFiber(page,cable);
    if(!result.options.length){notify(result.reason,'error');return;}
    cancelAction();
    setAssist({pageId:page.id,value:result});
  }
  function installChain(value:Assist,option:ChainOption,length?:number,positions?:Point[]) {
    const codes=project.pages.flatMap(current=>current.devices.map(device=>device.code));
    const plan=planChain(page,visuals.devices,codes,value,option,scale,length,positions);
    if(!plan)return false;
    command(plan.command);
    setAssist(null);cancelAction();setMode('select');setLocated(null);
    selectItem({kind:'cable',id:plan.selected});
    notify(value.kind==='fiber'?'Fiber link added.':'Converter and two connections added.');
    return true;
  }
  function confirmChain(option:ChainOption,length:number|undefined,manual:boolean){
    if(!assist||assist.pageId!==page.id||viewer)return;
    if(!manual&&installChain(assist.value,option,length))return;
    if(!manual)notify('Automatic placement needs more space. Choose a clear position on the canvas.');
    setChainPlacement({value:assist.value,option,length,positions:[]});
    setAssist(null);setSource(null);setMode('select');setDrawer(null);
  }
  function completeLink(link: LinkChoice, signal: string) {
    try {
      const updated = command({ type: 'connect', pageId: page.id, from: link.from, to: link.to, signal, acknowledged: link.loop });
      const newCable = updated.pages.find(p => p.id === page.id)?.cables.at(-1);
      setChoice(null); setPicker(false); setSource(null); setMode('select');
      if (newCable) select({ kind: 'cable', id: newCable.id });
      if (link.cycle) notify('Cable added. This connection creates a loop.');
      else if (link.provisional) notify('Cable added with an unverified signal profile.');
    } catch (error) { tellError(error); }
  }
  function connect(target: Endpoint) {
    if (viewer) return;
    setInvalidPort(null);
    const port = endpointPort(page, target);
    if (!port) return;
    if (!source) {
      if (port.informational||port.logical) {notify('This interface is recorded for reference.', 'error'); return;}
      if (port.modes?.length&&!port.modes.includes(port.role)) {notify('Assign an operating mode in Configure hardware first.', 'error');return;}
      if (port.role === 'input') { setInvalidPort(target); notify('Start at an output port, then choose this input.', 'error'); return; }
      setSource(target); setPlacing(null); setMode('connect');
      if (small()) setDrawer(null);
      return;
    }
    attemptLink(source,target);
  }
  function finishPortDrag(start:Endpoint,end:Endpoint|null){
    setPortDrag(null);
    if(!end||viewer)return;
    const {from,to}=orderConnection(page,start,end);
    setInvalidPort(null);
    attemptLink(from,to,end);
  }
  function attemptLink(from:Endpoint,to:Endpoint,highlight=to){
    if (sameEndpoint(from, to)) { notify('A port cannot connect to itself.', 'error'); return; }
    const first = validateLink(page, from, to);
    const loop = !first.ok && first.code === 'loopback';
    const result = loop ? validateLink(page, from, to, true) : first;
    if(!result.ok){
      const conversion=assessConversion(page,from,to);
      if(conversion.options.length){setPicker(false);setAssist({pageId:page.id,value:conversion});return;}
      setInvalidPort(highlight);notify(conversion.status==='direct'?result.message:conversion.reason,'error');return;
    }
    const link: LinkChoice = { from, to, loop, choices: result.choices, cycle: result.cycle, provisional: result.provisional };
    setPicker(false);
    if (loop || link.choices.length > 1) setChoice(link);
    else completeLink(link, link.choices[0]!);
  }
  const pickedConnections=cableSelectionIds(selection).filter(id=>page.cables.some(item=>item.id===id));
  const removalDeviceIds=new Set(deviceSelectionIds(removal));
  const affectedCables=removalDeviceIds.size?page.cables.filter(cable=>removalDeviceIds.has(cable.from.deviceId)||removalDeviceIds.has(cable.to.deviceId)):[];
  const removalCables=removalDeviceIds.size?affectedCables.length:cableSelectionIds(removal).length;
  const removeLabel=removal?.kind==='devices'?'Remove '+removalDeviceIds.size+' devices':removal?.kind==='device'?'Remove device':removalCables>1?'Delete '+removalCables+' Connections':'Remove cable';
  const batchMenu=menu?.kind==='device'&&selection?.kind==='devices'&&selection.ids.includes(menu.id??'')?selection:undefined;
  function endpointName(endpoint:Endpoint) {
    return (page.devices.find(device=>device.id===endpoint.deviceId)?.code??'Unknown device')+' · '+(endpointPort(page,endpoint)?.label??'Unknown port');
  }
  const viewKey = project.id + ':' + page.id;
  const visibleSelections = viewer ? 'viewport viewer-workspace' : 'viewport';
  return <>
    <input type="file" className="hidden" accept=".json,application/json" ref={importEquipment} aria-label="Import equipment profile file" onChange={async event=>{
      const file=event.target.files?.[0];event.target.value='';
      if(file) try {
        const value=await readEquipment(file);
        if(value.kind==='workstation')setPreset({profile:value,intent:'import'});
        else copyToBuilder(value,true);
      } catch(error) {tellError(error);}
    }}/>
    <Header project={project} status={badge} showPolicy={showPolicy} rename={viewer ? undefined : () => setRename(true)}/>
    <div className="phone-project-title">
      {viewer ? <span>{project.title}</span> : <button aria-label="Edit project title" onClick={() => setRename(true)}><Folder size={14}/><span>{project.title}</span><Pencil size={12}/></button>}
    </div>
    {status === 'memory' && <div className="storage-banner" role="alert"><CloudOff size={16}/><span>{detail ?? 'This draft is in memory. Download it before closing this tab.'}</span>
      <button className="button secondary" onClick={saveFile}><ArrowDownToLine size={15}/> Download recovery copy</button></div>}
    <div className="projectbar">
      <div className="projectbar-left">
        {!viewer && <button className="icon-button panel-switch" aria-label="Toggle equipment panel" title="Toggle equipment panel" aria-pressed={!hideLibrary} onClick={() => setHideLibrary(!hideLibrary)}><PanelLeft size={17}/></button>}
        <button className="button tool back-home" title="Back to local projects" onClick={() => nav()} aria-label="Back to local projects"><ArrowLeft size={16}/></button>
        <Popover label="Project menu" button={<><Folder size={16}/><span>Project</span><ChevronDown size={14}/></>}>
          {close => <>
            <button className="menu-row" onClick={() => { close(); nav(); }}><FolderOpen size={16}/> Local projects</button>
            {!viewer && <button className="menu-row" onClick={() => { close(); create(); }}><Plus size={16}/> New project</button>}
            {!viewer && <button className="menu-row" onClick={() => { close(); setRename(true); }}><Pencil size={16}/> Rename project</button>}
            {!viewer && <button className="menu-row" onClick={() => { close(); upload(); }}><Upload size={16}/> Import project</button>}
            <button className="menu-row" onClick={() => { close(); saveFile(); }}><ArrowDownToLine size={16}/> Download project</button>
            <button className="menu-row" onClick={() => { close(); setReport('patch'); }}><Printer size={16}/> Print patch list</button>
            <button className="menu-row" onClick={() => { close(); setReport('schedule'); }}><ArrowDownToLine size={16}/> Cable schedule</button>
            <button className="menu-row" onClick={() => { close(); setReport('pack'); }}><Box size={16}/> Pack list</button>
            {!viewer && !page.audioRouting && <>
              <button className="menu-row" onClick={() => { close(); setTopologySetup(true); }}><Workflow size={16}/> Topology Setup</button>
              <button className="menu-row" onClick={() => { close(); openAudioRouting(); }}><Link2 size={16}/> Audio Routing</button>
            </>}
            <button className="menu-row" onClick={() => { close(); nav(project.id, !viewer); }}><Monitor size={16}/>{viewer ? 'Back to editing' : 'Open read-only preview'}</button>
            <hr/>
            <button className="menu-row" onClick={() => { close(); showPolicy('help'); }}>Help</button>
            <button className="menu-row" onClick={() => { close(); showPolicy('privacy'); }}>Privacy</button>
            <button className="menu-row" onClick={() => { close(); showPolicy('terms'); }}>Preview terms</button>
          </>}
        </Popover>
        <button className="button tool drawer-button" aria-pressed={drawer === 'library'} onClick={() => setDrawer(drawer === 'library' ? null : 'library')} hidden={viewer}><Box size={16}/> <span>Equipment</span></button>
      </div>
      <div className="toolbox" aria-label="Diagram tools">
        {([{ value: 'select', name: 'Select', Icon: MousePointer2, key: 'V' }, { value:'marquee', name:'Marquee', Icon:Scan, key:'B' }, { value: 'connect', name: 'Connect', Icon: Link2, key: 'C' }, { value: 'pan', name: 'Pan', Icon: Hand, key: 'H' }] as const)
          .filter(entry => !viewer || entry.value !== 'connect'&&entry.value!=='marquee').map(({ value, name, Icon, key }) =>
            <button key={value} className="button mode-button" aria-pressed={mode === value} aria-label={name} title={name + ' (' + key + ')'} onClick={() => chooseMode(value)}><Icon size={16}/><span>{name}</span></button>)}
        {!viewer && <div className="history-controls">
          <button className="icon-button" title="Undo" aria-label="Undo" disabled={!history?.past.length} onClick={() => { cancelAction(); rewind(project.id, true); }}><Undo2 size={16}/></button>
          <button className="icon-button" title="Redo" aria-label="Redo" disabled={!history?.future.length} onClick={() => { cancelAction(); rewind(project.id, false); }}><Redo2 size={16}/></button>
        </div>}
      </div>
      <div className="projectbar-right">
        <Popover label="Canvas tools" alignment="right" button={<><SlidersHorizontal size={16}/><span>Canvas</span></>}>
          {close => <>
            <button className="menu-row" onClick={() => { close(); canvasApi.current?.fit(); }}><Scan size={16}/> Fit diagram</button>
            {!viewer && <button className="menu-row" disabled={page.devices.length < 2} onClick={() => {
              try {
                const positions = arrangeSignalFlow(page, visualDevices);
                command({type:'layout-devices',pageId:page.id,positions});
                close();
                requestAnimationFrame(() => canvasApi.current?.fit());
              } catch (error) { tellError(error); }
            }}><Workflow size={16}/> Arrange signal flow</button>}
            <hr/>
            <div className="menu-caption">Cable spacing</div>
            {(Object.keys(laneSpacings) as Array<keyof typeof laneSpacings>).map(spacing =>
              <button className="menu-row" key={spacing} aria-pressed={preferences.laneSpacing === spacing}
                onClick={() => updatePreferences({ laneSpacing: spacing })}>{spacing}{preferences.laneSpacing === spacing && <Check size={15}/>}</button>)}
          </>}
        </Popover>
        <button className="icon-button panel-switch" aria-pressed={!hideInspector} title="Toggle inspector" aria-label="Toggle inspector" onClick={() => setHideInspector(!hideInspector)}><PanelRight size={17}/></button>
        <button className="button tool drawer-button" aria-pressed={drawer === 'inspector'} onClick={() => setDrawer(drawer === 'inspector' ? null : 'inspector')}><Crosshair size={17}/><span>Inspector</span></button>
        <button className="button secondary quick-download" title="Download project" aria-label="Download project JSON" onClick={saveFile}><ArrowDownToLine size={16}/><span>Download</span></button></div>
    </div>
    <main className={visibleSelections} data-hide-library={hideLibrary || viewer} data-hide-inspector={hideInspector} aria-label="Play Route editor" data-project-id={project.id} data-revision={project.revision} data-current-page={page.id}>
      {drawer && <button className="drawer-scrim" aria-label="Close side panel" onClick={() => setDrawer(null)}/>}
      <aside className={'side-panel library-side ' + (drawer === 'library' ? 'is-open' : '')} aria-label="Equipment panel" hidden={viewer}>
        <Equipment devices={page.devices} placing={placing?.id ?? null} pick={pick} center={placeAtCenter}
          inspectProfile={setProfile} workstation={()=>setBuildWorkstation('new')} personal={personal}
          newCustom={()=>setBuilder({})} manageCustom={value=>value.kind==='workstation'?setPreset({profile:value,intent:'manage'}):setBuilder({initial:value,editing:true})} importCustom={()=>importEquipment.current?.click()}
          reveal={device => { canvasApi.current?.focusDevice(device); selectItem({ kind: 'device', id: device.id }); }} close={() => setDrawer(null)}/>
      </aside>
      <section className="diagram-panel" aria-label="Diagram workspace">
        <div className="diagram-bar">
          <div className="page-scroll" aria-label="Diagram pages">{project.pages.map(target => pageEdit?.id===target.id?
            <form className="page-title-edit" key={target.id} onSubmit={event=>{
              event.preventDefault();
              try {command({type:'rename-page',pageId:target.id,title:pageEdit.text});setPageEdit(null);}
              catch(error){tellError(error);}
            }}>
              <input aria-label="Page name" maxLength={80} ref={input=>{if(input&&document.activeElement!==input){input.focus();input.select();}}}
                value={pageEdit.text} onChange={event=>setPageEdit({id:target.id,text:event.target.value})}
                onBlur={()=>setPageEdit(null)} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setPageEdit(null);}}}/>
            </form>:<button key={target.id} title={target.title} aria-pressed={page.id===target.id} onClick={()=>switchPage(target)}
              onDoubleClick={()=>{if(!viewer)startPageEdit(target);}} onContextMenu={event=>openMenu(event,'page',target.id)}
              onKeyDown={event=>{if(event.key==='F2'&&!viewer){event.preventDefault();startPageEdit(target);}else if(event.key==='ContextMenu'||event.key==='F10'&&event.shiftKey)openMenu(event,'page',target.id);}}>{target.title}</button>)}</div>
          {!viewer && <button className="icon-button" title="Add page" aria-label="Add page" onClick={() => {
            try { switchPage(command({ type: 'add-page' }).pages.at(-1)!); } catch (error) { tellError(error); }
          }}><Plus size={17}/></button>}
          {!viewer && mainAudioPage && <>
            <button className="button secondary" onClick={() => setPcAudioSetup(true)}>PC Audio I/O</button>
            <Popover label="Add audio equipment" button={<><Plus size={14}/><span>Audio equipment</span></>}>
              {close => catalog.filter(template => template.domain === 'audio').map(template => <button type="button"
                className="menu-row" key={template.id} onClick={() => { close(); placeAtCenter(template); }}>{template.name}</button>)}
            </Popover>
          </>}
          {!viewer && !page.audioRouting && !project.pages.some(item => item.audioRouting?.sourcePageId === page.id) &&
            <button className="button tool audio-shortcut" title="Create linked audio page" aria-label="Create linked audio page" onClick={openAudioRouting}><AudioLines size={16}/><span>Audio</span></button>}
          <div className="signal-area">
            <div className="signal-inline"><SignalFilters shown={vis} toggle={domain => setVis(previous => { const next = new Set(previous); if (next.has(domain)) next.delete(domain); else next.add(domain); return next; })}/></div>
            <div className="signal-menu"><Popover label="Signal filters" alignment="right" button={<><span>Signals</span><ChevronDown size={13}/></>}>
              {() => <SignalFilters shown={vis} toggle={domain => setVis(previous => { const next = new Set(previous); if (next.has(domain)) next.delete(domain); else next.add(domain); return next; })}/>}
            </Popover></div>
          </div>
        </div>
        <Canvas traceFocus={traceDescription?.focus} onPortTraceMenu={viewer?undefined:(event,end)=>openMenu(event,'port',undefined,end)} layoutControls={layoutPlans&&<>
          <button type="button" className="button equipment-group-control"
            disabled={!matchingGroup&&!canCreateGroup} title={!matchingGroup&&!canCreateGroup?'Some selected devices already belong to a group.':undefined}
            onClick={()=>matchingGroup?removeEquipmentGroup(matchingGroup):createEquipmentGroup()}>{matchingGroup?'Ungroup':'Group'}</button>
          {layoutActions.map(action=>{
          const Icon=layoutIcons[action.id],reason=layoutPlans.get(action.id)?.reason;
          return <button key={action.id} type="button" className="icon-button" aria-label={action.label}
            aria-disabled={!!reason} aria-description={reason} title={reason?action.label+' · '+reason:action.label}
            onClick={()=>applyLayout(action)}><Icon size={17}/></button>;
        })}</>} activeEquipmentGroup={activeGroup?.id} onEquipmentGroupSelect={selectEquipmentGroup}
          onEquipmentGroupMenu={(event,id)=>openMenu(event,'group',id)} key={viewKey} ref={canvasApi} page={visuals} laneSpacing={laneSpacings[preferences.laneSpacing]} initialView={workspace.views[viewKey]} writeView={view => storeView(viewKey, view)}
          viewer={viewer} invalidPort={invalidPort} locatedPort={located} mapping={mapping} onLocate={locate} mode={mode} space={space} selection={selection} source={source} portDrag={portDrag} onPortDrag={setPortDrag} onPortDrop={finishPortDrag} placing={chainPlacement?{id:'conversion-placement',name:chainPlacement.option.hops[chainPlacement.positions.length]?.profile.name??'Conversion equipment'}:placing} shownDomains={vis} placementGhost={chainGhost}
          cableLabels={showCableLabels} adaptations={adaptations} onCableLabels={value=>{void present(project.id,{cableLabels:value}).catch(tellError);}}
          onLabel={(endpoint,value)=>{command({type:'annotate-port',pageId:page.id,endpoint,field:'signalLabel',value});}} onNotes={setNote} onDirection={quickDirection} onDeckConfig={openDeckConfig}
          onSelection={selectItem} onPort={connect} onMove={(deviceId, at) => { try { command({ type: 'move', pageId: page.id, deviceId, at }); } catch (error) { tellError(error); } }}
          onMoveGroup={(ids,delta)=>{try{command({type:'move-devices',pageId:page.id,ids,delta});}catch(error){tellError(error);}}} onDuplicateGroup={(ids,delta,groupId)=>{
            const group=page.equipmentGroups?.find(group=>group.id===groupId);
            if(group)duplicateEquipmentGroup(group,delta);else duplicateDevices(ids,delta);
          }}
          onResize={(deviceId,size)=>{try{command({type:'resize',pageId:page.id,deviceId,size});}catch(error){tellError(error);}}}
          onPlace={place} onRouteStatus={(id,status)=>setRoute(id&&status?{id,status}:null)} onDropEquipment={dropEquipment} onDuplicate={duplicateDevice}
          targetFeedback={source||portDrag||dragReconnect?targetState.feedback:undefined} reconnect={dragReconnect}
          onReconnectStart={(id,end)=>startReconnect(id,end,'drag')} onReconnectPicker={startReconnect} onReconnectDrop={reconnectTo} onNodeMenu={(event,deviceId)=>openMenu(event,deviceId?'device':'canvas',deviceId)} onCableMenu={viewer?undefined:(event,cableId)=>openMenu(event,'cable',cableId)} openExample={openDemo} choosePort={() => setPicker(true)} cancelAction={cancelAction}
          openTopology={!viewer && !page.audioRouting ? () => setTopologySetup(true) : undefined}
          openLibrary={() => {
            setHideLibrary(false);
            if (small()) setDrawer('library');
            else document.querySelector<HTMLInputElement>('input[aria-label="Find equipment"]')?.focus();
          }}/>
      </section>
      <aside className={'side-panel inspector-side ' + (drawer === 'inspector' ? 'is-open' : '')} aria-label="Inspector panel">
        <Inspector toggleDiagnostics={()=>setDiagnosticsOpen(open=>!open)} diagnosticsOpen={diagnosticsOpen}
          diagnosticsPanel={diagnosticsOpen&&<DiagnosticsPanel key={page.id} page={page} findings={findings}
            locate={locateDiagnostic} trace={origin=>{setDiagnosticsOpen(false);startTrace(origin);}}/>}
          startTrace={startTrace} tracePanel={trace&&traceDescription&&<TraceInspector page={page}
          origin={trace.origin} description={traceDescription} mode={trace.mode} clear={clearTrace}
          setMode={mode=>setTrace(current=>current&&{...current,mode})}/>} page={page} selection={selection} viewer={viewer} connect={connect} select={selectItem} remove={setRemoval} requested={inspectorEdit} onReconnect={startReconnect} onSwap={proposeSwap} close={() => setDrawer(null)}
          mapping={mapping} locate={locate} showEndpoint={showEndpoint} located={located} layouts={layouts} viewPorts={viewPorts} routeStatus={route?.id===selection?.id?route?.status:undefined} fitConnection={id=>canvasApi.current?.fitConnection(id)}
          editNotes={setNote} saveSignalLabel={(endpoint,value)=>{command({type:'annotate-port',pageId:page.id,endpoint,field:'signalLabel',value});}}
          saveHeaderColor={(deviceId,color)=>{command({type:'header-color',pageId:page.id,deviceId,color});}}
          resetSize={deviceId=>{command({type:'resize',pageId:page.id,deviceId});}}
          saveCableColor={(cableIds,color)=>{try{command({type:'color-cables',pageId:page.id,cableIds,color});}catch(error){tellError(error);}}}
          convertFiber={startFiber} configureOptical={setOpticalDevice} configureRouting={device=>setRoutingDeviceId(device.id)}
          saveFormat={(endpoint,format)=>{command({type:'declare-format',pageId:page.id,endpoint,format});}}
          saveFiberLength={(cableId,lengthMeters)=>{command({type:'set-fiber-length',pageId:page.id,cableId,lengthMeters});}}
          saveCableLabel={(cableId,label)=>{command({type:'annotate-cable',pageId:page.id,cableId,label});}}
          saveDevice={device=>{try{command({type:'edit-device',pageId:page.id,device});}catch(error){tellError(error);}}}
          highlightPort={highlightPhysical} deckConfig={openDeckConfig} savePreset={saveDevicePreset} configure={device=>device.hardware?.workstation?setBuildWorkstation(device):setEditHardware(device)}
          upgrade={available?device=>changeHardware(device,available):undefined} nextVersion={available?.version}/>
      </aside>
    </main>
    {note&&endpointPort(page,note)&&<PortNoteEditor port={endpointPort(page,note)!} viewer={viewer} close={()=>setNote(null)} save={value=>{
      command({type:'annotate-port',pageId:page.id,endpoint:note,field:'notes',value});setNote(null);
    }}/>}
    {menu&&<ContextMenu x={menu.x} y={menu.y} close={()=>dismissMenu()}>
      {menu.port&&<button className="menu-row" onClick={()=>{dismissMenu();startTrace({kind:'port',endpoint:menu.port!});}}>Trace Signal</button>}
      {menu.kind==='page'&&<button className="menu-row" onClick={()=>{const target=project.pages.find(item=>item.id===menu.id);if(target)startPageEdit(target);}}>Rename page <kbd>F2</kbd></button>}
      {menu.kind==='canvas'&&<>
        <button className="menu-row" disabled={!copiedDevices} onClick={()=>{dismissMenu();pasteDevice();}}>Paste Node Only <kbd>Ctrl+V</kbd></button>
        <button className="menu-row" disabled={!copiedDevices} onClick={()=>{dismissMenu();pasteDevice(true);}}>Paste with Attributes <kbd>Ctrl+Shift+V</kbd></button>
        <button className="menu-row" onClick={()=>{dismissMenu();canvasApi.current?.fit();}}>Fit Diagram</button>
      </>}
      {menu.kind==='group'&&activeGroup&&<>
        <button className="menu-row" onClick={()=>{dismissMenu();setGroupEditing({id:activeGroup.id,kind:'details'});}}>Edit Group</button>
        <button className="menu-row" onClick={()=>{dismissMenu();setGroupEditing({id:activeGroup.id,kind:'color'});}}>Edit Group Color</button>
        <button className="menu-row" onClick={()=>{dismissMenu();duplicateEquipmentGroup(activeGroup);}}>Duplicate Group</button>
        <button className="menu-row" onClick={()=>{dismissMenu();removeEquipmentGroup(activeGroup);}}>Ungroup</button>
        <button className="menu-row" onClick={()=>{dismissMenu();removeEquipmentGroup(activeGroup);}}>Delete Group</button>
        <button className="menu-row danger" onClick={()=>{dismissMenu();setRemoval(selectDevices(activeGroup.deviceIds));}}>Delete Group Members…</button>
      </>}
      {batchMenu&&<>
        <button className="menu-row" disabled={!matchingGroup&&!canCreateGroup}
          title={!matchingGroup&&!canCreateGroup?'Some selected devices already belong to a group.':undefined}
          onClick={()=>{dismissMenu();matchingGroup?removeEquipmentGroup(matchingGroup):createEquipmentGroup();}}>{matchingGroup?'Ungroup':'Group'}</button>
        {layoutPlans&&<div className="node-layout-menu" role="group" aria-label="Arrange selected devices">
          {layoutActions.map(action=>{
            const reason=layoutPlans.get(action.id)?.reason;
            return <button key={action.id} className="menu-row" disabled={!!reason} aria-description={reason}
              title={reason} onClick={()=>{dismissMenu();applyLayout(action);}}>{action.label}</button>;
          })}
        </div>}
        <button className="menu-row" onClick={()=>{dismissMenu();copyDevices(batchMenu.ids);}}>Copy Selected Devices <kbd>Ctrl+C</kbd></button>
        <button className="menu-row" onClick={()=>{dismissMenu();duplicateDevices(batchMenu.ids);}}>Duplicate with Attributes <kbd>Ctrl+D</kbd></button>
        <button className="menu-row" onClick={()=>{dismissMenu();duplicateDevices(batchMenu.ids,undefined,false);}}>Duplicate Node Only</button>
        <button className="menu-row danger" onClick={()=>{dismissMenu();setRemoval(batchMenu);}}>Delete Selected Devices</button>
      </>}
      {menu.kind==='device'&&!batchMenu&&page.devices.filter(device=>device.id===menu.id).map(device=><div key={device.id}>
        <button className="menu-row" onClick={()=>{dismissMenu();setInspectorEdit({kind:'rename',id:device.id});}}>Rename <kbd>F2</kbd></button>
        <button className="menu-row" onClick={()=>{dismissMenu();copyDevices([device.id]);}}>Copy Node <kbd>Ctrl+C</kbd></button>
        <button className="menu-row" onClick={()=>{dismissMenu();duplicateDevices([device.id]);}}>Duplicate with Attributes <kbd>Ctrl+D</kbd></button>
        {device.hardware?.workstation&&<button className="menu-row" onClick={()=>{dismissMenu();saveDevicePreset(device);}}>Save as Preset</button>}
        <button className="menu-row" onClick={()=>{dismissMenu();canvasApi.current?.focusDevice(device);}}>Locate Device</button>
        {device.nodeSize&&<button className="menu-row" onClick={()=>{dismissMenu();command({type:'resize',pageId:page.id,deviceId:device.id});}}>Reset Size</button>}
        <button className="menu-row danger" onClick={()=>{dismissMenu();setRemoval({kind:'device',id:device.id});}}>Delete</button>
      </div>)}
      {menu.kind==='cable'&&page.cables.filter(item=>item.id===menu.id).map(cable=>{
        const ids=pickedConnections.length>1?pickedConnections:[cable.id];
        const one=ids.length===1;
        const closeThen=(action:()=>void)=>()=>{dismissMenu();action();};
        return <div key={cable.id}>
          <button className="menu-row" onClick={closeThen(()=>startTrace({kind:'cable',id:cable.id}))}>Trace Signal</button>
          {one&&<>
            <button className="menu-row" onClick={closeThen(()=>showEndpoint(cable.from,cable.id))}>Locate Source</button>
            <button className="menu-row" onClick={closeThen(()=>showEndpoint(cable.to,cable.id))}>Locate Destination</button>
            <button className="menu-row" onClick={closeThen(()=>canvasApi.current?.fitConnection(cable.id))}>Fit Connection</button>
            <button className="menu-row" onClick={closeThen(()=>startReconnect(cable.id,'from'))}>Change Source</button>
            <button className="menu-row" onClick={closeThen(()=>startReconnect(cable.id,'to'))}>Change Destination</button>
            <button className="menu-row" onClick={closeThen(()=>setInspectorEdit({kind:'label',id:cable.id}))}>Edit Cable Label</button>
            {canPlanFiber(cable.signal,endpointPort(page,cable.from),endpointPort(page,cable.to))&&<button className="menu-row" onClick={closeThen(()=>startFiber(cable))}>Convert to Fiber Link</button>}
          </>}
          <button className="menu-row" onClick={closeThen(()=>setInspectorEdit({kind:'color',id:cable.id}))}>Change Color</button>
          {!one&&<button className="menu-row" onClick={closeThen(()=>command({type:'color-cables',pageId:page.id,cableIds:ids}))}>Reset Colors</button>}
          {ids.length===2&&(['from','to'] as const).map(end=><button key={end} className="menu-row" onClick={closeThen(()=>proposeSwap([ids[0]!,ids[1]!],end))}>Swap {endLabel(end)}s</button>)}
          <button className="menu-row danger" onClick={closeThen(()=>setRemoval({kind:'cable',id:cable.id,...(!one?{ids}:{})}))}>{one?'Delete Connection':'Delete Selected Connections'}</button>
        </div>;
      })}
    </ContextMenu>}
    {assist?.pageId===page.id&&<ConversionDialog page={page} assist={assist.value} close={()=>setAssist(null)} confirm={confirmChain}/>}
    {opticalDevice&&opticalDevice.hardware&&<OpticalModuleDialog device={opticalDevice} close={()=>setOpticalDevice(null)} save={module=>{
      changeHardware(opticalDevice,configureOptical(opticalDevice.hardware!.profile,module));setOpticalDevice(null);
    }}/>}
    {!viewer&&routingDevice&&(atemPorts(routingDevice)
      ? <AtemRoutingDialog key={routingDevice.id} device={routingDevice} close={()=>setRoutingDeviceId(undefined)}
          save={routing=>saveRouting({type:'set-atem-routing',pageId:page.id,deviceId:routingDevice.id,routing})}/>
      : <VideohubRoutingDialog key={routingDevice.id} device={routingDevice} close={()=>setRoutingDeviceId(undefined)}
          save={changes=>saveRouting({type:'set-crosspoints',pageId:page.id,deviceId:routingDevice.id,changes})}/>)}
    {activeCable&&reconnect?.kind==='picker'&&<ReconnectPicker page={page} cable={activeCable} end={reconnect.end}
      close={()=>setReconnect(null)} choose={reconnectTo} swap={withId=>proposeSwap([activeCable.id,withId],reconnect.end)}/>}
    {swap&&<Modal title={'Swap '+endLabel(swap.end)+'s?'} close={()=>setSwap(null)}>
      <div className="modal-content"><p>Exchange the {endLabel(swap.end).toLowerCase()} ports of both selected connections.</p>
        <footer className="modal-actions"><button className="button secondary" onClick={()=>setSwap(null)}>Cancel</button>
          <button className="button primary" onClick={confirmSwap}>Confirm swap</button></footer>
      </div>
    </Modal>}
    {profile&&<HardwareDetail key={profile.id} profile={profile} close={()=>{setProfile(null);setPendingDrop(null);}} place={value=>{setProfile(null);finishDrop(value);}}
      copy={profile.kind==='software'||profile.kind==='workstation'||pendingDrop?undefined:value=>copyToBuilder(value)}/>}
    {builder&&<DeviceBuilder key={builder.initial?.id??'new'} initial={builder.initial} editing={builder.editing} importing={builder.importing} close={()=>setBuilder(null)}
      inUse={!!builder.initial&&projects.some(project=>project.pages.some(item=>item.devices.some(device=>device.hardware?.profileId===builder.initial?.id)))}
      remove={builder.editing&&builder.initial?async()=>{
        await writeEquipment({id:builder.initial!.id,expected:builder.initial!.version});setBuilder(null);notify('Local equipment profile deleted.');
      }:undefined}
      save={async(value,placeNow)=>{
        await writeEquipment({profile:value,expected:builder.editing?builder.initial!.version:null});
        setBuilder(null);notify(value.name+' saved to My Equipment.');if(placeNow) pick(value);
      }}/>} 
    {buildWorkstation&&<WorkstationBuilder initial={buildWorkstation==='new'?undefined:buildWorkstation.hardware?.profile}
      close={()=>{setPendingDrop(null);setBuildWorkstation(null);}} submit={value=>{
        if(buildWorkstation==='new') finishDrop(value); else changeHardware(buildWorkstation,value);
        setBuildWorkstation(null);
      }} saveAndAdd={buildWorkstation==='new'?async(value,name)=>{
        const stored=await persistPreset(value,name,null);
        setBuildWorkstation(null);finishDrop({...stored,name:value.name});
      }:undefined} savePreset={value=>{setBuildWorkstation(null);setPendingDrop(null);setPreset({profile:value,intent:'save'});}}/>}
    {preset&&<WorkstationPreset {...preset} close={()=>setPreset(null)}
      save={async(name,copy)=>{await persistPreset(preset.profile,name,!copy?(preset.intent==='manage'?preset.profile.version:preset.expected??null):null);}}
      remove={async()=>{await writeEquipment({id:preset.profile.id,expected:preset.profile.version});setPreset(null);notify('Workstation preset deleted.');}}
      edit={()=>{setPresetError('');setEditPreset(preset.profile);setPreset(null);}}/>}
    {editPreset&&<WorkstationBuilder initial={editPreset} editingPreset errorMessage={presetError} close={()=>setEditPreset(null)}
      savePreset={value=>{setEditPreset(null);setPreset({profile:value,intent:'save'});}}
      submit={async value=>{await persistPreset(value,value.name,editPreset.version);}}/>}
    {editHardware?.hardware&&<HardwareDetail key={editHardware.id} profile={editHardware.hardware.profile} editing close={()=>setEditHardware(null)} place={value=>{
      changeHardware(editHardware,value);setEditHardware(null);
    }}/>}
    {deckConfig&&deckGroup&&<QuickPortConfig key={deckConfig.deviceId+'|'+deckConfig.groupId} group={deckGroup} intent={deckConfig} close={()=>setDeckConfig(null)} apply={(mode,modes)=>applyDeckConfig(deckConfig,mode,modes)}/>}
    {impact&&<DeviceImpact portReview={impact.portReview} before={impact.before} device={impact.device} page={page} close={()=>setImpact(null)} save={(remap,confirmedDisconnect)=>{
      command({type:'edit-device',pageId:page.id,device:impact.device,remap,confirmedDisconnect});setImpact(null);
    }}/>}
    {rename && <RenameDialog title={project.title} onClose={() => setRename(false)} onSubmit={title => { command({ type: 'rename', title }); }}/>}
    {picker && source && <Modal title="Choose an input port" close={() => setPicker(false)}>
      <div className="modal-content port-picker">
        {page.devices.flatMap(device => device.ports.map(port => {
          const end = { deviceId: device.id, portId: port.id }, verdict = validateLink(page, source, end);
          if (sameEndpoint(source, end) || port.role === 'output') return null;
          const converts=!verdict.ok&&['connector','format','profile'].includes(verdict.code)&&convertibleConnectors(endpointPort(page,source),port);
          const allowed=verdict.ok||verdict.code==='loopback'||converts;
          return <button className="picker-row" disabled={!allowed} key={device.id + port.id} onClick={() => connect(end)}>
            <span><strong>{device.code} · {port.label}</strong><small>{converts?'Check converter options':allowed ? device.name + ' · ' + port.connector : !verdict.ok?verdict.message:''}</small></span>
            {allowed && <ArrowRight size={15}/>}
          </button>;
        }))}
        {!page.devices.some(device => device.ports.some(port => port.role !== 'output' && !sameEndpoint(source, { deviceId: device.id, portId: port.id }))) && <p>No input ports on this page.</p>}
      </div>
    </Modal>}
    {choice && <Modal title={choice.loop ? 'Confirm device loopback' : 'Choose a signal profile'} close={() => setChoice(null)}>
      <div className="modal-content"><p>{choice.loop ? 'Both ports belong to the same device. Choose a profile to confirm the loopback.' : 'These ports share more than one profile.'}</p>
        {choice.choices.map(signal => <button className="picker-row" key={signal} onClick={() => completeLink(choice, signal)}>{signals[signal]?.name ?? signal}<ArrowRight size={15}/></button>)}
      </div>
    </Modal>}
    {editedGroup&&groupEditing?.kind==='details'&&<EquipmentGroupEditor key={editedGroup.id} group={editedGroup} page={page}
      close={()=>setGroupEditing(undefined)} save={saveEquipmentGroup}/>}
    {editedGroup&&groupEditing?.kind==='color'&&<ColorEditor title="Equipment Group Color" current={editedGroup.color}
      fallback={getComputedStyle(document.documentElement).getPropertyValue('--accent-text').trim()||'#287452'}
      preview={<strong>{editedGroup.name}</strong>} saveLabel="Save Group Color" close={()=>setGroupEditing(undefined)}
      save={color=>saveEquipmentGroup({...editedGroup,color})}/>}
    {topologySetup && <TopologySetup page={page} codes={project.pages.flatMap(item => item.devices.map(device => device.code))}
      personal={personal} close={() => setTopologySetup(false)} apply={devices => {
        command({ type: 'add-devices', pageId: page.id, devices, mainRouting: true });
        setTopologySetup(false);
        requestAnimationFrame(() => canvasApi.current?.fit());
      }}/>}
    {pcAudioSetup && mainAudioPage && <AudioPcSetup page={page} main={mainAudioPage} close={() => setPcAudioSetup(false)} apply={choices => {
      command({ type: 'configure-audio-pcs', pageId: page.id, choices });
      setPcAudioSetup(false);
      requestAnimationFrame(() => canvasApi.current?.fit());
    }}/>}
    {report === 'patch' && <PatchList project={project} page={page} close={() => setReport(undefined)}/>}
    {report === 'schedule' && <CableSchedule project={project} page={page} close={() => setReport(undefined)}/>}
    {report === 'pack' && <PackList project={project} page={page} close={() => setReport(undefined)}/>}
    {removal && <Modal title={removeLabel+'?'} close={() => setRemoval(null)}>
      <div className="modal-content"><p>{removal.kind==='devices'?removalCables+' affected '+(removalCables===1?'connection':'connections')+' will be removed.':removal.kind==='device'?(removalCables?'This device and its '+removalCables+' '+(removalCables===1?'connection':'connections')+' will be removed.':'This device has no connections.'):removalCables>1?removalCables+' cables will be disconnected.':'The two ports will be disconnected.'}</p>
        {removal.kind==='devices'&&affectedCables.length>0&&<ul className="batch-removal-list" aria-label="Affected connections">
          {affectedCables.map(cable=><li key={cable.id}>{cable.label||cable.name?((cable.label||cable.name)+' · '):''}{endpointName(cable.from)} → {endpointName(cable.to)}</li>)}
        </ul>}
        <footer className="modal-actions"><button className="button secondary" onClick={() => setRemoval(null)}>Cancel</button>
          <button className="button danger" onClick={() => {
            try { command(removal.kind==='devices'?{type:'remove-devices',pageId:page.id,ids:removal.ids}:removal.kind==='device'?{type:'remove',pageId:page.id,kind:'device',id:removal.id}:{type:'remove-cables',pageId:page.id,ids:cableSelectionIds(removal)}); select(null); } catch (error) { tellError(error); }
            setRemoval(null);
          }}>{removeLabel}</button></footer>
      </div>
    </Modal>}
  </>;
}

export function App() {
  const hash = useSyncExternalStore(listenHash, getHash, getHash);
  const ready = usePlayRoute(state => state.ready);
  const projects = usePlayRoute(state => state.projects);
  const storageProblem = usePlayRoute(state => state.storageProblem);
  const createProject = usePlayRoute(state => state.createProject);
  const intensity = useMotion(state => state.settings.preset==='reduced'?'reduced':state.settings.intensity);
  const prefs=usePreferences(state=>state.values);
  const workspace=usePlayRoute(state=>state.workspace);
  const present=usePlayRoute(state=>state.present);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [notice, setNotice] = useState<{ message: string; kind: 'info' | 'error' } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const match = hash.match(/^#\/project\/([^/]+)(\/view)?$/);
  const project = match ? projects.find(item => encodeURIComponent(item.id) === match[1]) : undefined;
  const viewer = !!match?.[2];
  const notify: Notify = (message, kind = 'info') => setNotice({ message, kind });
  const blank = () => nav(createProject().id);
  const demo = () => {
    try { nav(createProject(demoProject()).id); } catch (error) { notify(error instanceof Error ? error.message : 'Sample could not open.', 'error'); }
  };
  const hardwareDemo=()=>{try{nav(createProject(productionDemo()).id);}catch(error){notify(error instanceof Error?error.message:'The control room sample could not open.','error');}};
  const esports=()=>{try{nav(createProject(esportsDemo()).id);}catch(error){notify(error instanceof Error?error.message:'The Esports Lab sample could not open.','error');}};
  const rehearsal=()=>{try{nav(createProject(rehearsalDemo()).id);}catch(error){notify(error instanceof Error?error.message:'The rehearsal sample could not open.','error');}};
  const upload = () => input.current?.click();
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(null), 6800); return () => window.clearTimeout(timer); }, [notice]);
  useEffect(() => { document.title = project ? project.title + ' · ' + identity.productName : identity.fullBrandName; }, [project?.title]);

  useEffect(()=>{
    const root=document.documentElement;
    root.dataset.font=prefs.font;
    root.dataset.size=prefs.fontSize;
    root.dataset.density=prefs.density;
    root.style.setProperty('--font-scale',String(fontScale[prefs.fontSize]));
  },[prefs.font,prefs.fontSize,prefs.density]);
  return <div className="app" data-motion={intensity}>
    <input ref={input} type="file" accept=".json,application/json" className="hidden" aria-label="Import project file" onChange={async event => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      try { const imported = await fromFile(file); nav(createProject(imported).id); notify('Project imported as a local copy.'); }
      catch (error) { notify(error instanceof Error ? error.message : 'Import failed.', 'error'); }
    }}/>
    {!ready ? <><Header showPolicy={setPolicy}/><main className="app-loading" role="status">Opening local workspace…</main></> :
      project ? <Editor key={project.id + (viewer ? '/view' : '/edit')} project={project} viewer={viewer} openDemo={demo} create={blank} upload={upload} showPolicy={setPolicy} notify={notify}/> :
        <><Header showPolicy={setPolicy}/>{storageProblem && <div className="storage-banner" role="alert"><CloudOff size={16}/>{storageProblem}</div>}
          <Home projects={projects} create={blank} demo={demo} hardwareDemo={hardwareDemo} esports={esports} rehearsal={rehearsal} upload={upload} showPolicy={setPolicy} missing={!!match}/></>}
    {policy && <Modal title={policies[policy].title} close={() => setPolicy(null)}>
      {policy === 'settings' ? <Settings cableLabels={project?(workspace.presentation?.[project.id]?.cableLabels??project.presentation?.cableLabels??true):undefined}
        setCableLabels={project?value=>{void present(project.id,{cableLabels:value}).catch(error=>notify(error.message,'error'));}:undefined}/>
        : <div className="modal-content">{policies[policy].paragraphs.map(text => <p key={text}>{text}</p>)}</div>}
    </Modal>}
    {notice && <div className={'toast ' + notice.kind} role={notice.kind === 'error' ? 'alert' : 'status'}><span>{notice.message}</span>
      <button className="icon-button" onClick={() => setNotice(null)} aria-label="Dismiss message"><X size={16}/></button></div>}
  </div>;
}
