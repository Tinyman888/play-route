import type { ReactNode } from 'react';
import type { TraceOrigin } from '../domain/interactive-trace';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Cable as CableIcon, Crosshair, Link2, LocateFixed, Pencil, Trash2, X } from 'lucide-react';
import { type Cable, type Device, type Endpoint, type Page, type Port, endpointPort, signals, videoFormats, type VideoFormat } from '../domain/model';
import { groupedPort, portText, signalName, type DisplayMode } from '../domain/hardware';
import { reachable, type CableEnd } from '../domain/commands';
import { endpointKey, mappingFor, type Mapping } from '../domain/mapping';
import { atemPorts, videohubPorts } from '../domain/internal-routing';
import { defaultDisplayMode } from '../domain/port-view';
import { EquipmentIcon, Modal } from './primitives';
import { HeaderColorEditor, TextAnnotation } from './AnnotationDialogs';
import { ColorEditor } from './ColorEditor';
import { isFiberMedium, isVideoFormat, isVideoPort, portAcceptsFormat } from '../domain/signal-format';
import { supportsOpticalModules } from '../domain/converter-profiles';
import { deckGroups } from '../domain/decklink-mode';
import { connectorName, plannedAdaptation } from '../domain/passive-adapters';
import { canPlanFiber } from '../domain/conversion';
import { PhysicalPortMap, type DeckConfigIntent } from './QuickPortConfig';
import type { RouteStatus } from '../domain/router';
import { configurableBroadcastProfile,embedderId,embedderOutputStatus } from '../domain/broadcast-equipment';

export type Selection = { kind:'device'; id:string } | { kind:'devices'; id:string; ids:string[] } | { kind:'cable'; id:string; ids?:string[] } | null;
export function cableSelectionIds(selection:Selection):string[] {
  return selection?.kind==='cable'?selection.ids??[selection.id]:[];
}
export function deviceSelectionIds(selection:Selection):string[] {
  return selection?.kind==='devices'?selection.ids:selection?.kind==='device'?[selection.id]:[];
}
export function selectDevices(ids:string[]):Selection {
  const id=ids.at(-1);
  return id===undefined?null:ids.length===1?{kind:'device',id}:{kind:'devices',id,ids};
}
function signalColor(cable:Cable,style=getComputedStyle(document.documentElement)){
  if(isFiberMedium(cable.signal))return '#db982d';
  const domain=signals[cable.signal]?.domain??'video';
  return style.getPropertyValue('--'+domain).trim()||'#75a7ff';
}
function cableColors(cables:Cable[]){
  const first=cables[0]!;
  const style=getComputedStyle(document.documentElement);
  const distinct=new Set(cables.map(cable=>cable.color??signalColor(cable,style)));
  if(distinct.size>1)return {label:'Mixed',sample:undefined};
  if(cables.every(cable=>!cable.color))return {label:'Signal color',sample:signalColor(first,style)};
  const sample=first.color??signalColor(first,style);
  return {label:sample.toUpperCase(),sample};
}
function ColorSummary({cables}:{cables:Cable[]}){
  const {label,sample}=cableColors(cables);
  return <div className="cable-color-summary">{sample&&<i aria-hidden style={{'--swatch':sample} as CSSProperties}/>}<span>{label}</span></div>;
}
export type InspectorEdit={kind:'rename'|'color'|'label';id:string};
type DeviceActions={
  requested?:InspectorEdit|null;
  startTrace:(origin:TraceOrigin)=>void;
  viewer:boolean; connect:(end:Endpoint)=>void; showEndpoint:(end:Endpoint,cableId?:string)=>void;
  locate:(link:Mapping)=>void; mapping:Map<string,Mapping[]>; viewPorts:(device:Device,mode:DisplayMode)=>void;
  editNotes:(end:Endpoint)=>void; saveSignalLabel:(end:Endpoint,value:string)=>void;saveHeaderColor:(id:string,color?:string)=>void;
  saveCableLabel:(id:string,label:string)=>void; saveCableColor:(ids:string[],color?:string)=>void; resetSize:(deviceId:string)=>void;
  savePreset?:(device:Device)=>void;
  deckConfig?:(intent:DeckConfigIntent)=>void; highlightPort?:(end:Endpoint)=>void;
  convertFiber:(cable:Cable)=>void; configureOptical:(device:Device)=>void; configureRouting:(device:Device)=>void;
  saveFormat:(endpoint:Endpoint,format?:VideoFormat)=>void; saveFiberLength:(id:string,length?:number)=>void;
  saveDevice:(device:Device)=>void; configure:(device:Device)=>void; upgrade?:(device:Device)=>void; nextVersion?:number;
};

