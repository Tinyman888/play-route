import { useState } from 'react';
import type { HardwareProfile } from '../domain/hardware';
import { deckBreakoutAllowed, deckBreakoutProfile, type DeckBreakout } from '../domain/decklink-breakout';
import type { Role } from '../domain/model';
import { Modal } from './primitives';

export function DeckBreakoutSelect({profileId,value,onChange}:{profileId:string;value?:DeckBreakout;onChange:(value?:DeckBreakout)=>void}){
  return <label className="field">Installed breakout<select value={value??''} onChange={event=>{
    const choice=event.target.value;
    onChange(deckBreakoutAllowed(profileId,choice)?choice:undefined);
  }}><option value="">None · board connectors only</option>
    {deckBreakoutAllowed(profileId,'hdmi')&&<option value="hdmi">CABLE-BDLKMIR/HDMI · HDMI input</option>}
    <option value="sdi">{profileId==='decklink-sdi-micro'?'2 × CABLE-BDLKMIR/SDI · input and output':'CABLE-BDLKMIR/SDI · BNC input'}</option>
  </select></label>;
}

export function HardwareDetail({ profile, close, place, copy, editing=false }: { profile:HardwareProfile; close:()=>void; place:(value:HardwareProfile)=>void; copy?:(value:HardwareProfile)=>void; editing?:boolean }) {
  const [modes,setModes]=useState<Record<string,Role>>(()=>Object.fromEntries(profile.sockets.filter(port=>port.modes).map(port=>[port.key,port.role])));
  const [breakout,setBreakout]=useState<DeckBreakout|undefined>(profile.deckBreakout);
  const active=breakout===profile.deckBreakout?profile:deckBreakoutProfile(profile,breakout);
  const configured=()=>({...active,sockets:active.sockets.map(port=>{
    const role=modes[port.key];
    return role?{...port,role,side:role==='output'?'right':'left'}:port;
  })});
  return <Modal title={profile.name} close={close}>
    <div className="modal-content builder">
      <div className="hardware-facts"><strong>{profile.manufacturer||profile.category}</strong><span>{active.sockets.length} physical interfaces · Revision {profile.version}</span></div>
      {profile.workstation&&<p>{profile.workstation.software||profile.workstation.role} · {profile.workstation.gpus.length} GPU · {profile.workstation.cards.length} capture cards</p>}
      {profile.components?.length?<ul>{profile.components.map(component=><li key={component.id}>{component.label} · {component.model}</li>)}</ul>:null}
      {profile.designNotes&&<p>{profile.designNotes}</p>}
      {profile.provenance&&<p><a className="source-link" target="_blank" rel="noreferrer" href={profile.provenance.url}>{profile.kind==='manufacturer'?'Manufacturer source':'Profile reference'} · {profile.provenance.section}</a></p>}
      {deckBreakoutAllowed(profile.id,'sdi')&&<DeckBreakoutSelect profileId={profile.id} value={breakout} onChange={setBreakout}/>}
      <div className="profile-ports">
        {Array.from(new Set(active.sockets.map(port=>port.group))).map(group=><details key={group} open><summary>{group} <span>{active.sockets.filter(port=>port.group===group).length}</span></summary>
          {active.sockets.filter(port=>port.group===group).map(port=><div className="profile-port" key={port.key}><strong>{port.label}</strong><span>{port.connector} · {port.informational?'Informational':port.role}</span>
            {port.modes&&profile.kind!=='workstation'&&<select disabled={profile.deckMode==='paired'} aria-label={'Mode for '+port.label} value={modes[port.key]??''} onChange={e=>setModes(old=>({...old,[port.key]:e.target.value as Role}))}>
              {[...new Set([...(port.modes.includes('bidirectional')?[]:['bidirectional' as const]),...port.modes])].map(mode=><option key={mode} value={mode}>{mode==='bidirectional'&&!port.modes?.includes(mode)?'Unassigned':mode}</option>)}</select>}</div>)}
        </details>)}
      </div>
      <footer className="modal-actions">{copy&&<button className="button secondary" onClick={()=>copy(profile)}>Use as a custom starting point</button>}
        <button className="button primary" onClick={()=>place(configured() as HardwareProfile)}>{editing?'Review changes':'Place on canvas'}</button></footer>
    </div>
  </Modal>;
}
