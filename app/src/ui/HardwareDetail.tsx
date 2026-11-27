import { useState } from 'react';
import type { HardwareProfile } from '../domain/hardware';
import { deckBreakoutAllowed, deckBreakoutProfile, type DeckBreakout } from '../domain/decklink-breakout';
import type { Role } from '../domain/model';
import { Modal } from './primitives';
import { audioModes,configureEmbedder,configureTelevision,embedderId,televisionId,type AudioMode } from '../domain/broadcast-equipment';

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
  const [audioMode,setAudioMode]=useState<AudioMode>(profile.variant==='AES/EBU Digital'?'AES/EBU Digital':'Balanced Analog');
  const [inputs,setInputs]=useState(profile.sockets.filter(port=>port.key.startsWith('hdmi-in-')).length||1);
  const [tv,setTv]=useState({
    brand:profile.manufacturer==='Generic'?'':profile.manufacturer,
    model:profile.model==='Configurable Display'?'':profile.model,
    screenSize:profile.television?.screenSize??'',resolution:profile.television?.resolution??'',intendedUse:profile.television?.intendedUse??'',
  });
  const [breakout,setBreakout]=useState<DeckBreakout|undefined>(profile.deckBreakout);
  const active=profile.id===embedderId?configureEmbedder(profile,audioMode):profile.id===televisionId?
    configureTelevision({...profile,manufacturer:tv.brand.trim()||'Generic',model:tv.model.trim()||'Configurable Display'},inputs,
      {screenSize:tv.screenSize.trim()||undefined,resolution:tv.resolution.trim()||undefined,intendedUse:tv.intendedUse.trim()||undefined}):
    breakout===profile.deckBreakout?profile:deckBreakoutProfile(profile,breakout);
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
      {profile.id===embedderId&&<label className="field">Audio operating mode<select value={audioMode} onChange={e=>setAudioMode(e.target.value as AudioMode)}>
        {audioModes.map(mode=><option key={mode}>{mode}</option>)}
      </select></label>}
      {profile.id===televisionId&&<div className="builder-grid">
        <label className="field">HDMI inputs<select value={inputs} onChange={e=>setInputs(Number(e.target.value))}>
          {[1,2,3,4].map(n=><option key={n}>{n}</option>)}
        </select></label>
        {([['brand','Brand',100],['model','Model',120],['screenSize','Screen size',32],['resolution','Supported resolution',60],['intendedUse','Intended use',100]] as const).map(([field,label,maxLength])=>
          <label className="field" key={field}>{label}<input value={tv[field]} maxLength={maxLength} onChange={e=>setTv({...tv,[field]:e.target.value})}/></label>)}
      </div>}
      <div className="profile-ports">
        {Array.from(new Set(active.sockets.map(port=>port.group))).map(group=><details key={group} open><summary>{group} <span>{active.sockets.filter(port=>port.group===group).length}</span></summary>
          {active.sockets.filter(port=>port.group===group).map(port=><div className="profile-port" key={port.key}><strong>{port.label}</strong><span>{port.connector} · {port.informational?'Informational':port.role}{profile.id===embedderId&&port.key.startsWith('audio-in-')?' · '+port.function:''}</span>
            {port.modes&&profile.kind!=='workstation'&&<select disabled={profile.deckMode==='paired'} aria-label={'Mode for '+port.label} value={modes[port.key]??''} onChange={e=>setModes(old=>({...old,[port.key]:e.target.value as Role}))}>
              {[...new Set([...(port.modes.includes('bidirectional')?[]:['bidirectional' as const]),...port.modes])].map(mode=><option key={mode} value={mode}>{mode==='bidirectional'&&!port.modes?.includes(mode)?'Unassigned':mode}</option>)}</select>}</div>)}
        </details>)}
      </div>
      <footer className="modal-actions">{copy&&<button className="button secondary" onClick={()=>copy(profile)}>Use as a custom starting point</button>}
        <button className="button primary" onClick={()=>place(configured() as HardwareProfile)}>{editing?'Review changes':'Place on canvas'}</button></footer>
    </div>
  </Modal>;
}
