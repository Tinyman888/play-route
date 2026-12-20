import { useState } from 'react';
import { createPortal } from 'react-dom';
import { physicalPort } from '../domain/hardware';
import { signals, type Endpoint, type Page, type Project } from '../domain/model';
import { Modal } from './primitives';
import './patch-list.css';

function patchCables(page: Page) {
  const devices = new Map(page.devices.map(device => [device.id, {
    name: [device.code, device.name].filter(Boolean).join(' · '),
    ports: new Map(device.ports.map(port => [port.id, port])),
  }]));
  function describe(end: Endpoint) {
    const device = devices.get(end.deviceId);
    const port = device?.ports.get(end.portId);
    if (!device || !port || !physicalPort(port)) return;
    return { device: device.name, port: port.label, connector: port.connector };
  }
  return page.cables.flatMap(cable => {
    const source = describe(cable.from);
    const target = describe(cable.to);
    if (!source || !target) return [];
    const details = {
      cableId: cable.id,
      label: cable.label || cable.name,
      signal: signals[cable.signal]?.name ?? cable.signal,
    };
    return [{ ...details, ends: [
      { end: 'From', local: source, remote: target },
      { end: 'To', local: target, remote: source },
    ] }];
  });
}

function PatchReport({ project, pages }: { project: Project; pages: Page[] }) {
  return <div className="patch-report">
    <header>
      <h2>{project.title}</h2>
      <p>Patch list · Revision {project.revision}</p>
    </header>
    {pages.map(page => {
      const cables = patchCables(page);
      return <section key={page.id}>
        <h3>{page.title} · {cables.length} {cables.length === 1 ? 'cable' : 'cables'}</h3>
        {cables.length === 0 ? <p>No physical cables on this page.</p> : <table aria-label={'Patch list for ' + page.title}>
          <thead><tr>
            <th scope="col">End</th><th scope="col">Device / port</th>
            <th scope="col">Other end</th><th scope="col">Signal</th><th scope="col">Cable</th>
          </tr></thead>
          {cables.map(cable => <tbody key={cable.cableId}>{cable.ends.map(row => <tr key={row.end}>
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
