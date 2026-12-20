import { useMemo, useState } from 'react';
import { cableSchedule, cableScheduleCsv, type CableScheduleRow } from '../domain/cable-schedule';
import type { Page, Project } from '../domain/model';
import { Modal } from './primitives';
import './patch-list.css';

function downloadSchedule(project: Project, rows: readonly CableScheduleRow[]) {
  const blob = new Blob([cableScheduleCsv(project.title, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const slug = project.title.normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '').toLowerCase().slice(0, 70) || 'project';
  const link = document.createElement('a');
  link.href = url;
  link.download = slug + '-cable-schedule-r' + project.revision + '.csv';
  try {
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function CableSchedule({ project, page, close }: { project: Project; page: Page; close: () => void }) {
  const [scope, setScope] = useState('current');
  const [error, setError] = useState(false);
  const rows = useMemo(() => cableSchedule(scope === 'all' ? project.pages : [page]), [scope, project.pages, page]);

  function download() {
    setError(false);
    try {
      downloadSchedule(project, rows);
    } catch {
      setError(true);
    }
  }

  return <Modal title="Cable schedule" close={close}>
    <div className="modal-content">
      <label className="patch-report-scope">Pages
        <select value={scope} onChange={event => { setScope(event.target.value); setError(false); }}>
          <option value="current">Current page</option>
          <option value="all">All pages</option>
        </select>
      </label>
      <p role="status">{rows.length} physical {rows.length === 1 ? 'cable' : 'cables'}</p>
      {rows.length ? <div className="patch-report-preview patch-report" tabIndex={0} role="region" aria-label="Cable schedule preview">
        <table aria-label="Cable schedule">
          <thead><tr>
            {scope === 'all' && <th scope="col">Page</th>}
            <th scope="col">Cable</th><th scope="col">Source</th><th scope="col">Destination</th>
            <th scope="col">Signal</th><th scope="col">Medium</th><th scope="col">Planned length</th>
          </tr></thead>
          <tbody>{rows.map(row => <tr key={row.pageId + ':' + row.cableId}>
            {scope === 'all' && <td>{row.pageTitle}</td>}
            <td>{row.label && <strong>{row.label}</strong>}<small>{row.cableId}</small></td>
            <td>{row.source.device}<small>{row.source.port} · {row.source.connector}</small></td>
            <td>{row.target.device}<small>{row.target.port} · {row.target.connector}</small></td>
            <td>{row.signal}{row.profile && <small>{row.profile}</small>}</td>
            <td>{row.medium ?? '—'}</td>
            <td>{row.lengthMeters === undefined ? '—' : row.lengthMeters + ' m'}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>No physical cables in the selected pages.</p>}
      {error && <p role="alert">Could not download the cable schedule. Try again.</p>}
      <footer className="modal-actions">
        <button className="button primary" onClick={download} disabled={!rows.length}>Download CSV</button>
      </footer>
    </div>
  </Modal>;
}
