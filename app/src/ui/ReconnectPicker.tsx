import { useMemo, useState } from 'react';
import { ArrowRight, Shuffle } from 'lucide-react';
import { endLabel, indexLinks, inspectReconnect, swappedCables, withoutCables, type CableEnd } from '../domain/commands';
import { convertibleConnectors } from '../domain/conversion';
import { endpointPort, folded, sameEndpoint, type Cable, type Endpoint, type Page } from '../domain/model';
import { portText } from '../domain/hardware';
import { Modal } from './primitives';
import { endpointKey } from '../domain/mapping';

const rowsPerPage=48;
function availableSwap(page:Page,cableId:string,other:Cable|undefined,end:CableEnd){
  if(!other)return;
  try{swappedCables(page,[cableId,other.id],end);return other.id;}catch{return;}
}

export function ReconnectPicker({page,cable,end,close,choose,swap}:{page:Page;cable:Cable;end:CableEnd;close:()=>void;choose:(target:Endpoint)=>void;swap:(withId:string)=>void}){
  const [query,setQuery]=useState('');
  const [limit,setLimit]=useState(rowsPerPage);
  const {eligible,index,fixed,linkedByPort}=useMemo(()=>{
    const eligible=withoutCables(page,[cable.id]);
    const index=indexLinks(eligible);
    const fixed=endpointPort(page,cable[end==='from'?'to':'from']);
    const linkedByPort=new Map<string,Cable>();
    for(const link of eligible.cables){
      const key=endpointKey(link[end]);
      if(!linkedByPort.has(key))linkedByPort.set(key,link);
    }
    return {eligible,index,fixed,linkedByPort};
  },[page,cable,end]);
  const candidates=useMemo(()=>page.devices.map(device=>({device,ports:device.ports
    .filter(port=>!port.informational&&!port.logical)
    .map(port=>({port,search:folded([device.name,device.code,port.label,port.alias,port.signalLabel,port.connector].filter(Boolean).join(' '))})),
  })),[page.devices]);
  const match=folded(query);
  const filtered=candidates.map(group=>({...group,ports:group.ports.filter(port=>!match||port.search.includes(match))})).filter(group=>group.ports.length);
  const total=filtered.reduce((sum,group)=>sum+group.ports.length,0);
  let remaining=limit;
  return <Modal title={'Change '+endLabel(end)} close={close}>
    <div className="modal-content reconnect-picker">
      <label className="field">Find equipment or port<input autoFocus value={query} onChange={event=>{setQuery(event.target.value);setLimit(rowsPerPage);}} placeholder="Equipment, physical port or Signal Label"/></label>
      <p className="muted">Choose a replacement port. The original connection stays in place until the change is valid.</p>
      <div className="reconnect-list">
        {filtered.map(({device,ports})=>{
          const visible=ports.slice(0,Math.max(remaining,0));
          remaining-=visible.length;
          if(!visible.length)return null;
          return <section key={device.id} aria-label={device.name}><h3>{device.name} <small>{device.code}</small></h3>
            {visible.map(({port})=>{
              const target={deviceId:device.id,portId:port.id};
              const current=sameEndpoint(cable[end],target);
              const verdict=inspectReconnect(eligible,cable,end,target,index);
              const occupied=!verdict.ok&&['capacity','duplicate'].includes(verdict.code);
              const other=occupied?linkedByPort.get(endpointKey(target)):undefined;
              const convertible=!verdict.ok&&['connector','format','profile'].includes(verdict.code)&&convertibleConnectors(fixed,port);
              const swapId=availableSwap(page,cable.id,other,end);
              return <div className="reconnect-option" key={port.id}>
              <button type="button" className="picker-row" disabled={current||!verdict.ok&&!convertible} onClick={()=>choose(target)}>
                <span><strong>{portText(port)}</strong><small>{port.connector} · {current?'Current port':verdict.ok?verdict.adapter?.label??'Available':convertible?'Check converter options':occupied?'Occupied · '+verdict.message:verdict.message}{port.signalLabel?' · '+port.signalLabel:''}</small></span>
                {(verdict.ok||convertible)&&!current&&<ArrowRight size={15}/>}
              </button>
              {swapId&&<button type="button" className="button secondary" aria-label={'Swap with '+port.label} onClick={()=>swap(swapId)}><Shuffle size={14}/> Swap</button>}
            </div>;})}
          </section>;
        })}
        {!total&&<p className="muted">No matching physical ports.</p>}
        {total>limit&&<button type="button" className="button secondary" onClick={()=>setLimit(limit+rowsPerPage)}>Show more ports</button>}
      </div>
    </div>
  </Modal>;
}
