import { describe, expect, it } from 'vitest';
import { catalog, newDevice } from '../src/domain/catalog';
import { applyCommand, reachable, validateLink } from '../src/domain/commands';
import { deviceSize, fitView, getWires, portAnchor, projectPoint, unprojectPoint, zoomAt } from '../src/domain/geometry';
import { type Device, type Endpoint, type Page, type Port, type Side, newPage, newProject } from '../src/domain/model';
import { decodeProject, demoProject } from '../src/domain/portable';
import v1 from '../src/domain/multicamera.fixture.json';

const make = (kind: string, at = { x: 0, y: 0 }) => newDevice(catalog.find(t => t.id === kind)!, at, []);
const endpoint = (device: Device, i = 0): Endpoint => ({ deviceId: device.id, portId: device.ports[i]!.id });
const onPage = (...devices: Device[]): Page => ({ ...newPage(), devices });

describe('local project commands', () => {
  it('adds one clean page, and rejects title limits without mutating old revisions', () => {
    const original = newProject();
    expect(original.pages).toHaveLength(1);
    expect(original.pages[0]!.devices).toEqual([]);
    const name = '界'.repeat(120);
    const renamed = applyCommand(original, { type: 'rename', title: name });
    expect(renamed.title).toBe(name);
    expect(renamed.revision).toBe(1);
    expect(() => applyCommand(renamed, { type: 'rename', title: name + '界' })).toThrow(/120/);
    expect(applyCommand(renamed, { type: 'rename', title: name })).toBe(renamed);
    const pages = applyCommand(renamed, { type: 'add-page' });
    expect(pages.pages.map(p => p.title)).toEqual(['Page 1', 'Page 2']);
    expect(original.revision).toBe(0);
  });
  it('moves to negative world coordinates and retains stable IDs and attached wire endpoints', () => {
    const demo = demoProject();
    const before = demo.pages[0]!, device = before.devices[0]!, cable = before.cables[0]!;
    const after = applyCommand(demo, { type: 'move', pageId: before.id, deviceId: device.id, at: { x: -320.1234, y: -105.25 } });
    expect(after.revision).toBe(1);
    expect(after.pages[0]!.cables[0]).toEqual(cable);
    const moved = after.pages[0]!.devices[0]!;
    expect(moved.at).toEqual({ x: -320.1234, y: -105.25 });
    expect(getWires(after.pages[0]!.devices, after.pages[0]!.cables)[0]!.points[0]).toEqual(portAnchor(moved, moved.ports[0]!));
  });
  it('removes a device and the matching cables in one command', () => {
    const d = demoProject();
    const p = d.pages[0]!;
    const removed = applyCommand(d, { type: 'remove', pageId: p.id, kind: 'device', id: p.devices[0]!.id });
    expect(removed.pages[0]!.devices).toHaveLength(5);
    expect(removed.pages[0]!.cables).toHaveLength(4);
    expect(removed.revision).toBe(1);
  });
});

