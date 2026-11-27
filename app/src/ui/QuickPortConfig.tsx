import { useState } from 'react';
import { LocateFixed, Settings2 } from 'lucide-react';
import { canPairDeck, deckLogicalChannel, pairedRole, type DeckGroup, type DeckMode } from '../domain/decklink-mode';
import type { Endpoint, Role } from '../domain/model';
import type { Mapping } from '../domain/mapping';
import { endpointKey } from '../domain/mapping';
import { Modal } from './primitives';

export type DeckConfigIntent={deviceId:string;groupId:string;portId?:string};
const directionName=(role:Role)=>role==='input'?'Input':role==='output'?'Output':'I/O unassigned';

export function QuickPortConfig({group,intent,close,apply}:{group:DeckGroup;intent:DeckConfigIntent;close:()=>void;apply:(mode:DeckMode,modes:Record<string,Role>)=>void}){
  const adjustable=group.ports.filter(item=>item.port.modes?.length);
  const [mode,setMode]=useState(group.mode);
  const [modes,setModes]=useState<Record<string,Role>>(()=>Object.fromEntries(adjustable.flatMap(({key,port})=>
    port.role==='bidirectional'||group.mode==='paired'?[]:[[key,port.role]])));
  const [error,setError]=useState('');
  const value=(key:string,role:Role)=>mode==='paired'?pairedRole(key):modes[key]??role;
  const preset=(get:(index:number)=>Role)=>setModes(Object.fromEntries(adjustable.map(({key},i)=>[key,get(i)])));
  return <Modal title="Quick Port Configuration" close={close}>
    <form className="modal-content builder" onSubmit={event=>{
      event.preventDefault();
      try{apply(mode,mode==='paired'?{}:modes);}catch(error){setError((error as Error).message);}
    }}>
      <div className="hardware-facts"><strong>{group.model}</strong><span>{group.label}</span></div>
      <label className="field">Operating profile<select value={mode} onChange={event=>{setMode(event.target.value as DeckMode);setError('');}}>
        <option value="independent">Independent connectors</option>
        {canPairDeck(group.profileId)&&<option value="paired">Paired full duplex</option>}
      </select></label>
      {mode==='paired'?<p className="muted">Each verified pair shares one software channel. The first socket is Input and the second is Output.</p>:
        <div className="row">{([
          ['All Input',()=> 'input'],['All Output',()=> 'output'],['Balanced',(index:number)=>index%2?'output':'input'],
        ] as [string,(index:number)=>Role][]).map(([label,get])=><button key={label} type="button" className="button secondary" onClick={()=>preset(get)}>{label}</button>)}</div>}
      <div className="deck-config-inventory">
        {group.ports.map(({port,key,position})=>{
          const logical=deckLogicalChannel(group.profileId,key,mode),current=value(key,port.role);
          return <div key={key} className="profile-port"><strong>{position} · {port.label}</strong>
            <small>{port.connector}{logical!==undefined?' · Software channel '+logical:''}</small>
            {port.modes&&mode==='independent'?<select autoFocus={port.id===intent.portId} aria-label={'Direction for '+port.label}
              value={current} onChange={event=>setModes({...modes,[key]:event.target.value as Role})}>
              {current==='bidirectional'&&<option value="bidirectional" disabled>Choose direction</option>}
              {port.modes.map(role=><option key={role} value={role}>{directionName(role)}</option>)}
            </select>:<small>{port.modes?directionName(current)+' · paired':directionName(current)+' · fixed'}</small>}
          </div>;
        })}
      </div>
      {error&&<p className="form-error" role="alert">{error}</p>}
      <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary">Apply port configuration</button></footer>
    </form>
  </Modal>;
}

export function PhysicalPortMap({groups,deviceId,located,mapping,highlight,locate,configure}:{groups:DeckGroup[];deviceId:string;located:Endpoint|null;
  mapping:Map<string,Mapping[]>;highlight:(end:Endpoint)=>void;locate:(end:Endpoint)=>void;configure?:(intent:DeckConfigIntent)=>void}){
  if(!groups.length)return null;
  return <details className="inspect-section physical-port-map">
    <summary>Physical Port Map</summary>
    {groups.map(group=><section className="deck-map-group" key={group.id} aria-label={group.label}>
      <div className="deck-map-heading"><strong>{group.model}</strong>
        {configure&&group.ports.some(({port})=>port.modes?.length)&&<button type="button" className="icon-button" title="Quick Port Configuration"
          aria-label={'Configure ports for '+group.label} onClick={()=>configure({deviceId,groupId:group.id})}><Settings2 size={15}/></button>}</div>
      {group.label!==group.model&&<small>{group.label}</small>}
      <small>{group.ordered?(group.ports[0]?.key.startsWith('ref')?'Bracket order · reference end to SDI end':'Bracket order · listed in panel direction'):'Connector inventory · bracket orientation unverified'}</small>
      {group.ports.map(({port,position,logical})=>{
        const end={deviceId,portId:port.id},links=mapping.get(endpointKey(end))??[];
        const active=located?.deviceId===deviceId&&located.portId===port.id;
        return <div className="deck-map-row" key={port.id}>
          <button className="deck-map-port" type="button" aria-pressed={active} onClick={()=>highlight(end)}>
            <b>{position} · {port.label}</b>
            <small>{port.connector} · {port.informational?'Reference':directionName(port.role)} · {port.informational?'Informational':links.length?'In use':'Available'}</small>
            {logical!==undefined&&<small>Software channel {logical}</small>}
            {port.alias&&<small>Alias · {port.alias}</small>}
            {active&&port.signalLabel&&<small>Signal Label · {port.signalLabel}</small>}
            {active&&links.length>0&&<small>{links[0]!.direction} · {links[0]!.label}{links.length>1?' · +'+(links.length-1):''}</small>}
          </button>
          <button className="icon-button" type="button" aria-label={'Locate physical '+port.label} title="Locate physical port" onClick={()=>locate(end)}><LocateFixed size={14}/></button>
        </div>;
      })}
    </section>)}
  </details>;
}
