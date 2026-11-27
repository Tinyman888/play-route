import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { audioProfiles, deckProfiles } from '../domain/manufacturers';
import { createWorkstation, gpuOutputs, newCapture, newGpu, workstationProfile, workstationRoles } from '../domain/workstation';
import { socket, type HardwareProfile, type WorkstationConfig } from '../domain/hardware';
import { id, type Role } from '../domain/model';
import { Modal } from './primitives';
import { DeckBreakoutSelect } from './HardwareDetail';
import { deckBreakoutAllowed } from '../domain/decklink-breakout';
import { canPairDeck, pairedRole } from '../domain/decklink-mode';
import { deckInfo } from '../domain/decklink-catalog';
import { equipmentMatches, searchWords } from '../domain/equipment-presentation';

const numberValue=(value:string)=>Math.max(0,Math.min(24,Math.trunc(Number(value)||0)));
export function WorkstationBuilder({ initial, close, submit, savePreset, saveAndAdd, editingPreset=false, errorMessage }: { initial?:HardwareProfile; close:()=>void; submit:(profile:HardwareProfile)=>void|Promise<void>; savePreset?:(profile:HardwareProfile)=>void; saveAndAdd?:(profile:HardwareProfile,name:string)=>Promise<void>; editingPreset?:boolean; errorMessage?:string }) {
  const [config,set]=(useState<WorkstationConfig>(()=>structuredClone(initial?.workstation??createWorkstation())));
  const [error,setError]=useState('');
  const [keepPreset,setKeepPreset]=useState(true);
  const [presetName,setPresetName]=useState<string|null>(null);
  const [saving,setSaving]=useState(false);
  const [deckQuery,setDeckQuery]=useState('');
  const [series,setSeries]=useState('');
  const [direction,setDirection]=useState('');
  const choices=useMemo(()=>{
    const words=searchWords(deckQuery);
    return deckProfiles.filter(profile=>{
      const item=deckInfo(profile.id);
      return equipmentMatches(profile,words)&&(!series||(series==='Legacy'?item?.status==='Legacy':item?.series===series))&&
        (!direction||item?.ability.includes(direction));
    });
  },[deckQuery,series,direction]);
  const preview=useMemo(()=>{
    try { return workstationProfile(config,initial?.id,initial?.version); } catch { return null; }
  },[config,initial]);
  const patch=(detail:Partial<WorkstationConfig>)=>set(old=>({...old,...detail}));
  function complete(event:FormEvent) {
    event.preventDefault();
    if(saveAndAdd&&keepPreset)void configure(value=>saveAndAdd(value,presetName??config.name));
    else void configure(submit);
  }
  async function configure(action:(profile:HardwareProfile)=>void|Promise<void>) {
    setSaving(true);setError('');
    try {
      const current=workstationProfile(config,initial?.id,initial?.version);
      const aliases=new Map(initial?.sockets.map(port=>[port.key,port.alias]));
      await action({...current,presetDefaults:initial?.presetDefaults,sockets:current.sockets.map(port=>({...port,alias:aliases.get(port.key)??port.alias}))});
    } catch(e) { setError(e instanceof Error?e.message:'The workstation could not be configured.'); } finally { setSaving(false); }
  }
  return <Modal title="Workstation Builder" close={()=>{if(!saving)close();}}>
    <form className="modal-content builder" onSubmit={complete}>
      <div className="builder-grid">
        <label className="field">Workstation role<select value={config.role} onChange={e=>patch({role:e.target.value,name:e.target.value})}>{workstationRoles.map(role=><option key={role}>{role}</option>)}</select></label>
        <label className="field">Device name<input value={config.name} onChange={e=>patch({name:e.target.value})}/></label>
        <label className="field">Device code<input value={config.code} onChange={e=>patch({code:e.target.value})}/></label>
        <label className="field">Software assignment<input value={config.software} placeholder="vMix, OBS Studio…" onChange={e=>patch({software:e.target.value})}/></label>
      </div>
      <section className="builder-section">
        <h3>Graphics adapters <button type="button" className="button secondary" onClick={()=>patch({gpus:[...config.gpus,newGpu(config.gpus.length+1)]})}><Plus size={15}/> Add GPU</button></h3>
        {config.gpus.map((gpu,i)=><div className="builder-item" key={gpu.id}>
          <div className="builder-grid">
            <label className="field">GPU label<input value={gpu.label} onChange={e=>patch({gpus:config.gpus.map((g,j)=>i===j?{...g,label:e.target.value}:g)})}/></label>
            <label className="field">GPU manufacturer / model<input placeholder="Optional" value={gpu.model} onChange={e=>patch({gpus:config.gpus.map((g,j)=>i===j?{...g,model:e.target.value}:g)})}/></label>
          </div>
          <div className="builder-counts">{Object.keys(gpuOutputs).map(key=><label className="field" key={key}>{key}
            <input type="number" min="0" max="24" value={gpu.outputs[key]??0} onChange={e=>patch({gpus:config.gpus.map((g,j)=>i===j?{...g,outputs:{...g.outputs,[key]:numberValue(e.target.value)}}:g)})}/></label>)}
            <button className="icon-button danger" type="button" title={'Remove '+gpu.label} aria-label={'Remove '+gpu.label} onClick={()=>patch({gpus:config.gpus.filter((_,j)=>i!==j)})}><Trash2 size={16}/></button>
          </div>
        </div>)}
      </section>
      <section className="builder-section">
        <h3>Capture and playback cards <button type="button" className="button secondary" onClick={()=>patch({cards:[...config.cards,newCapture(config.cards.length+1)]})}><Plus size={15}/> Add DeckLink</button></h3>
        {!!config.cards.length&&<div className="builder-grid">
          <label className="field">Find DeckLink<input value={deckQuery} onChange={event=>setDeckQuery(event.target.value)} placeholder="Model or function"/></label>
          <label className="field">DeckLink family<select value={series} onChange={event=>setSeries(event.target.value)}>
            {['','Standard','Mini / Micro','Multichannel','4K / 8K','IP','Legacy'].map(value=><option key={value} value={value}>{value||'All families'}</option>)}
          </select></label>
          <label className="field">DeckLink function<select value={direction} onChange={event=>setDirection(event.target.value)}>
            <option value="">All functions</option><option value="Capture">Capture</option><option value="Playback">Playback</option>
          </select></label>
        </div>}
        {!!config.cards.length&&!choices.length&&<p className="muted">No cards match these filters.</p>}
        {config.cards.map((card,i)=>{
          const profile=deckProfiles.find(p=>p.id===card.profileId);
          const info=deckInfo(card.profileId);
          const cardOptions=profile&&!choices.includes(profile)?[profile,...choices]:choices;
          const update=(detail:Partial<typeof card>)=>patch({cards:config.cards.map((entry,j)=>j===i?{...entry,...detail}:entry)});
          return <div className="builder-item" key={card.id}>
            <div className="builder-grid"><label className="field">Card label<input value={card.label} onChange={e=>update({label:e.target.value})}/></label>
              <label className="field">Capture card<select aria-label="Capture card" value={card.profileId} onChange={e=>update({profileId:e.target.value,deckMode:undefined,deckBreakout:undefined,modes:{}})}>{cardOptions.map(p=><option value={p.id} key={p.id}>{p.name}{deckInfo(p.id)?.status==='Legacy'?' · Legacy':''}</option>)}</select></label></div>
            <div className="builder-counts">{profile&&canPairDeck(profile.id)&&<label className="field">Operating profile<select value={card.deckMode??'independent'} onChange={event=>update({deckMode:event.target.value==='paired'?'paired':'independent',modes:{}})}><option value="independent">Independent connectors</option><option value="paired">Paired full duplex</option></select></label>}
              {profile?.sockets.filter(port=>port.modes).map(port=><label className="field" key={port.key}>{card.label} · {port.label}
              <select disabled={card.deckMode==='paired'} value={card.deckMode==='paired'?pairedRole(port.key):card.modes[port.key]??'input'} onChange={e=>update({modes:{...card.modes,[port.key]:e.target.value as Role}})}>
                {port.modes?.map(mode=><option value={mode} key={mode}>{mode==='input'?'Input':'Output'}</option>)}
              </select></label>)}
              <button type="button" className="icon-button danger" aria-label={'Remove '+card.label} onClick={()=>patch({cards:config.cards.filter((_,j)=>i!==j)})}><Trash2 size={16}/></button>
            </div>
            {deckBreakoutAllowed(card.profileId,'sdi')&&<DeckBreakoutSelect profileId={card.profileId} value={card.deckBreakout} onChange={deckBreakout=>update({deckBreakout})}/>}
            {info&&<p className="muted">{info.channels}</p>}
            {profile?.host&&<small className="muted">{profile.host} · Check host slot and driver independently.</small>}
          </div>;
        })}
      </section>
      <section className="builder-section">
        <h3>Audio interface</h3><div className="builder-grid"><label className="field">Audio interface model<select value={config.audio?.profileId??''} onChange={e=>patch({audio:e.target.value?{id:config.audio?.id??id(),profileId:e.target.value,style:config.audio?.style??'integrated'}:null})}>
          <option value="">None</option>{audioProfiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          {config.audio&&<label className="field">Audio placement<select value={config.audio.style} onChange={e=>patch({audio:{...config.audio!,style:e.target.value as 'integrated'|'standalone'}})}><option value="integrated">Grouped within workstation</option><option value="standalone">Separate node</option></select></label>}
        </div>
      </section>
      <section className="builder-section"><h3>Host interfaces <button className="button secondary" type="button" onClick={()=>{
        const key=id();patch({custom:[...(config.custom??[]),socket(key,'CUSTOM '+((config.custom?.length??0)+1),'bidirectional','Custom: unspecified',['unknown'],'Custom interfaces')]});
      }}><Plus size={15}/> Add custom interface</button></h3>
        <div className="builder-counts">{([['ethernet','Ethernet'],['usbA','USB-A'],['usbC','USB-C data'],['power','Power inlet']] as const).map(([key,title])=>
          <label className="field" key={key}>{title}<input min="0" max="24" type="number" value={config[key]} onChange={e=>patch({[key]:numberValue(e.target.value)})}/></label>)}</div>
        {config.custom?.map((port,i)=><div className="builder-grid" key={port.key}><label className="field">Custom interface label<input value={port.label} onChange={e=>patch({custom:config.custom?.map((p,j)=>i===j?{...p,label:e.target.value}:p)})}/></label>
          <button type="button" className="button secondary" onClick={()=>patch({custom:config.custom?.filter((_,j)=>i!==j)})}>Remove interface</button></div>)}
      </section>
      {preview&&<section className="builder-section"><h3>Generated hardware interface <span>{preview.sockets.length} sockets</span></h3>
        <div className="builder-inventory">{preview.sockets.map(port=><span key={port.key}>{port.label}<small>{port.connector} · {port.role}</small></span>)}</div></section>}
      {saveAndAdd&&<section className="builder-section">
        <label className="motion-toggle">Save to Workstation Presets<input type="checkbox" checked={keepPreset} onChange={event=>setKeepPreset(event.target.checked)}/></label>
        {keepPreset&&<label className="field">Preset name<input maxLength={120} value={presetName??config.name} onChange={event=>setPresetName(event.target.value)}/></label>}
      </section>}
      {(error||errorMessage)&&<p className="form-error" role="alert">{error||errorMessage}</p>}
      <footer className="modal-actions">
        <button type="button" className="button secondary" disabled={saving} onClick={close}>Cancel</button>
        {savePreset&&<button type="button" className="button secondary" disabled={saving} onClick={()=>void configure(savePreset)}>{editingPreset?'Save as New Preset':'Save as preset'}</button>}
        {saveAndAdd&&keepPreset&&<button type="button" className="button secondary" disabled={saving} onClick={()=>void configure(submit)}>Add to Canvas Only</button>}
        <button type="submit" className="button primary" disabled={saving}>{saving?'Saving…':editingPreset?'Update Existing Preset':initial?'Review configuration':saveAndAdd&&keepPreset?'Save Preset & Add to Canvas':'Add to Canvas Only'}</button>
      </footer>
    </form>
  </Modal>;
}
