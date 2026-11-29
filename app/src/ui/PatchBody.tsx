import { useEffect, useRef, useState } from 'react';
import { useAnimate } from 'motion/react';
import { FileText, Pencil, Settings2 } from 'lucide-react';
import { type Device, type Endpoint, type Port, SIGNAL_LABEL_LIMIT } from '../domain/model';
import { mappingFor, type Mapping } from '../domain/mapping';
import { patchLayout, physicalText, separateDirectionLine, PATCH_COLUMN_HEADER, type PatchRow } from '../domain/patch-layout';
import { portText } from '../domain/hardware';
import { deckGroups, type DeckGroup, type DeckPort } from '../domain/decklink-mode';
import type { DeckConfigIntent } from './QuickPortConfig';

export type PortAnnotationActions={
  onLabel?:(end:Endpoint,value:string)=>void;
  onNotes?:(end:Endpoint)=>void;
  onDirection?:(end:Endpoint)=>void;
  onDeckConfig?:(intent:DeckConfigIntent)=>void;
};
type BodyProps=PortAnnotationActions&{highlighted?:ReadonlySet<string>;tracePorts?:ReadonlySet<string>;motionPorts?:ReadonlySet<string>;located?:string;emphasis?:boolean;portScale?:number;device:Device;mapping:Map<string,Mapping[]>;onLocate?:(link:Mapping)=>void};

export function SignalLabel({device,port,onLabel}:{device:Device;port:Port;onLabel?:PortAnnotationActions['onLabel']}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [error,setError]=useState('');
  const name='Edit Signal Label · '+device.code+' · '+port.label;
  const button=(element:HTMLInputElement)=>element.parentElement?.querySelector<HTMLButtonElement>('button');
  if(!onLabel)return port.signalLabel?<span className="patch-label assigned" title={port.signalLabel}>{port.signalLabel}</span>:null;
  const begin=()=>{setDraft(port.signalLabel??'');setError('');};
  return <span className={'patch-label-field'+(port.signalLabel?' patch-label-assigned':'')} onPointerDown={event=>event.stopPropagation()}>
    <button type="button" className={'patch-label '+(port.signalLabel?'assigned':'empty')} aria-label={name}
      title={port.signalLabel?'Signal Label: '+port.signalLabel+' · Double-click to edit':'Double-click to add a Signal Label'}
      aria-expanded={draft!==null} onClick={event=>{if(event.detail===0)begin();}} onDoubleClick={begin}>
      {port.signalLabel??<Pencil size={11} aria-hidden="true"/>}
    </button>
    {draft!==null&&<input autoFocus className="patch-label-input" aria-label="Signal Label" aria-invalid={!!error}
      value={draft} maxLength={SIGNAL_LABEL_LIMIT} placeholder="Signal Label" title={error||'Enter saves · Escape cancels'}
      onFocus={event=>event.currentTarget.select()} onChange={event=>{setDraft(event.target.value);setError('');}}
      onBlur={()=>setDraft(null)}
      onKeyDown={event=>{
        event.stopPropagation();
        if(event.key==='Escape'){event.preventDefault();setDraft(null);button(event.currentTarget)?.focus();return;}
        if(event.key==='Enter'){
          event.preventDefault();
          try{onLabel({deviceId:device.id,portId:port.id},draft);setDraft(null);button(event.currentTarget)?.focus();}
          catch(reason){setError(reason instanceof Error?reason.message:'Signal Label could not be saved.');}
        }
      }}/>}
    {error&&<span className="patch-label-error" role="alert">{error}</span>}
  </span>;
}

function References({links,onLocate,description}:{links:Mapping[];onLocate?:BodyProps['onLocate'];description:string}) {
  if(!links.length)return <span className="patch-unused" aria-label={description}>—</span>;
  return <div className="node-mapping patch-references">
    {links.map(link=>{
      const title=link.direction+': '+link.label+(link.signalLabel?(link.converterDerived?' · Converter-derived Signal Label: ':' · Signal Label: ')+link.signalLabel:'');
      return <button key={link.cable.id} type="button" title={title} aria-label={title}
        onPointerDown={event=>event.stopPropagation()} onClick={()=>onLocate?.(link)}>
        <strong><span className="sr-only">{link.direction+': '}</span>{link.deviceName}{link.signalLabel&&<em>{' · '+link.signalLabel}</em>}</strong>
        <small>{link.portName}</small>
      </button>;
    })}
  </div>;
}

