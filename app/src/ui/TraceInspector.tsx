import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { TraceDescription, TraceMode, TraceOrigin } from '../domain/interactive-trace';
import { signalEndpointKey, type SignalAddress, type SignalEdge } from '../domain/signal-graph';
import { portText, signalName } from '../domain/hardware';
import type { Page } from '../domain/model';

const issueLabels:Record<TraceDescription['issues'][number]['reason'],string>={
  missing:'Endpoint missing', unknown:'Internal path unknown', unconfigured:'Route not configured',
  'composition-unknown':'Partial provenance: bus composition unknown',
  'configuration-unknown':'Device settings unknown', 'video-feed-missing':'No compatible planned video feed',
  'incompatible-processing':'Incompatible or unsupported processing path',
  'redundant-source-unknown':'Conditional: one video candidate at a time. Live selection unknown.',
};

function step(edge:SignalEdge) {
  if (edge.kind==='cable') return edge.signal==='unknown' ? 'Cable: signal unknown' :
    edge.passiveAdaptation ? 'Passive adapter: '+edge.passiveAdaptation : signalName(edge.signal)+' cable';
  if (edge.kind==='crosspoint') return 'Configured Videohub crosspoint';
  if (edge.kind==='bus-selection') return 'Partial provenance: selected ATEM input';
  if (edge.kind==='aux-assignment') return 'Configured ATEM AUX assignment';
  const {processing}=edge;
  if ('selection' in processing)
    return 'Conditional '+processing.contribution+' '+processing.kind+': '+processing.selection.priority+' input';
  if ('inputChannels' in processing)
    return 'Conditional audio contribution: '+(processing.mode==='aes3'?'AES/EBU':'analog')+' input '+processing.inputChannels.join(', ')+' (requires video)';
  return ({
    'pass-through':'Pass through',distribution:'Distribution',conversion:'Signal conversion',
    'optical-transmit':'Optical transmit','optical-receive':'Optical receive',
  })[processing.kind];
}

function TraceDetails({title,children}:{title:string;children:()=>ReactNode}) {
  const [open,setOpen]=useState(false);
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>{title}</summary>{open&&children()}
  </details>;
}

export function TraceInspector({page,origin,description,mode,setMode,clear}:{
  page:Page; origin:TraceOrigin; description:TraceDescription; mode:TraceMode;
  setMode:(value:TraceMode)=>void; clear:()=>void;
}) {
  const panel=useRef<HTMLElement>(null);
  useEffect(()=>{
    panel.current?.closest('.inspect-scroll')?.scrollTo({top:0});
    panel.current?.focus({preventScroll:true});
  },[origin]);
  const devices=useMemo(()=>new Map(page.devices.map(device=>[device.id,device])),[page.devices]);
  const label=(address:SignalAddress)=>{
    const device=devices.get(address.deviceId);
    if (!device) return 'Missing device';
    if ('busKey' in address) {
      const bus=address.busKey.match(/^me-(\d+)-(program|preview)$/);
      return device.name+' / '+(bus ? 'M/E '+bus[1]+' '+(bus[2]==='program'?'Program':'Preview') : address.busKey);
    }
    const port=device.ports.find(port=>port.id===address.portId);
    return device.name+' / '+(port ? portText(port) : 'Missing port');
  };
  const cable=origin.kind==='cable'?page.cables.find(item=>item.id===origin.id):undefined;
  const originName=origin.kind==='port'?label(origin.endpoint):
    cable ? (cable.label || cable.name || 'Cable')+' · '+label(cable.from)+' → '+label(cable.to) : 'Missing cable';
  const steps=description.edges.filter(edge=>edge.kind!=='cable'||edge.passiveAdaptation||edge.signal==='unknown');
  return <section ref={panel} tabIndex={-1} className="inspect-section signal-trace" aria-label="Signal trace">
    <div className="trace-header"><h4>Signal trace</h4><button type="button" className="button secondary" onClick={clear}>Clear Trace</button></div>
    <p className="inspect-annotation">Planned routing · Live hardware state unknown</p>
    <p className="trace-origin"><strong>Origin</strong> {originName}</p>
    <label className="field">Trace direction<select value={mode} onChange={event=>setMode(event.target.value as TraceMode)}>
      <option value="upstream">Upstream</option><option value="downstream">Downstream</option><option value="both">Both directions</option>
    </select></label>
    <p role="status" className="inspect-annotation">{description.focus.cables.size} traced cables · {description.focus.devices.size} devices</p>
    {(['upstream','downstream'] as const).filter(direction=>mode==='both'||mode===direction).map(direction=>{
      const targets=description.terminals[direction];
      return <TraceDetails key={direction} title={(direction==='upstream'?'Upstream sources':'Downstream destinations')+' ('+targets.length+')'}>
        {()=>targets.length ? <ul>{targets.map(target=><li key={signalEndpointKey(target)}>{label(target)}</li>)}</ul> : <p>No terminal endpoint reached.</p>}
      </TraceDetails>;
    })}
    <TraceDetails title={'Processing and assignments'+" ("+steps.length+")"}>
      {()=>steps.length ? <ul>{steps.map((edge,i)=><li key={i}><strong>{step(edge)}</strong><br/>{label(edge.from)} → {label(edge.to)}</li>)}</ul> : <p>No internal processing steps found.</p>}
    </TraceDetails>
    <TraceDetails title={'Unknown and conditional states'+" ("+description.issues.length+")"}>
      {()=>description.issues.length ? <ul>{description.issues.map(({endpoint,reason})=><li key={signalEndpointKey(endpoint)+'|'+reason}><strong>{issueLabels[reason]}</strong><br/>{label(endpoint)}</li>)}</ul> : <p>No unresolved paths in this trace.</p>}
    </TraceDetails>
    <TraceDetails title={'Feedback cycles'+" ("+description.cycles.length+")"}>
      {()=>description.cycles.length ? <ul>{description.cycles.map((edge,i)=><li key={i}>{label(edge.from)} → {label(edge.to)}</li>)}</ul> : <p>No feedback cycles detected.</p>}
    </TraceDetails>
  </section>;
}
