import { expect, test } from 'vitest';
import { applyCommand, validateLink } from '../src/domain/commands';
import { catalog, newDevice } from '../src/domain/catalog';
import { instantiate, reviseDevice } from '../src/domain/hardware';
import { newProject } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';
import { createWorkstation, workstationProfile } from '../src/domain/workstation';

test('links planned PC ports, syncs names and preserves wires when a real socket is selected', () => {
  let project = newProject();
  const main = project.pages[0]!.id;
  const config = { ...createWorkstation(), name: 'Replay PC' };
  const pc = instantiate(workstationProfile(config), { x: 0, y: 0 }, []);
  project = applyCommand(project, { type: 'add-devices', pageId: main, devices: [pc], mainRouting: true });
  expect(project.pages[0]!.title).toBe('Main Routing');
  project = applyCommand(project, { type: 'create-audio-page', pageId: main });
  const audio = project.pages[1]!.id;
  const update = (input: 'planned' | string = 'planned') => applyCommand(project, {
    type: 'configure-audio-pcs', pageId: audio, choices: [{ sourceId: pc.id,
      input: input === 'planned' ? { kind: 'planned' } : { kind: 'physical', portId: input } }],
  });
  project = update();
  const mirror = project.pages[1]!.devices[0]!;
  const mixer = newDevice(catalog.find(item => item.id === 'mixer')!, { x: -500, y: 0 }, []);
  project = applyCommand(project, { type: 'add-device', pageId: audio, device: mixer });
  const from = { deviceId: mixer.id, portId: mixer.ports.find(port => port.role === 'output')!.id };
  const to = { deviceId: mirror.id, portId: mirror.ports[0]!.id };
  expect(validateLink(project.pages[1]!, from, to)).toMatchObject({ ok: true, provisional: true, choices: ['analog'] });
  project = applyCommand(project, { type: 'connect', pageId: audio, from, to, signal: 'analog' });
  const cable = project.pages[1]!.cables[0]!;
  const withInterface = reviseDevice(pc, workstationProfile({ ...config, audio: {
    id: 'internal-audio', profileId: 'scarlett-2i2-gen3', style: 'integrated',
  } }));
  project = applyCommand(project, { type: 'edit-device', pageId: main, device: { ...withInterface, name: 'Replay Backup' } });
  expect(project.pages[1]!.devices[0]!.name).toBe('Replay Backup');
  const physicalPort = withInterface.ports.find(port => port.connector === 'XLR/TRS combo')!;
  project = update(physicalPort.id);
  const verified = project.pages[1]!;
  expect(verified.devices[0]!.ports[0]).toMatchObject({ id: to.portId, connector: 'XLR/TRS combo' });
  expect(verified.devices[0]!.ports[0]!.label).not.toContain('Planned');
  expect(verified.cables).toEqual([cable]);
  expect(() => applyCommand(project, { type: 'configure-audio-pcs', pageId: audio, choices: [] })).toThrow(/affected Audio Routing cables|Disconnect/);
  expect(() => applyCommand(project, { type: 'remove', pageId: main, kind: 'device', id: pc.id })).toThrow(/Disconnect/);

  const reopened = decodeProject(JSON.parse(JSON.stringify(project)));
  expect(reopened.schemaVersion).toBe(7);
  expect(reopened.pages[1]!.audioRouting).toEqual(verified.audioRouting);
  expect(reopened.pages[1]!.cables).toEqual(verified.cables);
  const unwired = applyCommand(reopened, { type: 'remove-cables', pageId: audio, ids: [cable.id] });
  const removed = applyCommand(unwired, { type: 'remove', pageId: main, kind: 'device', id: pc.id });
  expect(removed.pages[1]!.devices.map(device => device.id)).toEqual([mixer.id]);
  expect(removed.pages[1]!.audioRouting?.pcs).toEqual([]);
});