function DevicePorts({device,viewer,connect,startTrace,showEndpoint,locate,mapping,view,viewPorts,saveDevice,configure,upgrade,nextVersion,editNotes,saveSignalLabel,saveHeaderColor,resetSize,savePreset,located,requested,saveFormat,configureOptical,configureRouting,deckConfig,highlightPort}:DeviceActions&{device:Device;view:DisplayMode;located:Endpoint|null}) {
  const routingDevice = videohubPorts(device) ? 'Videohub' : atemPorts(device) ? 'ATEM' : undefined;
  const [filter,setFilter]=useState('all');
  const [query,setQuery]=useState('');
  const [openGroups,setOpenGroups]=useState<Set<string>>(()=>new Set());
  const [queryGroups,setQueryGroups]=useState<Set<string>|null>(null);
  const [editing,setEditing]=useState<{port?:string;name:string;code:string}|null>(null);
  const [confirmIdentityClose,setConfirmIdentityClose]=useState(false);
  function closeIdentity(){setConfirmIdentityClose(false);setEditing(null);}
  function requestIdentityClose(){
    if(editing&&!editing.port&&(editing.name!==device.name||editing.code!==device.code)){
      setConfirmIdentityClose(true);
    }else closeIdentity();
  }
  const [label,setLabel]=useState<Port|null>(null);
  const [color,setColor]=useState(false);
  const [formatPort,setFormatPort]=useState<Port|null>(null);
  useEffect(()=>{if(requested?.kind==='rename'&&requested.id===device.id)setEditing({name:device.name,code:device.code});},[requested]);
  const q=query.trim().toLowerCase();
  const rows=device.ports.map(port=>({port,links:mappingFor(mapping,device,port)}));
  const groups=[...new Set(device.ports.map(groupedPort))];
  const locatedGroup=located?.deviceId===device.id?device.ports.find(port=>port.id===located.portId):undefined;
  useEffect(()=>{
    if(!locatedGroup)return;
    const group=groupedPort(locatedGroup);
    setOpenGroups(current=>new Set([...current,group]));
    setQueryGroups(null);
    requestAnimationFrame(()=>document.getElementById('inspect-'+locatedGroup.id)?.scrollIntoView({block:'nearest'}));
  },[locatedGroup,located]);
  const profile=device.hardware?.profile;
  const active=rows.filter(row=>row.links.length).length;
  return <>
    <div className="inspect-summary"><span className="inspect-avatar"><EquipmentIcon category={profile?.icon??device.category} size={23}/></span>
      <div><div className="item-code">{device.code}</div><h3>{device.name}</h3>
        <p>{device.hardware?(device.hardware.manufacturer||device.category)+' · Profile v'+device.hardware.version:'Generic template · '+device.category}</p></div></div>
    {!viewer&&<div className="inspect-device-actions"><button className="button secondary" onClick={()=>setEditing({name:device.name,code:device.code})}><Pencil size={13}/> Edit identity</button>
      <button className="button secondary" onClick={()=>setColor(true)}>Header color</button>
      {device.nodeSize&&<button className="button secondary" onClick={()=>resetSize(device.id)}>Reset Size</button>}
      {device.hardware?.workstation&&savePreset&&<button className="button secondary" onClick={()=>savePreset(device)}>Save as preset</button>}
      {(device.hardware?.workstation||configurableBroadcastProfile(profile)||device.ports.some(port=>port.modes?.length))&&<button className="button secondary" onClick={()=>configure(device)}>Configure hardware</button>}
      {upgrade&&<button className="button secondary" onClick={()=>upgrade(device)}>Update to profile v{nextVersion}</button>}</div>}
    {profile?.id===embedderId&&<section className="inspect-section">
      <h4>Signal processing</h4>
      <p className="inspect-annotation">Audio mode: {profile.variant ?? 'Unknown'}</p>
      <p>{profile.variant==='AES/EBU Digital' ? 'Up to 8 AES/EBU input channels (two per jack).' :
        profile.variant==='Balanced Analog' ? 'Up to 4 analog input channels (one per jack).' : 'Audio input channels unknown.'}</p>
      <p>Planned: primary SDI is preferred. Alternate SDI is backup only. Live source and SDI audio slots are unknown.</p>
    </section>}
    {profile?.television&&<p className="inspect-annotation">{[profile.television.screenSize,profile.television.resolution,profile.television.intendedUse].filter(Boolean).join(' · ')||'Display details unspecified'}</p>}
    {!!device.hardware?.components?.length&&<details className="inspect-components"><summary>Installed components</summary>{device.hardware.components.map(component=><p key={component.id}><strong>{component.label}</strong> · {component.model}</p>)}</details>}
    {device.hardware?.provenance&&<div className="inspect-source"><a className="source-link" target="_blank" rel="noreferrer" href={device.hardware.provenance.url}>{device.hardware.kind==='manufacturer'?'Manufacturer documentation':'Profile reference'}</a></div>}
    <dl className="inspector-grid"><div><dt>INTERFACES USED</dt><dd>{active} / {device.ports.filter(port=>!port.informational).length}</dd></div><div><dt>PHYSICAL SOCKETS</dt><dd>{device.ports.filter(port=>!port.logical).length}</dd></div></dl>
    {highlightPort&&<PhysicalPortMap groups={deckGroups(device)} deviceId={device.id} located={located} mapping={mapping}
      highlight={highlightPort} locate={showEndpoint} configure={viewer?undefined:deckConfig}/>}
    {supportsOpticalModules(device.hardware?.profile)&&<section className="inspect-section">
      <h4>Optical module</h4><p>{device.hardware?.profile.opticalModule?'Optical SDI · LC single-mode':'Empty slot · configuration required'}</p>
      {!viewer&&<button className="button secondary" onClick={()=>configureOptical(device)}>Configure Optical Module</button>}
    </section>}
    {routingDevice&&<section className="inspect-section">
      <h4>Internal routing</h4>
      <p className="inspect-annotation">{device.internalRouting?.kind==='atem' ? device.internalRouting.outputs.length :
        device.internalRouting?.assignments.length??0} outputs assigned · Planned</p>
      {!viewer&&<button className="button secondary" onClick={()=>configureRouting(device)}>Edit {routingDevice} Routing</button>}
    </section>}
    <section className="inspect-section">
      <h4>Ports <span>{device.ports.length}</span></h4>
      <div className="port-view-selectors">{(['compact','connected','full'] as DisplayMode[]).map(mode=><button key={mode} aria-pressed={view===mode} onClick={()=>viewPorts(device,mode)}>{mode[0]!.toUpperCase()+mode.slice(1)}</button>)}</div>
      <div className="inspect-port-filters"><input aria-label="Find port" placeholder="Find port…" value={query} onChange={event=>{setQuery(event.target.value);setQueryGroups(null);}}/>
        <select aria-label="Port status filter" value={filter} onChange={event=>setFilter(event.target.value)}>
          {['All','Connected','Available','Input','Output','Bidirectional','Reference'].map(label=><option key={label} value={label.toLowerCase()}>{label}</option>)}</select></div>
      <div className="inspect-group-actions"><button type="button" onClick={()=>q?setQueryGroups(new Set(groups)):setOpenGroups(new Set(groups))}>Expand all</button>
        <button type="button" onClick={()=>q?setQueryGroups(new Set()):setOpenGroups(new Set())}>Collapse all</button></div>
      {groups.map(group=>{
        const groupRows=rows.filter(row=>groupedPort(row.port)===group);
        const filtered=groupRows.filter(({port,links})=>(filter==='all'||filter==='connected'&&links.length>0||filter==='available'&&!port.informational&&!links.length||filter==='reference'&&port.informational||port.role===filter)&&
          [port.label,port.alias,port.connector,port.function,port.component,port.signalLabel,...links.flatMap(link=>[link.label,link.signalLabel])].join(' ').toLowerCase().includes(q));
        if(!filtered.length)return null;
        const opened=q?(queryGroups?.has(group)??true):openGroups.has(group);
        return <div className="inspect-port-group" key={group}><button type="button" className="inspect-group-toggle" aria-expanded={opened} onClick={()=>{
          const next=new Set(q?(queryGroups??groups):openGroups);
          if(opened)next.delete(group);else next.add(group);
          if(q)setQueryGroups(next);else setOpenGroups(next);
        }}>{group}<span>{groupRows.filter(row=>row.links.length).length} / {groupRows.length}</span></button>
          {opened&&filtered.map(({port,links})=>{
            const end={deviceId:device.id,portId:port.id};
            return <div className="inspect-port-entry" id={'inspect-'+port.id} key={port.id}>
              <div className="inspect-port-main">
                <button type="button" disabled={viewer||port.informational||port.logical} className="inspect-port" onClick={()=>connect(end)} aria-label={'Use port '+port.label}>
                  <i className={'port-badge domain-'+(signals[port.capabilities[0]??'']?.domain??'video')} aria-hidden="true"/>
                  <span><strong>{portText(port)}</strong><small>{port.logical?'Logical endpoint':port.informational?'Reference only':port.role} · {port.connector}</small></span></button>
                <button className="icon-button" title="Locate on canvas" aria-label={'Locate '+port.label} onClick={()=>showEndpoint(end)}><LocateFixed size={13}/></button>
                {!viewer&&<button className="icon-button" title="Edit port alias" aria-label={'Edit alias '+port.label} onClick={()=>setEditing({port:port.id,name:port.alias??'',code:''})}><Pencil size={12}/></button>}
              </div>
              {!port.informational&&!port.logical&&<div className="port-annotation-actions"><button type="button"
                onClick={()=>startTrace({kind:'port',endpoint:end})} aria-label={'Trace signal from '+port.label}>Trace Signal</button></div>}
              {!!port.capabilities.length&&<small className="inspect-port-signal">{port.capabilities.map(signalName).join(' · ')}</small>}
              {port.format&&<small className="inspect-port-signal">Video format · {port.format}</small>}
              {!!port.signalLabel&&<small className="inspect-annotation">Signal Label · {port.signalLabel}</small>}
              {(!viewer||port.notes)&&<div className="port-annotation-actions">
                {!viewer&&<button type="button" onClick={()=>setLabel(port)} aria-label={'Edit Signal Label for '+port.label}>Signal Label</button>}
                {!viewer&&isVideoPort(port)&&<button type="button" onClick={()=>setFormatPort(port)} aria-label={'Set Video Format for '+port.label}>Video Format</button>}
                <button type="button" onClick={()=>editNotes(end)} aria-label={'Port Notes for '+port.label}>{port.notes?'View Port Notes':'Add Port Notes'}</button>
              </div>}
              {links.length?links.map(link=><button className="inspect-mapping" key={link.cable.id} onClick={()=>locate(link)} title={'Locate '+link.label}>{link.direction}: {link.label}{link.signalLabel&&' · '+(link.converterDerived?'Converter-derived ':'Inherited ')+link.signalLabel} <LocateFixed size={13}/></button>):
                <small className="inspect-port-signal">{port.informational||port.logical?'Not patchable':'Not connected'}</small>}
            </div>;
          })}
        </div>;
      })}
      {!rows.length&&<p className="side-empty">This profile has no physical sockets.</p>}
    </section>
    {formatPort&&<MetadataForm title="Video Format" context={portText(formatPort)} close={()=>setFormatPort(null)} save={value=>{
      saveFormat({deviceId:device.id,portId:formatPort.id},isVideoFormat(value)?value:undefined);
    }}><label className="field">Declared video format<select name="value" defaultValue={formatPort.format??''}>
      <option value="">Unknown / Auto</option>{videoFormats.filter(format=>portAcceptsFormat(formatPort,format)).map(format=><option key={format}>{format}</option>)}
    </select></label></MetadataForm>}
    {label&&<TextAnnotation kind="Signal Label" current={label.signalLabel} context={portText(label)} close={()=>setLabel(null)} save={value=>saveSignalLabel({deviceId:device.id,portId:label.id},value)}/>}
    {color&&<HeaderColorEditor device={device} close={()=>setColor(false)} save={value=>saveHeaderColor(device.id,value)}/>}
    {editing&&<Modal title={editing.port?'Edit port alias':'Edit device identity'} close={requestIdentityClose}>
      <form className="modal-content" onSubmit={event=>{event.preventDefault();saveDevice(editing.port?
        {...device,ports:device.ports.map(port=>port.id===editing.port?{...port,alias:editing.name.trim()||undefined}:port)}:
        {...device,name:editing.name,code:editing.code});closeIdentity();}}>
        <label className="field">{editing.port?'Port alias':'Device name'}<input autoFocus required={!editing.port} maxLength={editing.port?60:120} value={editing.name} onChange={event=>setEditing({...editing,name:event.target.value})}/></label>
        {!editing.port&&<label className="field">Device code<input required maxLength={32} value={editing.code} onChange={event=>setEditing({...editing,code:event.target.value})}/></label>}
        {confirmIdentityClose&&<div className="identity-discard">
          <p role="alert">Discard the unsaved device name or code?</p>
          <div className="row"><button autoFocus type="button" className="button secondary" onClick={()=>setConfirmIdentityClose(false)}>Keep editing</button>
          <button type="button" className="button danger" onClick={closeIdentity}>Discard changes</button></div>
        </div>}
        <footer className="modal-actions"><button type="button" className="button secondary" onClick={requestIdentityClose}>Cancel</button><button className="button primary">Save changes</button></footer>
      </form>
    </Modal>}
  </>;
}

