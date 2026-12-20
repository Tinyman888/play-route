import { useState } from 'react';
import { csvCell, physicalCables } from '../domain/cable-schedule';
import { audioPcTemplate, plannedAudioConnector } from '../domain/audio-routing';
import type { Page, Project } from '../domain/model';
import { Modal } from './primitives';
import './patch-list.css';

type Item = { category: string; name: string; detail: string; count: number };

export function PackList({ project, page, close }: { project: Project; page: Page; close: () => void }) {
  const [scope, setScope] = useState('all');
  const items = new Map<string, Item>();
  function count(category: string, name: string, detail = '') {
    const key = JSON.stringify([category, name, detail]);
    const previous = items.get(key);
    items.set(key, { category, name, detail, count: (previous?.count ?? 0) + 1 });
  }
  for (const entry of scope === 'all' ? project.pages : [page]) {
    for (const device of entry.devices) {
      if (device.templateId === audioPcTemplate || device.hardware?.kind === 'software') continue;
      const profile = device.hardware?.profile;
      count('Equipment', profile?.kind === 'workstation' ? device.name : profile?.name ?? device.name);
      for (const part of profile?.components ?? []) {
        count('Installed component', part.model, device.name + ' · ' + part.label);
      }
    }
    for (const cable of physicalCables(entry)) {
      const connectors = [cable.source.connector, cable.target.connector].sort();
      const planned = connectors.includes(plannedAudioConnector);
      count(planned ? 'Planned cable' : 'Cable', cable.signal, connectors.join(' / '));
    }
  }
  const rows = [...items.values()].sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  function download() {
    const fields = [['Category', 'Item', 'Detail', 'Quantity'], ...rows.map(row => [row.category, row.name, row.detail, row.count])];
    const blob = new Blob(['\uFEFF' + fields.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'pack-list-r' + project.revision + '.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <Modal title="Pack list" close={close}>
    <div className="modal-content patch-report">
      <label className="patch-report-scope">Pages
        <select value={scope} onChange={event => setScope(event.target.value)}>
          <option value="all">All pages</option><option value="current">Current page</option>
        </select>
      </label>
      {rows.length ? <div className="patch-report-preview" tabIndex={0} role="region" aria-label="Pack list preview">
        <table aria-label="Pack list">
          <thead><tr><th scope="col">Category</th><th scope="col">Item</th><th scope="col">Detail</th><th scope="col">Quantity</th></tr></thead>
          <tbody>{rows.map(row => <tr key={JSON.stringify([row.category, row.name, row.detail])}><td>{row.category}</td>
            <td>{row.name}</td><td>{row.detail}</td><td>{row.count}</td></tr>)}</tbody>
        </table>
      </div> : <p>No equipment or cables in the selected pages.</p>}
      <footer className="modal-actions"><button className="button primary" onClick={download} disabled={!rows.length}>Download CSV</button></footer>
    </div>
  </Modal>;
}
