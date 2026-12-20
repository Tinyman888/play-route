import { useState } from 'react';
import { createPortal } from 'react-dom';
import { physicalCables } from '../domain/cable-schedule';
import type { Page, Project } from '../domain/model';
import { Modal } from './primitives';
import './patch-list.css';

function PatchReport({ project, pages }: { project: Project; pages: Page[] }) {
  return <div className="patch-report">
    <header>
      <h2>{project.title}</h2>
      <p>Patch list · Revision {project.revision}</p>
    </header>
    {pages.map(page => {
      const cables = physicalCables(page);
      return <section key={page.id}>
        <h3>{page.title} · {cables.length} {cables.length === 1 ? 'cable' : 'cables'}</h3>
        {cables.length === 0 ? <p>No physical cables on this page.</p> : <table aria-label={'Patch list for ' + page.title}>
          <thead><tr>
            <th scope="col">End</th><th scope="col">Device / port</th>
            <th scope="col">Other end</th><th scope="col">Signal</th><th scope="col">Cable</th>
          </tr></thead>
          {cables.map(cable => <tbody key={cable.cableId}>{[
            { end: 'From', local: cable.source, remote: cable.target },
            { end: 'To', local: cable.target, remote: cable.source },
          ].map(row => <tr key={row.end}>
            <td>{row.end}</td>
            <td>{row.local.device}<small>{row.local.port} · {row.local.connector}</small></td>
            <td>{row.remote.device}<small>{row.remote.port} · {row.remote.connector}</small></td>
            <td>{cable.signal}</td>
            <td>{cable.label && <strong>{cable.label}</strong>}<small>{cable.cableId}</small></td>
          </tr>)}</tbody>)}
        </table>}
      </section>;
    })}
  </div>;
}

export function PatchList({ project, page, close }: { project: Project; page: Page; close: () => void }) {
  const [scope, setScope] = useState('current');
  const pages = scope === 'all' ? project.pages : [page];
  const report = <PatchReport project={project} pages={pages}/>;
  return <Modal title="Patch list" close={close}>
    <div className="modal-content">
      <label className="patch-report-scope">Pages
        <select value={scope} onChange={event => setScope(event.target.value)}>
          <option value="current">Current page</option>
          <option value="all">All pages</option>
        </select>
      </label>
      <div className="patch-report-preview">{report}</div>
      <footer className="modal-actions">
        <button className="button primary" onClick={() => window.print()}>Print / Save as PDF</button>
      </footer>
    </div>
    {createPortal(<div className="patch-report-paper">{report}</div>, document.body)}
  </Modal>;
}
