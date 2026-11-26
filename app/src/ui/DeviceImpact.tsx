import { useState } from 'react';
import { planDeviceChange } from '../domain/commands';
import { portText } from '../domain/hardware';
import type { Device, Page } from '../domain/model';
import { Modal } from './primitives';

export function DeviceImpact({ before, device, page, close, save }: {
  before:Device; device:Device; page:Page; close:()=>void;
  save:(remap:Record<string,string>, disconnect:string[])=>void;
}) {
  const [remap,setRemap]=useState<Record<string,string>>({});
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  const plan=planDeviceChange(page,device,remap);
  const impacted=planDeviceChange(page,device).invalid;
  const ports=before.ports.filter(port=>impacted.some(({cable})=>[cable.from,cable.to].some(end=>end.deviceId===before.id&&end.portId===port.id)));
  return <Modal title="Review hardware impact" close={close}>
    <form className="modal-content builder" onSubmit={event=>{event.preventDefault();try {save(remap,plan.invalid.map(item=>item.cable.id));} catch(e) {setError((e as Error).message);}}}>
      <div className="hardware-facts"><strong>{before.name}</strong><span>{plan.added.length} added · {plan.removed.length} removed · {plan.changed.length} changed</span></div>
      {before.hardware&&device.hardware&&<p>Profile v{before.hardware.version} → v{device.hardware.version} · {before.ports.length-plan.removed.length-plan.changed.length} unchanged ports</p>}
      {(plan.added.length+plan.removed.length+plan.changed.length)>0&&<details className="builder-disclosure"><summary>Review port differences</summary>
        {!!plan.added.length&&<p><strong>Added</strong> {plan.added.map(portText).join(', ')}</p>}
        {!!plan.removed.length&&<p><strong>Removed</strong> {plan.removed.map(portText).join(', ')}</p>}
        {!!plan.changed.length&&<ul>{plan.changed.map(port=>{const next=device.ports.find(candidate=>candidate.id===port.id)!;return <li key={port.id}>{portText(port)} → {portText(next)} · {port.role} → {next.role} · {port.connector} → {next.connector} · {next.capabilities.join(', ')}</li>;})}</ul>}
      </details>}
      <p>{plan.invalid.length ? 'Choose replacement sockets for affected cables, or explicitly disconnect them.' : 'All existing cables can be preserved.'}</p>
      {ports.map(port=><label className="field" key={port.id}>Remap {portText(port)}<select value={remap[port.id]??''} onChange={event=>{
        setConfirm(false);
        setRemap(previous=>Object.fromEntries([...Object.entries(previous).filter(([key])=>key!==port.id),...(event.target.value?[[port.id,event.target.value]]:[])]));
      }}><option value="">Keep original assignment</option>{device.ports.filter(candidate=>candidate.id!==port.id&&!candidate.informational).map(candidate=><option key={candidate.id} value={candidate.id}>{portText(candidate)} · {candidate.role} · {candidate.connector}</option>)}</select></label>)}
      {plan.invalid.length>0&&<div className="impact-warnings">{plan.invalid.map(({cable,reason})=><p key={cable.id}>{reason}</p>)}
        <label><input type="checkbox" checked={confirm} onChange={event=>setConfirm(event.target.checked)}/> Disconnect {plan.invalid.length} affected {plan.invalid.length===1?'cable':'cables'}</label></div>}
      {error&&<p role="alert" className="form-error">{error}</p>}
      <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={plan.invalid.length>0&&!confirm}>Apply hardware changes</button></footer>
    </form>
  </Modal>;
}
