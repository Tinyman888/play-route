import { useState } from 'react';
import { portText } from '../domain/hardware';
import type { Device } from '../domain/model';
import { videohubPorts, type CrosspointChange } from '../domain/internal-routing';
import { Modal } from './primitives';

export function VideohubRoutingDialog({device,close,save}: {
  device:Device; close:()=>void; save:(changes:CrosspointChange[])=>void;
}) {
  const assignments = device.internalRouting?.kind === 'crosspoints' ? device.internalRouting.assignments : undefined;
  const [draft,setDraft] = useState(() => new Map(assignments?.map(row => [row.outputKey,row.inputKey])));
  const assigned = new Map(assignments?.map(row => [row.outputKey,row.inputKey]));
  const ports = videohubPorts(device);
  if (!ports) return null;
  const changes = ports.outputs.flatMap(({key}) => {
    const inputKey = draft.get(key);
    return inputKey === assigned.get(key) ? [] : [{outputKey:key,inputKey:inputKey ?? null}];
  });
  return <Modal title="Videohub Routing" close={close}>
    <form className="modal-content signal-routing" onSubmit={event => {
      event.preventDefault();
      if (changes.length) save(changes);
    }}>
      <p><strong>{device.name}</strong> · {device.code}<br/>Planned routing · Live hardware state unknown</p>
      <div className="routing-columns" aria-hidden="true"><span>Output</span><span>Source input</span></div>
      <div className="routing-outputs">
        {ports.outputs.map(output => <label className="field routing-columns" key={output.key}>
          <span>{portText(output)}</span>
          <select value={draft.get(output.key) ?? ''} onChange={event => {
            const inputKey = event.target.value;
            setDraft(current => {
              const next = new Map(current);
              if (inputKey) next.set(output.key,inputKey);
              else next.delete(output.key);
              return next;
            });
          }}>
            <option value="">Unconfigured</option>
            {ports.inputs.map(input => <option key={input.key} value={input.key}>{portText(input)}</option>)}
          </select>
        </label>)}
      </div>
      <footer className="modal-actions">
        <button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary" disabled={!changes.length}>Apply routing</button>
      </footer>
    </form>
  </Modal>;
}
