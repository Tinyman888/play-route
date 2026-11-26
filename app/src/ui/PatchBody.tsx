import { useState } from 'react';
import { FileText, Pencil } from 'lucide-react';
import { type Device, type Endpoint, type Port, SIGNAL_LABEL_LIMIT } from '../domain/model';
import { mappingFor, type Mapping } from '../domain/mapping';
import { patchLayout, PATCH_COLUMN_HEADER, type PatchRow } from '../domain/patch-layout';
import { portText } from '../domain/hardware';

export type PortAnnotationActions={
  onLabel?:(end:Endpoint,value:string)=>void;
  onNotes?:(end:Endpoint)=>void;
};
type BodyProps=PortAnnotationActions&{device:Device;mapping:Map<string,Mapping[]>;onLocate?:(link:Mapping)=>void};

export function SignalLabel({device,port,onLabel}:{device:Device;port:Port;onLabel?:PortAnnotationActions['onLabel']}) {
  const [draft,setDraft]=useState<string|null>(null);
  const [error,setError]=useState('');
  const name='Edit Signal Label · '+device.code+' · '+port.label;
  const button=(element:HTMLInputElement)=>element.parentElement?.querySelector<HTMLButtonElement>('button');
  if(!onLabel)return port.signalLabel?<span className="patch-label" title={port.signalLabel}>{port.signalLabel}</span>:null;
  const begin=()=>{setDraft(port.signalLabel??'');setError('');};
  return <span className="patch-label-field" onPointerDown={event=>event.stopPropagation()}>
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
      const title=link.direction+': '+link.label+(link.signalLabel?' · Signal Label: '+link.signalLabel:'');
      return <button key={link.cable.id} type="button" title={title} aria-label={title}
        onPointerDown={event=>event.stopPropagation()} onClick={()=>onLocate?.(link)}>
        <strong><span className="sr-only">{link.direction+': '}</span>{link.deviceName}{link.signalLabel&&<em>{' · '+link.signalLabel}</em>}</strong>
        <small>{link.portName}</small>
      </button>;
    })}
  </div>;
}

function PhysicalPort({device,port,onLabel,onNotes}:{device:Device;port:Port}&PortAnnotationActions) {
  const status=port.logical?'Logical':port.informational?'Reference only':port.connector;
  const prefix=port.component?port.component+' · ':'';
  const component=prefix&&port.label.startsWith(prefix)?port.component:undefined;
  const end={deviceId:device.id,portId:port.id};
  return <div className="patch-physical">
    <b className="patch-port-name" title={portText(port)}>{component?port.label.slice(prefix.length):port.label}</b>
    <div className="patch-port-meta">
      <span className="patch-connector" title={[component,status,port.alias?'Alias: '+port.alias:undefined].filter(Boolean).join(' · ')}>{component??status}{port.alias&&' · '+port.alias}</span>
      {!!port.notes&&onNotes&&<button type="button" className="patch-note" onPointerDown={event=>event.stopPropagation()} onClick={()=>onNotes(end)}
        title="View Port Notes" aria-label={'View Port Notes · '+device.code+' · '+port.label}><FileText size={11}/></button>}
      <SignalLabel device={device} port={port} onLabel={onLabel}/>
    </div>
  </div>;
}

export function PatchBody({device,mapping,onLocate,onLabel,onNotes}:BodyProps) {
  const layout=patchLayout(device);
  if(!layout)return null;
  const {left,right,top,bottom,topHeight,bottomHeight,tableTop,columns}=layout;
  const occupied=device.ports.filter(port=>mappingFor(mapping,device,port).length).length;
  const patchable=device.ports.filter(port=>!port.informational&&!port.logical).length;
  function rows(side:'left'|'right',items:PatchRow[]) {
    return <div className={'patch-bank patch-bank-'+side}>
      {items.map(row=>row.port?<div key={row.port.id} className="patch-row" data-patch-port={row.port.id} style={{height:row.height,top:row.top}}>
        <PhysicalPort device={device} port={row.port} onLabel={onLabel} onNotes={onNotes}/>
        <References links={mappingFor(mapping,device,row.port)} onLocate={onLocate} description={row.port.logical||row.port.informational?'Reference interface':'Unconnected'}/>
      </div>:<div key={row.group+'-'+row.top} className="patch-group" style={{top:row.top,height:row.height}} title={row.group}>{row.group}</div>)}
    </div>;
  }
  function edge(side:'top'|'bottom',ports:Port[],height:number){
    if(!ports.length)return null;
    return <div className={'patch-edge patch-edge-'+side} style={{height,gridTemplateColumns:'repeat('+ports.length+',minmax(0,1fr))'}}>
      {ports.map(port=><div className="patch-edge-cell" key={port.id} data-patch-port={port.id} title={port.group}>
        <PhysicalPort device={device} port={port} onLabel={onLabel} onNotes={onNotes}/>
        {!!mappingFor(mapping,device,port).length&&<References links={mappingFor(mapping,device,port)} onLocate={onLocate} description="Unconnected"/>}
      </div>)}
    </div>;
  }
  return <>
    {edge('top',top,topHeight)}
    <div className="patch-summary" style={{top:topHeight+45}}>
      <span>{occupied}/{patchable} in use</span><span>{device.ports.length} interfaces</span>
      <span className="node-socket-count">{device.projection?.mode}</span>
    </div>
    {columns.length>0&&<>
      <div className="patch-columns" style={{top:tableTop-PATCH_COLUMN_HEADER,gridTemplateColumns:columns.length===4?'25% 25% 25% 25%':'50% 50%'}} aria-label="Patch table columns">
        {columns.map(col=><span key={col} data-patch-column={col}>{col.toUpperCase()}</span>)}
      </div>
      <div className={'patch-table '+(columns.length===4?'two-banks':'one-bank')} style={{top:tableTop,bottom:bottomHeight}} aria-label="Patch table">
        {columns.includes('input')&&rows('left',left)}
        {columns.includes('output')&&rows('right',right)}
      </div>
    </>}
    {edge('bottom',bottom,bottomHeight)}
  </>;
}
