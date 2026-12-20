import { expect, test } from 'vitest';
import { cableSchedule, cableScheduleCsv } from '../src/domain/cable-schedule';
import type { Device, Page, Port } from '../src/domain/model';

test('exports physical cables only, quotes annotations and neutralizes spreadsheet formulas', () => {
  const port: Port = {
    id: 'out', label: 'SDI "A"', role: 'output', side: 'right', order: 0,
    connector: 'BNC', capabilities: ['sdihd'], capacity: 1,
  };
  const source: Device = {
    id: 'source', code: 'CAM', name: 'Cámara', templateId: 'test', category: 'camera',
    at: { x: 0, y: 0 }, ports: [port, { ...port, id: 'flow', logical: true }],
  };
  const target: Device = {
    ...source, id: 'target', code: 'SW', name: 'Switcher',
    ports: [{ ...port, id: 'in', label: 'SDI 1', role: 'input', side: 'left' }],
  };
  const cable = {
    id: 'cable-1', from: { deviceId: 'source', portId: 'out' },
    to: { deviceId: 'target', portId: 'in' }, signal: 'sdihd', label: '  =1+2, "test"\nline', lengthMeters: 0,
  };
  const page: Page = {
    id: 'page-1', title: '@Stage', devices: [source, target],
    cables: [cable, { ...cable, id: 'logical', from: { deviceId: 'source', portId: 'flow' } }],
  };
  const rows = cableSchedule([page]);
  expect(rows).toHaveLength(1);
  const csv = cableScheduleCsv('+Live', rows);
  expect(csv).toContain('"\'+Live","\'@Stage","cable-1","\'  =1+2, ""test""\nline"');
  expect(csv).toContain('"CAM · Cámara","SDI ""A""","BNC"');
  expect(csv).toContain('"Coaxial",0,"Planned","",""\r\n');
});
