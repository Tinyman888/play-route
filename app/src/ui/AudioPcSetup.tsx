import { useState, type FormEvent } from 'react';
import { audioDirectionLabel, audioDirections, availableAudioPorts, isRoutingPc, type AudioDirection, type AudioPortChoice, type PcAudioChoices } from '../domain/audio-routing';
import type { Page } from '../domain/model';
import { Modal } from './primitives';

export function AudioPcSetup({ page, main, close, apply }: {
  page: Page; main: Page; close: () => void; apply: (choices: PcAudioChoices[]) => void;
}) {
  const pcs = main.devices.filter(isRoutingPc);
  const [choices, setChoices] = useState(() => new Map<string, PcAudioChoices>(
    page.audioRouting?.pcs.map(({ sourceId, input, output }) => [sourceId, { sourceId, input, output }]),
  ));
  const [error, setError] = useState('');

  function setDirection(sourceId: string, direction: AudioDirection, choice?: AudioPortChoice) {
    setChoices(current => new Map(current).set(sourceId, { ...current.get(sourceId), sourceId, [direction]: choice }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      apply(pcs.flatMap(pc => {
        const choice = choices.get(pc.id);
        return choice ? [choice] : [];
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the PC audio ports.');
    }
  }

  return <Modal title="PC Audio I/O" close={close}>
    <form className="modal-content builder" onSubmit={submit}>
      <p>PCs sync from <strong>{main.title}</strong>. Choose inputs and outputs below. You can wire Planned ports now and assign hardware later.</p>
      {pcs.length === 0 && <p>No PCs yet. Add one in Topology Setup or the Workstation Builder.</p>}
      {pcs.map(pc => <section key={pc.id} className="builder-section" aria-label={pc.name + ' · ' + pc.code}>
        <h3>{pc.name} <span>{pc.code}</span></h3>
        {audioDirections.some(direction => choices.get(pc.id)?.[direction]?.kind === 'planned') &&
          <div className="planned-note">Planned · Configure hardware on {main.title} to add real sockets.</div>}
        <div className="builder-grid">
          {audioDirections.map(direction => {
            const label = audioDirectionLabel[direction];
            const selection = choices.get(pc.id)?.[direction];
            return <div key={direction}>
              <label className="motion-toggle">{label}
                <input type="checkbox" checked={!!selection}
                  onChange={event => setDirection(pc.id, direction, event.target.checked ? { kind: 'planned' } : undefined)}/>
              </label>
              {selection && <label className="field">{label} port
                <select value={selection.kind === 'physical' ? selection.portId : ''} onChange={event => setDirection(pc.id, direction,
                  event.target.value ? { kind: 'physical', portId: event.target.value } : { kind: 'planned' })}>
                  <option value="">Planned · Generic audio port</option>
                  {availableAudioPorts(pc, direction).map(port => <option key={port.id} value={port.id}>{port.label} · {port.connector}</option>)}
                </select>
              </label>}
            </div>;
          })}
        </div>
      </section>)}
      {error && <p role="alert">{error}</p>}
      <footer className="modal-actions">
        <button className="button secondary" type="button" onClick={close}>Cancel</button>
        <button className="button primary" type="submit">Apply audio I/O</button>
      </footer>
    </form>
  </Modal>;
}
