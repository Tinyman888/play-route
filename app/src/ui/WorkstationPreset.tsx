import { useState, type FormEvent } from 'react';
import type { HardwareProfile } from '../domain/hardware';
import { downloadEquipment } from '../domain/custom-equipment';
import { Modal } from './primitives';

export function WorkstationPreset({profile, intent, close, save, remove, edit}: {
  profile:HardwareProfile; intent:'save'|'import'|'manage'|'replace'; close:()=>void;
  save:(name:string,copy:boolean)=>Promise<void>; remove:()=>Promise<void>; edit:()=>void;
}) {
  const [name,setName]=useState(profile.name);
  const [copy,setCopy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function run(action:()=>void|Promise<void>) {
    setBusy(true);setError('');
    try {await action();}
    catch (reason) {setError(reason instanceof Error?reason.message:'The preset could not be updated.');}
    finally {setBusy(false);}
  }
  function submit(event:FormEvent) {event.preventDefault();void run(()=>save(name,copy));}
  const config=profile.workstation!;
  return <Modal title={intent==='import'?'Import workstation preset':intent==='save'||intent==='replace'?'Save workstation preset':'Manage workstation preset'} close={close}>
    <form className="modal-content" onSubmit={submit}>
      <label className="field">Preset name<input autoFocus value={name} maxLength={120} required onChange={event=>setName(event.target.value)}/></label>
      <p>{config.gpus.length} GPU · {config.cards.length} capture cards · {profile.sockets.length} sockets{config.software?' · '+config.software:''}</p>
      {profile.components?.length?<ul>{profile.components.map(part=><li key={part.id}>{part.label} · {part.model}</li>)}</ul>:null}
      {(intent==='save'||intent==='replace')&&<p className="muted">Port aliases and appearance carry over. Connections, Signal Labels and port notes stay in the project.</p>}
      {intent==='manage'&&<div className="row preset-actions">
        <button className="button secondary" type="button" disabled={busy} onClick={edit}>Edit configuration</button>
        <button className="button secondary" type="button" disabled={busy||copy} onClick={()=>{setCopy(true);setConfirm(false);setName(profile.name.slice(0,115)+' Copy');}}>Duplicate preset</button>
        <button className="button secondary" type="button" disabled={busy} onClick={()=>void run(()=>downloadEquipment(profile))}>Export preset</button>
        <button className="button secondary" type="button" disabled={busy} onClick={()=>setConfirm(true)}>Delete preset</button>
      </div>}
      {confirm&&<p role="alert">Delete this saved preset? Workstations on the canvas will keep their existing configuration.</p>}
      {error&&<p className="form-error" role="alert">{error}</p>}
      <footer className="modal-actions">
        <button className="button secondary" type="button" onClick={confirm?()=>setConfirm(false):close}>Cancel</button>
        {intent==='replace'&&<button type="button" className="button secondary" disabled={busy} onClick={()=>void run(()=>save(name,true))}>Save as New Preset</button>}
        {confirm?<button className="button danger" type="button" disabled={busy} onClick={()=>void run(remove)}>Confirm delete</button>:
          <button className="button primary" type="submit" disabled={busy}>{copy?'Save duplicate':intent==='manage'?'Save name':intent==='replace'?'Update Existing Preset':'Save preset'}</button>}
      </footer>
    </form>
  </Modal>;
}