function PhysicalPort({device,port,onLabel,onNotes,onDirection,deck,width}:{device:Device;port:Port;width:number;
  deck?:{group:DeckGroup;item:DeckPort}}&PortAnnotationActions) {
  const { name, meta, detail } = physicalText(port);
  const end={deviceId:device.id,portId:port.id};
  const channel=deck?.item.logical;
  const paired=deck?.group.mode==='paired';
  const button=onDirection&&port.modes?.length&&deck?<button type="button" className="patch-direction" data-direction={port.role} disabled={paired}
    title={paired?'Direction is fixed by the paired profile':'Change operating direction'}
    aria-label={'Change direction for '+device.code+' · '+port.label}
    onPointerDown={event=>event.stopPropagation()} onContextMenu={event=>{event.preventDefault();event.stopPropagation();}}
    onClick={event=>{event.stopPropagation();onDirection(end);}}>{port.role==='input'?'IN':port.role==='output'?'OUT':'I/O'}</button>:null;
  const separate=!!button&&separateDirectionLine(port,width,device.projection?.scale??1);
  const inline=!!button&&!separate;
  return <div className="patch-physical">
    <b className="patch-port-name" title={portText(port)}>{name}
      {channel!==undefined&&<small className="patch-connector" title={'Software channel '+channel}> · CH {channel}</small>}
    </b>
    <div className={'patch-port-meta'+(inline?' with-direction':'')}>
      <span className="patch-connector" title={detail}>{meta}</span>
      {!!port.notes&&onNotes&&<button type="button" className="patch-note" onPointerDown={event=>event.stopPropagation()} onClick={()=>onNotes(end)}
        title="View Port Notes" aria-label={'View Port Notes · '+device.code+' · '+port.label}><FileText size={11}/></button>}
      <SignalLabel device={device} port={port} onLabel={onLabel}/>
      {inline&&button}
    </div>
    {separate&&<div className="patch-direction-line">{button}</div>}
  </div>;
}