describe('typed port validation', () => {
  const hdmi = make('hdmi-source'), display = make('hdmi-monitor'), cam = make('camera'), monitor = make('monitor'), cv = make('converter'), sw = make('switcher');
  const page = onPage(hdmi, display, cam, monitor, cv, sw);
  it.each([
    ['HDMI directly to SDI', endpoint(hdmi), endpoint(monitor), 'connector'],
    ['SDI output to output', endpoint(cam), endpoint(cv, 1), 'direction'],
    ['SDI input to input', endpoint(monitor), endpoint(sw), 'direction'],
    ['self endpoint', endpoint(cam), endpoint(cam), 'same-port'],
    ['unconfirmed loopback', endpoint(sw, 3), endpoint(sw), 'loopback'],
  ])('%s reports the correct reason', (_name, from, to, expected) => {
    expect(validateLink(page, from, to)).toMatchObject({ ok: false, code: expected });
  });
  it('accepts common rates, a legal adapter path and a confirmed loopback', () => {
    expect(validateLink(page, endpoint(cam), endpoint(monitor))).toMatchObject({ ok: true, choices: ['sdi3g'] });
    expect(validateLink(page, endpoint(hdmi), endpoint(cv))).toMatchObject({ ok: true, choices: ['hdmi'] });
    expect(validateLink(page, endpoint(cv, 1), endpoint(monitor))).toMatchObject({ ok: true, choices: ['sdi3g'] });
    expect(validateLink(page, endpoint(sw, 3), endpoint(sw), true)).toMatchObject({ ok: true, cycle: true });
  });
  it('rejects common BNC with incompatible reference and handles unknown profile explicitly', () => {
    const ref = make('sync');
    const unknown = { ...cam, ports: [{ ...cam.ports[0]!, capabilities: ['unknown'] }] };
    expect(validateLink(onPage(ref, monitor), endpoint(ref), endpoint(monitor))).toMatchObject({ ok: false, code: 'profile' });
    expect(validateLink(onPage(unknown, monitor), endpoint(unknown), endpoint(monitor))).toMatchObject({ ok: true, choices: ['unknown'], provisional: true });
  });
  it('enforces socket occupancy and detects cycles without unbounded traversal', () => {
    const taken = { ...page, cables: [{ id: 'a', signal: 'sdi3g', from: endpoint(cam), to: endpoint(monitor) }] };
    expect(validateLink(taken, endpoint(cam), endpoint(monitor))).toMatchObject({ code: 'duplicate' });
    expect(validateLink(taken, endpoint(cv, 1), endpoint(monitor))).toMatchObject({ code: 'capacity' });
    const [a, b, c] = [make('switcher'), make('switcher'), make('switcher')] as const;
    const loopPage = { ...onPage(a, b, c), cables: [
      { id: 'a', signal: 'sdi3g', from: endpoint(a, 3), to: endpoint(b) },
      { id: 'b', signal: 'sdi3g', from: endpoint(b, 3), to: endpoint(c) },
    ] };
    expect(validateLink(loopPage, endpoint(c, 3), endpoint(a))).toMatchObject({ ok: true, cycle: true });
    expect(reachable({ ...loopPage, cables: [...loopPage.cables, { id: 'c', signal: 'sdi3g', from: endpoint(c, 3), to: endpoint(a) }] }, a.id, 'absent')).toBe(false);
  });
});

describe('scene coordinates', () => {
  it('uses outward anchors on all sides with off-grid coordinates', () => {
    const sides: Side[] = ['top', 'right', 'bottom', 'left'];
    const device = make('camera', { x: -129.1234, y: 104.618 });
    device.ports = sides.map((side, order): Port => ({ ...device.ports[0]!, side, id: side, order }));
    const { width, height } = deviceSize(device), points = device.ports.map(p => portAnchor(device, p));
    expect(points[0]!.y).toBe(device.at.y);
    expect(points[1]!.x).toBe(device.at.x + width);
    expect(points[2]!.y).toBe(device.at.y + height);
    expect(points[3]!.x).toBe(device.at.x);
  });
  it.each([.1, 1, 4])('is invertible at zoom %f and holds cursor focus', zoom => {
    const view = { x: 193.72, y: -28.23, zoom };
    for (let i = 0; i < 200; i++) {
      const point = { x: Math.sin(i) * 13000, y: Math.cos(i) * 5500 };
      const mapped = projectPoint(view, point), inverse = unprojectPoint(view, mapped);
      expect(inverse.x).toBeCloseTo(point.x, 8);
      expect(inverse.y).toBeCloseTo(point.y, 8);
    }
    const cursor = { x: 500.35, y: 387.5 };
    const anchor = unprojectPoint(view, cursor);
    const same = projectPoint(zoomAt(view, zoom * 1.2, cursor), anchor);
    expect(same.x).toBeCloseTo(cursor.x, 8);
    expect(same.y).toBeCloseTo(cursor.y, 8);
  });
  it('fits the diagram including cable geometry in the visible world', () => {
    const { devices, cables } = demoProject().pages[0]!;
    const wires = getWires(devices, cables);
    const view = fitView(devices, wires, { width: 900, height: 650 });
    for (const route of wires) for (const point of route.points) {
      const p = projectPoint(view, point);
      expect(p.x).toBeGreaterThan(47); expect(p.x).toBeLessThan(854);
      expect(p.y).toBeGreaterThan(47); expect(p.y).toBeLessThan(603);
    }
  });
});

describe('project files', () => {
  it('migrates Phase 1 v1 and round-trips the M1 project without changing graph IDs', () => {
    const page = decodeProject(v1).pages[0]!;
    expect(page.devices).toHaveLength(6); expect(page.cables).toHaveLength(5);
    const demo = demoProject();
    expect(decodeProject(JSON.parse(JSON.stringify(demo)))).toEqual(demo);
  });
  it('rejects unsupported versions and dangling cable endpoints', () => {
    expect(() => decodeProject({ schemaVersion: 9 })).toThrow(/version/);
    const demo = demoProject(); demo.pages[0]!.cables[0]!.from.portId = 'missing';
    expect(() => decodeProject(demo)).toThrow(/missing/);
  });
});