function MetadataForm({title,context,save,close,children}:{title:string;context?:string;save:(value:string)=>void;close:()=>void;children:React.ReactNode}){
  const [error,setError]=useState('');
  return <Modal title={title} close={close}><form className="modal-content" onSubmit={event=>{
    event.preventDefault();
    try{save(String(new FormData(event.currentTarget).get('value')??''));close();}
    catch(error){setError((error as Error).message);}
  }}>
    {context&&<p className="muted">{context}</p>}{children}
    {error&&<p className="conversion-error" role="alert">{error}</p>}
    <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary">Save</button></footer>
  </form></Modal>;
}

export function Inspector({ page, selection, select, close, remove, layouts, located, fitConnection, routeStatus, onReconnect, onSwap, tracePanel, diagnosticsOpen, diagnosticsPanel, toggleDiagnostics, ...actions }: DeviceActions&{
  tracePanel?:ReactNode; diagnosticsOpen:boolean; diagnosticsPanel?:ReactNode; toggleDiagnostics:()=>void;
  located:Endpoint|null; routeStatus?:RouteStatus; fitConnection:(id:string)=>void; page:Page; selection:Selection; select:(value:Selection)=>void; close:()=>void;
  onReconnect?:(id:string,end:CableEnd)=>void; onSwap?:(ids:[string,string],end:CableEnd)=>void;
  remove:(value:NonNullable<Selection>)=>void; layouts:Record<string,DisplayMode>;
}) {
  const [editColor,setEditColor]=useState<string|null>(null);
  const [editCable,setEditCable]=useState<string|null>(null);
  const [editLength,setEditLength]=useState<string|null>(null);
  const device=selection?.kind==='device'?page.devices.find(d=>d.id===selection.id):undefined;
  const selectedIds=cableSelectionIds(selection);
  const byId=useMemo(()=>new Map(page.cables.map(cable=>[cable.id,cable])),[page.cables]);
  const cables=selectedIds.flatMap(id=>byId.has(id)?[byId.get(id)!]:[]);
  const cable=cables.length===1?cables[0]:undefined;
  const primary=cables.at(-1);
  const editing=!!primary&&editColor===selectedIds.join(' ');
  const applyColor=(color?:string)=>actions.saveCableColor(cables.map(item=>item.id),color);
  const colorButton=()=>setEditColor(selectedIds.join(' '));
  useEffect(()=>{
    if(!actions.requested||!selectedIds.includes(actions.requested.id))return;
    if(actions.requested.kind==='color')colorButton();
    if(actions.requested.kind==='label')setEditCable(actions.requested.id);
  },[actions.requested]);
  function multiplePanel() {
    const types=new Set(cables.map(cable=>signalName(cable.signal)));
    return <>
      <div className="inspect-summary"><span className="inspect-avatar"><CableIcon size={23}/></span>
        <div><div className="item-code">{cables.length} SELECTED</div><h3>Multiple Connections</h3></div></div>
      <section className="inspect-section"><h4>Signal type</h4><p>{types.size===1?[...types][0]:'Mixed'}</p></section>
      <section className="inspect-section"><h4>Cable colors</h4><ColorSummary cables={cables}/>
        {!actions.viewer&&<div className="row cable-color-actions">
          <button className="button secondary" onClick={colorButton}>Edit selected colors</button>
          <button className="button secondary" disabled={!cables.some(cable=>cable.color)} onClick={()=>applyColor()}>Reset selected colors</button>
        </div>}
      </section>
      {!actions.viewer&&cables.length===2&&onSwap&&<div className="row cable-color-actions">
        <button className="button secondary" onClick={()=>onSwap([cables[0]!.id,cables[1]!.id],'from')}>Swap Sources</button>
        <button className="button secondary" onClick={()=>onSwap([cables[0]!.id,cables[1]!.id],'to')}>Swap Destinations</button>
      </div>}
      <button className="button secondary" onClick={()=>select(null)}>Clear selection</button>
    </>;
  }
  function cablePanel(c:Cable) {
    const sourceStatus=embedderOutputStatus(page,c);
    const signal=signals[c.signal],source=endpointPort(page,c.from),destination=endpointPort(page,c.to);
    const optical=source?.optical;
    const format=source?.format??destination?.format;
    const adapter=plannedAdaptation(source,destination,c.signal,format);
    const inherited=actions.mapping.get(endpointKey(c.to))?.find(link=>link.cable.id===c.id);
    return <>
      <div className="inspect-summary"><span className={'inspect-avatar domain-'+(signal?.domain??'video')}><CableIcon size={23}/></span>
        <div><div className="item-code">CONNECTION</div><h3>{signal?.name??'Unverified signal'}</h3><p>{signal?.medium} · {signal?.profile}</p></div></div>
      <div className="inspect-section"><button type="button" className="button secondary"
        onClick={()=>actions.startTrace({kind:'cable',id:c.id})}>Trace Signal</button></div>
      <section className="inspect-section">
        <h4>Cable identification</h4>
        <div className="inspect-annotation" title={c.id}>ID · {c.id}</div>
        {c.name&&<div className="inspect-annotation">Name · {c.name}</div>}
        {c.label&&<div className="inspect-annotation">Cable label · {c.label}</div>}
        {inherited?.signalLabel&&<div className="inspect-annotation">{inherited.converterDerived?'Converter-derived Signal Label':'Source Signal Label'} · {inherited.signalLabel}</div>}
        {!actions.viewer&&<button className="button secondary" onClick={()=>setEditCable(c.id)}>Edit Cable label</button>}
      </section>
      {source&&destination&&(isVideoPort(source)&&isVideoPort(destination))&&<section className="inspect-section">
        <h4>Video format</h4><p>{source.format??destination.format??'Unknown / Auto'}</p>
      </section>}
      {source&&destination&&c.signal!=='unknown'&&<section className="inspect-section" aria-label="Physical connection">
        <h4>Physical connection</h4>
        <p>Transport · {signal?.medium}</p><p>Source connector · {connectorName(source.connector)}</p><p>Destination connector · {connectorName(destination.connector)}</p>
        {adapter&&<><p><strong>Passive adaptation · {adapter.label}</strong></p><p>Signal conversion · Not required on this cable</p>
          <p>{adapter.spec.name} or an appropriately rated passive adapter with compatible cable.</p>
          {adapter.spec.protocol==='HDMI'&&!format&&<p>Conditional · Declare the video format and verify the assembly rating.</p>}
          <small>{adapter.spec.limits}</small></>}
      </section>}
      {optical&&<section className="inspect-section"><h4>Optical media</h4>
        <p>{optical.fiber} · {optical.topology} · {optical.connector} · {optical.wavelength?optical.wavelength+' nm':'Wavelength unverified'}</p>
        <p>{c.lengthMeters?c.lengthMeters.toLocaleString('en-US')+' m planned':'Length unspecified'}</p>
        {!actions.viewer&&<button className="button secondary" onClick={()=>setEditLength(c.id)}>Edit planned length</button>}
      </section>}
      {!actions.viewer&&canPlanFiber(c.signal,source,destination)&&
        <button className="button secondary" onClick={()=>actions.convertFiber(c)}>Convert to Fiber Link</button>}
      <section className="inspect-section"><h4>Cable color</h4><ColorSummary cables={[c]}/>
        {!actions.viewer&&<button className="button secondary" onClick={colorButton}>Edit cable color</button>}
      </section>
      <section className="inspect-section"><h4>Endpoints</h4>
        {([['SOURCE',c.from],['DESTINATION',c.to]] as const).map(([label,end])=>{
          const port=endpointPort(page,end);
          return <div className="endpoint-edit" key={label}><button className="endpoint-card" data-located={located?.deviceId===end.deviceId&&located.portId===end.portId} onClick={()=>actions.showEndpoint(end,c.id)}><span className="item-code">{label==='SOURCE'?'Locate source':'Locate destination'}</span>
            <strong>{page.devices.find(d=>d.id===end.deviceId)?.name}</strong><span>{port&&portText(port)}</span></button>
            {!actions.viewer&&onReconnect&&<button className="button secondary endpoint-change" onClick={()=>onReconnect(c.id,label==='SOURCE'?'from':'to')}>{label==='SOURCE'?'Change Source':'Change Destination'}</button>}</div>;
        })}
      </section>
      <button type="button" className="button secondary" onClick={()=>fitConnection(c.id)}>Fit Connection</button>
      <div className={'route-notice'+(routeStatus?.state==='blocked'?' warning':'')} data-connection-route={routeStatus?.state}>
        <Link2 size={16}/><div>
          {routeStatus?.state==='routed'?<><strong>Routed</strong><p>Clear of equipment in this diagram.</p></>:
           routeStatus?.state==='provisional'?<><strong>Preview route</strong><p>Routing updates when you finish moving or resizing.</p></>:
           routeStatus?.state==='blocked'?<><strong>Route blocked</strong><p>{routeStatus.reason==='lane-conflict'?'No separate cable lane was found. Try more room between devices or a closer lane spacing.':routeStatus.reason==='port-blocked'
             ?('Port clearance is blocked by '+(page.devices.find(device=>device.id===routeStatus.blocker)?.name??'nearby equipment')+'.')
             :'No clear path was found within the routing area.'} Move nearby equipment to retry.</p></>:
           <strong>Checking route</strong>}
        </div>
      </div>
      {sourceStatus&&<div className="route-notice warning">{sourceStatus}</div>}
      {c.signal==='unknown'&&<div className="route-notice warning">The signal profile is unverified.</div>}
      {reachable(page,c.to.deviceId,c.from.deviceId,c.id)&&<div className="route-notice warning">This link participates in a loop.</div>}
      {editLength===c.id&&<MetadataForm title="Planned fiber length" close={()=>setEditLength(null)} save={value=>actions.saveFiberLength(c.id,value?Number(value):undefined)}>
        <label className="field">Length (metres)<input name="value" type="number" min="0" step="any" defaultValue={c.lengthMeters}/></label>
      </MetadataForm>}
      {editCable===c.id&&<TextAnnotation kind="Cable label" current={c.label} close={()=>setEditCable(null)} save={value=>actions.saveCableLabel(c.id,value)}/>}
    </>;
  }
  return <div className="inspector-panel">
    <header className="panel-heading"><h2><Crosshair size={17}/> Inspector</h2><button type="button" className="button secondary diagnostics-toggle"
      aria-pressed={diagnosticsOpen} onClick={toggleDiagnostics}>Diagnostics</button><button className="icon-button drawer-close" onClick={close} aria-label="Close inspector"><X size={18}/></button></header>
    <div className="inspect-scroll">{diagnosticsOpen?diagnosticsPanel:<>{tracePanel}{device?<DevicePorts key={device.id} {...actions} device={device} located={located} view={Object.hasOwn(layouts,device.id)?layouts[device.id]!:defaultDisplayMode(device)}/>:cable?cablePanel(cable):cables.length>1?multiplePanel():selection?.kind==='devices'?
      <div className="inspector-empty"><strong>{selection.ids.length} devices selected</strong></div>:
      <div className="inspector-empty">
        <strong>{page.title}</strong>
        <p>{page.devices.length ? 'Select equipment or a cable to see its connections.' : 'Add equipment to start your diagram.'}</p>
        {page.cables.length > 0 && <>
          <div className="route-summary">
            {Object.entries(page.cables.reduce<Record<string, number>>((totals, link) => {
              const domain = signals[link.signal]?.domain ?? 'other';
              totals[domain] = (totals[domain] ?? 0) + 1;
              return totals;
            }, {})).map(([domain, count]) => <div className={'domain-' + domain} key={domain}>
              <i/>{domain}<strong>{count}</strong>
            </div>)}
          </div>
          <button className="button secondary" onClick={()=>select({kind:'cable',id:page.cables[0]!.id})}>Inspect first cable</button>
        </>}
        <div className="shortcut-list"><strong>Shortcuts</strong>
          <div>Fit diagram <kbd>F</kbd></div><div>Pan <kbd>H</kbd></div>
          {!actions.viewer && <div>Connect <kbd>C</kbd></div>}
          <div>Cancel <kbd>Esc</kbd></div>
        </div></div>}</>}
    </div>
    {editing&&primary&&<ColorEditor title={cable?'Cable color':'Selected cable colors'} saveLabel={cable?'Save cable color':'Apply color'}
      resetLabel={cable?'Reset to signal color':'Reset to signal colors'} requireChoice={cables.some(item=>item.color!==primary.color)}
      current={cables.every(item=>item.color===primary.color)?primary.color:undefined} fallback={signalColor(primary)}
      preview={<strong>{cable?signalName(primary.signal):cables.length+' selected cables'}</strong>}
      close={()=>setEditColor(null)} save={applyColor}/>}
    {!diagnosticsOpen&&!actions.viewer&&selection&&(device||selection.kind==='devices'||cables.length>0)&&<div className="inspector-bottom"><button className="button danger" onClick={()=>remove(selection)}><Trash2 size={15}/> {selection.kind==='devices'?'Remove selected devices':cables.length>1?'Delete '+cables.length+' Connections':'Remove '+selection.kind}</button></div>}
  </div>;
}