export function PatchBody({device,mapping,onLocate,onLabel,onNotes,onDirection,onDeckConfig,highlighted,motionPorts,tracePorts,located,emphasis=true,portScale=1}:BodyProps) {
  const [scope,animate]=useAnimate<HTMLDivElement>();
  const previous=useRef<HTMLElement[]>([]);
  useEffect(()=>{
    if(!scope.current||(!previous.current.length&&!motionPorts?.size&&!located))return;
    const active=Array.from(scope.current.querySelectorAll<HTMLElement>('[data-motion-endpoint=true] > :is(.patch-physical,.patch-references)'));
    const inactive=previous.current.filter(element=>!active.includes(element));
    if(inactive.length)void animate(inactive,{filter:'brightness(1)'},{duration:portScale===1?0:.19,ease:'easeOut'});
    if(active.length)void animate(active,{filter:'brightness('+ (1+(portScale-1)*3) +')'},{duration:portScale===1?0:.19,ease:'easeOut'});
    previous.current=active;
  },[animate,scope,motionPorts,located,emphasis,portScale,device.projection]);
  const lit=(id:string)=>emphasis&&(located===id||!!highlighted?.has(id));
  const moves=(id:string)=>emphasis&&(located===id||!!motionPorts?.has(id));
  const layout=patchLayout(device);
  if(!layout)return null;
  const {left,right,top,bottom,topHeight,bottomHeight,tableTop,columns,tracks,headHeight,deckRows,width}=layout;
  const trackStyle=Object.fromEntries(columns.map((name,index)=>['--patch-'+name,tracks[index]+'px'])) as React.CSSProperties;
  const grid=columns.map(name=>'var(--patch-'+name+')').join(' ');
  const deck=deckGroups(device);
  const occupied=device.projection?.counts.size ?? 0;
  const patchable=device.ports.filter(port=>!port.informational&&!port.logical).length;
  function rows(side:'left'|'right',items:PatchRow[]) {
    const rowTracks=side==='left'?tracks.slice(0,2):tracks.slice(-2);
    return <div className={'patch-bank patch-bank-'+side}>
      {items.map(row=>row.port?<div key={row.port.id} className="patch-row" data-patch-port={row.port.id} data-signal-traced={tracePorts?.has(row.port.id)||undefined} data-emphasized={lit(row.port.id)} data-motion-endpoint={moves(row.port.id)} style={{height:row.height,top:row.top}}>
        <PhysicalPort device={device} port={row.port} width={side==='left'?rowTracks[0]!:rowTracks[1]!} onLabel={onLabel} onNotes={onNotes} onDirection={onDirection} deck={deckRows?.get(row.port.id)}/>
        <References links={mappingFor(mapping,device,row.port)} onLocate={onLocate} description={row.port.logical||row.port.informational?'Reference interface':'Unconnected'}/>
      </div>:<div key={row.group+'-'+row.top} className="patch-group" style={{top:row.top,height:row.height}} title={row.group}><span className="patch-group-label">{row.group}</span>
        {onDeckConfig&&(side==='left'||!columns.includes('input'))&&deck.filter(group=>group.label===row.group&&group.ports.some(({port})=>port.modes)).map(group=>
          <button key={group.id} type="button" className="patch-quick-config" title="Quick Port Configuration" aria-label={'Quick Port Configuration for '+group.label}
            onPointerDown={event=>event.stopPropagation()} onContextMenu={event=>{event.preventDefault();event.stopPropagation();}}
            onClick={event=>{event.stopPropagation();onDeckConfig({deviceId:device.id,groupId:group.id});}}><Settings2 size={12}/></button>)}
      </div>)}
    </div>;
  }
  function edge(side:'top'|'bottom',ports:Port[],height:number){
    if(!ports.length)return null;
    return <div className={'patch-edge patch-edge-'+side} style={{height,gridTemplateColumns:'repeat('+ports.length+',minmax(0,1fr))'}}>
      {ports.map(port=><div className="patch-edge-cell" key={port.id} data-patch-port={port.id} data-signal-traced={tracePorts?.has(port.id)||undefined} data-emphasized={lit(port.id)} data-motion-endpoint={moves(port.id)} title={port.group}>
        <PhysicalPort device={device} port={port} width={width/ports.length} onLabel={onLabel} onNotes={onNotes} onDirection={onDirection} deck={deckRows?.get(port.id)}/>
        {!!mappingFor(mapping,device,port).length&&<References links={mappingFor(mapping,device,port)} onLocate={onLocate} description="Unconnected"/>}
      </div>)}
    </div>;
  }
  return <div ref={scope} className="patch-body-scope" style={trackStyle}>
    {edge('top',top,topHeight)}
    <div className="patch-summary" style={{top:topHeight+headHeight}}>
      <span>{occupied}/{patchable} in use</span><span>{device.ports.length} interfaces</span>
      <span className="node-socket-count">{device.projection?.mode}</span>
    </div>
    {columns.length>0&&<>
      <div className="patch-columns" style={{top:tableTop-PATCH_COLUMN_HEADER,gridTemplateColumns:grid}} aria-label="Patch table columns">
        {columns.map(col=><span key={col} data-patch-column={col}>{col.toUpperCase()}</span>)}
      </div>
      <div className={'patch-table '+(columns.length===4?'two-banks':'one-bank')} style={{top:tableTop,bottom:bottomHeight,gridTemplateColumns:grid}} aria-label="Patch table">
        {columns.includes('input')&&rows('left',left)}
        {columns.includes('output')&&rows('right',right)}
      </div>
    </>}
    {edge('bottom',bottom,bottomHeight)}
  </div>;
}
