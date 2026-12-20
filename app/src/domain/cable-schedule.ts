import { physicalPort } from './hardware';
import { signals, type Endpoint, type Page } from './model';

export function physicalCables(page: Page) {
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
    const signal = Object.hasOwn(signals, cable.signal) ? signals[cable.signal] : undefined;
    return [{
      cableId: cable.id,
      label: cable.label || cable.name,
      source,
      target,
      signal: signal?.name ?? cable.signal,
      profile: signal?.profile,
      medium: signal?.medium,
      lengthMeters: cable.lengthMeters,
    }];
  });
}

export function cableSchedule(pages: readonly Page[]) {
  return pages.flatMap(page => physicalCables(page).map(cable => ({ ...cable, pageId: page.id, pageTitle: page.title })));
}

export type CableScheduleRow = ReturnType<typeof cableSchedule>[number];

export function csvCell(value: string | number | undefined) {
  if (value === undefined) return '""';
  if (typeof value === 'number') return String(value);
  // Quoting alone does not stop spreadsheets from evaluating a formula.
  const text = /^[\u0000-\u001f\u007f]/u.test(value) || /^[\s\u0000-\u001f\u007f]*[=+@-]/u.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function cableScheduleCsv(projectTitle: string, rows: readonly CableScheduleRow[]) {
  const header = [
    'Project', 'Page', 'Cable ID', 'Label', 'Source device', 'Source port', 'Source connector',
    'Destination device', 'Destination port', 'Destination connector', 'Signal', 'Profile',
    'Medium', 'Length (m)', 'Length basis', 'Cable stock', 'Installation status',
  ];
  const lines = rows.map(row => [
    projectTitle, row.pageTitle, row.cableId, row.label,
    row.source.device, row.source.port, row.source.connector,
    row.target.device, row.target.port, row.target.connector,
    row.signal, row.profile, row.medium, row.lengthMeters,
    row.lengthMeters === undefined ? undefined : 'Planned', undefined, undefined,
  ]);
  return '\uFEFF' + [header, ...lines].map(line => line.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
