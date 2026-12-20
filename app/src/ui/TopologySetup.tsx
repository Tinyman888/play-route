import { useState, type FormEvent } from 'react';
import { catalog, newDevice, type Template } from '../domain/catalog';
import { deviceBounds, deviceSize } from '../domain/geometry';
import { instantiate, type HardwareProfile } from '../domain/hardware';
import { deckProfiles, equipmentProfiles } from '../domain/manufacturers';
import { id, type Device, type Page } from '../domain/model';
import { createWorkstation, newCapture, workstationProfile } from '../domain/workstation';
import { Modal } from './primitives';

type PcDraft = { id: string; name: string; cards: string[] };
type GearDraft = { id: string; profileId: string; quantity: number };

const newPc = (index: number): PcDraft => ({ id: id(), name: 'PC ' + index, cards: [] });
const quantity = (value: string, max: number) => Math.min(max, Math.max(0, Number.parseInt(value, 10) || 0));

export function TopologySetup({ page, codes, personal, close, apply }: {
  page: Page; codes: string[]; personal: HardwareProfile[]; close: () => void; apply: (devices: Device[]) => void;
}) {
  const [pcs, setPcs] = useState(() => [newPc(1)]);
  const [gear, setGear] = useState<GearDraft[]>([]);
  const [error, setError] = useState('');
  const profiles: (HardwareProfile | Template)[] = [...equipmentProfiles, ...catalog, ...personal.filter(item => item.kind !== 'workstation')];
  const categories = [...new Set(profiles.map(profile => profile.category))].sort();
  const cardCount = pcs.reduce((total, pc) => total + pc.cards.length, 0);
  const otherCount = gear.reduce((total, item) => total + item.quantity, 0);
  const byId = new Map(profiles.map(profile => [profile.id, profile]));

  function updatePc(pc: PcDraft) {
    setPcs(current => current.map(item => item.id === pc.id ? pc : item));
  }

  function updateGear(item: GearDraft) {
    setGear(current => current.map(row => row.id === item.id ? item : row));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const taken = [...codes];
      const devices: Device[] = [];
      function append(profile: HardwareProfile | Template) {
        const device = 'sockets' in profile ? instantiate(profile, { x: 0, y: 0 }, taken) : newDevice(profile, { x: 0, y: 0 }, taken);
        devices.push(device);
        taken.push(device.code);
      }
      for (const pc of pcs) {
        const setup = createWorkstation();
        setup.name = pc.name;
        setup.cards = pc.cards.map((profileId, index) => ({ ...newCapture(index + 1), profileId }));
        append(workstationProfile(setup));
      }
      for (const item of gear) {
        const profile = byId.get(item.profileId);
        if (!profile || item.quantity < 1) throw new Error('Choose a model and quantity for each equipment entry.');
        for (let i = 0; i < item.quantity; i++) append(profile);
      }
      if (!devices.length) throw new Error('Add at least one PC or device.');
      const bounds = deviceBounds(page.devices);
      const origin = { x: bounds?.x ?? 0, y: bounds ? bounds.y + bounds.height + 220 : 0 };
      for (let first = 0, y = origin.y; first < devices.length; first += 4) {
        const row = devices.slice(first, first + 4);
        let x = origin.x;
        for (const device of row) {
          device.at = { x, y };
          x += deviceSize(device).width + 150;
        }
        y += Math.max(...row.map(device => deviceSize(device).height)) + 170;
      }
      apply(devices);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not add the selected equipment.');
    }
  }

  return <Modal title="Topology Setup" close={close}>
    <form className="modal-content builder setup-form" onSubmit={submit}>
      <div className="setup-head"><div><h3>Workstations</h3><p>Set the PC count to zero for a hardware-only diagram.</p></div>
      <label className="field">PC count
        <input type="number" min={0} max={40} value={pcs.length} onChange={event => {
          const count = quantity(event.target.value, 40);
          setPcs(current => Array.from({ length: count }, (_, index) => current[index] ?? newPc(index + 1)));
        }}/>
      </label></div>
      {pcs.map((pc, index) => <section className="builder-section" key={pc.id} aria-label={'PC ' + (index + 1)}>
        <div className="builder-grid setup-pc">
          <label className="field">PC name<input required maxLength={120} value={pc.name} onChange={event => updatePc({ ...pc, name: event.target.value })}/></label>
          <label className="field">Capture card count<input type="number" min={0} max={12} value={pc.cards.length}
            onChange={event => updatePc({ ...pc, cards: Array.from({ length: quantity(event.target.value, 12) },
              (_, i) => pc.cards[i] ?? '') })}/></label>
        </div>
        {pc.cards.map((card, cardIndex) => <label className="field" key={cardIndex}>Capture card {cardIndex + 1}
          <select required value={card} onChange={event => updatePc({ ...pc, cards: pc.cards.map((entry, i) => i === cardIndex ? event.target.value : entry) })}>
            <option value="">Choose a model</option>
            {deckProfiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
          </select>
        </label>)}
      </section>)}
      <section className="builder-section">
        <h3>Other equipment <button className="button secondary" type="button" onClick={() => setGear(items => [...items, { id: id(), profileId: '', quantity: 1 }])}>Add equipment</button></h3>
        {gear.map(item => <div className="builder-counts setup-gear" key={item.id}>
          <label className="field">Equipment model
            <select required value={item.profileId} onChange={event => updateGear({ ...item, profileId: event.target.value })}>
              <option value="">Choose a model</option>
              {categories.map(category => <optgroup key={category} label={category}>
                {profiles.filter(profile => profile.category === category).map(profile =>
                  <option key={profile.id} value={profile.id}>{profile.name}</option>)}
              </optgroup>)}
            </select>
          </label>
          <label className="field">Quantity<input required type="number" min={1} max={24} value={item.quantity}
            onChange={event => updateGear({ ...item, quantity: quantity(event.target.value, 24) })}/></label>
          <button type="button" className="button secondary" onClick={() => setGear(items => items.filter(row => row.id !== item.id))}>Remove equipment</button>
        </div>)}
      </section>
      {error && <p role="alert">{error}</p>}
      <footer className="modal-actions">
        <span className="setup-summary" role="status">{pcs.length} PCs · {cardCount} cards · {otherCount} other devices</span>
        <button className="button secondary" type="button" onClick={close}>Cancel</button>
        <button className="button primary" type="submit">Add to Main Routing</button>
      </footer>
    </form>
  </Modal>;
}
