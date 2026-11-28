import { useState } from 'react';
import { portText } from '../domain/hardware';
import { atemPorts } from '../domain/internal-routing';
import type { AtemRouting, AtemSource, Device } from '../domain/model';
import { Modal } from './primitives';

const sourceKey = (source: AtemSource) => source.kind === 'bus' ? source.busKey : source.inputKey;

export function AtemRoutingDialog({device,close,save}: {
  device:Device; close:()=>void; save:(routing:AtemRouting)=>void;
}) {
  const current = device.internalRouting?.kind === 'atem' ? device.internalRouting : undefined;
  const [section,setSection] = useState<'buses'|'outputs'>('buses');
  const [buses,setBuses] = useState(() => new Map(current?.buses.map(row => [row.busKey,row.inputKey])));
  const [outputs,setOutputs] = useState(() => new Map(current?.outputs.map(row => [row.outputKey,sourceKey(row.source)])));
  const ports = atemPorts(device);
  if (!ports) return null;

  const changed = buses.size !== (current?.buses.length ?? 0) || outputs.size !== (current?.outputs.length ?? 0) ||
    current?.buses.some(row => buses.get(row.busKey) !== row.inputKey) ||
    current?.outputs.some(row => outputs.get(row.outputKey) !== sourceKey(row.source));
  const rows = section === 'buses' ? ports.buses : ports.outputs.map(port => ({key:port.key,label:portText(port)}));
  const values = section === 'buses' ? buses : outputs;
  const setValues = section === 'buses' ? setBuses : setOutputs;
  const inputOptions = ports.inputs.map(input => <option key={input.key} value={input.key}>{portText(input)}</option>);
  const busOptions = ports.buses.map(bus => <option key={bus.key} value={bus.key}>{bus.label}</option>);
  const busKeys = new Set(ports.buses.map(bus => bus.key));

  return <Modal title="ATEM Routing" close={close}>
    <form className="modal-content signal-routing" onSubmit={event => {
      event.preventDefault();
      if (!changed) return;
      save({
        kind:'atem',
        buses:Array.from(buses,([busKey,inputKey]) => ({busKey,inputKey})),
        outputs:Array.from(outputs,([outputKey,key]) => ({
          outputKey,source:busKeys.has(key) ? {kind:'bus',busKey:key} : {kind:'input',inputKey:key},
        })),
      });
    }}>
      <p><strong>{device.name}</strong> · {device.code}<br/>Planned routing · Live hardware state unknown</p>
      <div className="port-view-selectors" role="group" aria-label="Routing section">
        <button type="button" aria-pressed={section === 'buses'} onClick={() => setSection('buses')}>M/E sources</button>
        <button type="button" aria-pressed={section === 'outputs'} onClick={() => setSection('outputs')}>AUX outputs</button>
      </div>
      <p className="atem-routing-note">M/E selections identify the chosen input. Program and Preview composition is unknown.</p>
      <div className="routing-columns" aria-hidden="true"><span>{section === 'buses' ? 'M/E bus' : 'SDI output'}</span><span>Source</span></div>
      <div className="routing-outputs">
        {rows.map(row => <label className="field routing-columns" key={row.key}>
          <span>{row.label}</span>
          <select value={values.get(row.key) ?? ''} onChange={event => {
            const source = event.target.value;
            setValues(previous => {
              const next = new Map(previous);
              if (source) next.set(row.key,source);
              else next.delete(row.key);
              return next;
            });
          }}>
            <option value="">Unconfigured</option>
            {section === 'buses' ? inputOptions : <>
              <optgroup label="SDI inputs">{inputOptions}</optgroup>
              <optgroup label="M/E buses">{busOptions}</optgroup>
            </>}
          </select>
        </label>)}
      </div>
      <footer className="modal-actions">
        <button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary" disabled={!changed}>Apply routing</button>
      </footer>
    </form>
  </Modal>;
}
