import { audioDirections, audioPcTemplate, availableAudioPorts, isRoutingPc, linkedAudioPort, type AudioPcLink, type PcAudioChoices } from './audio-routing';
import { deviceBounds } from './geometry';
import { folded, id, worldPoint, type Device, type Page, type Project } from './model';

export function configureAudioLinks(page: Page, choices: readonly PcAudioChoices[]) {
  const previous = new Map(page.audioRouting?.pcs.map(link => [link.sourceId, link]));
  return choices.filter(choice => choice.input || choice.output).map(choice => {
    const link = previous.get(choice.sourceId);
    const sameChoice = audioDirections.every(direction => {
      const prior = link?.[direction], next = choice[direction];
      return prior?.kind === next?.kind && (prior?.kind !== 'physical' || (next?.kind === 'physical' && prior.portId === next.portId));
    });
    return link && sameChoice ? link : { ...choice, deviceId: link?.deviceId ?? id() };
  });
}
export function syncLinkedAudio(project: Project, validateChange: (page: Page, device: Device) => Page, strict = false): Project {
  const byId = new Map(project.pages.map(page => [page.id, page]));
  const routedSources = new Set<string>();
  let changed = false;
  const pages = project.pages.map(page => {
    const routing = page.audioRouting;
    if (!routing) {
      if (strict && page.devices.some(device => device.templateId === audioPcTemplate)) throw new Error('Linked audio PC must be on an Audio Routing page.');
      return page;
    }
    const source = byId.get(routing.sourcePageId);
    if (!source || source.audioRouting || source === page) throw new Error('Audio Routing needs an existing main diagram.');
    if (routedSources.has(source.id)) throw new Error('Each main diagram can have only one Audio Routing page.');
    routedSources.add(source.id);
    const workstations = new Map(source.devices.filter(isRoutingPc).map(device => [device.id, device]));
    const existing = new Map(page.devices.map(device => [device.id, device]));
    const taken = new Set(project.pages.flatMap(item => item.devices.map(device => folded(device.code))));
    const bounds = deviceBounds(page.devices);
    const linked = new Set<string>();
    const linkedSources = new Set<string>();
    const pcs: AudioPcLink[] = [];
    let next = page;
    let added = 0;
    for (const link of routing.pcs) {
      if (linkedSources.has(link.sourceId) || linked.has(link.deviceId)) throw new Error('A PC can appear only once per audio diagram.');
      linkedSources.add(link.sourceId);
      const original = existing.get(link.deviceId);
      if ((original && original.templateId !== audioPcTemplate) || (strict && !original))
        throw new Error('Invalid linked audio PC.');
      const pc = workstations.get(link.sourceId);
      if (!pc) {
        if (strict) throw new Error('A linked PC is missing from Main Routing.');
        continue;
      }
      if (!link.input && !link.output) throw new Error('Choose at least one audio direction.');
      linked.add(link.deviceId);
      const updated = { ...link };
      const selectedSockets = new Set<string>();
      const ports = audioDirections.flatMap(direction => {
        const selection = link[direction];
        if (!selection) return [];
        const physical = selection.kind === 'physical'
          ? availableAudioPorts(pc, direction).find(port => port.id === selection.portId)
          : undefined;
        if (physical) {
          const socket = physical.exclusive ? 'shared:' + physical.exclusive : 'port:' + physical.id;
          if (selectedSockets.has(socket))
            throw new Error('Choose separate physical sockets for Audio In and Audio Out on ' + pc.name + '.');
          selectedSockets.add(socket);
        }
        const usedInMain = physical && source.cables.some(cable =>
          [cable.from, cable.to].some(end => end.deviceId === pc.id && (end.portId === physical.id ||
            (physical.exclusive && pc.ports.some(port => port.id === end.portId && port.exclusive === physical.exclusive)))));
        if (usedInMain) throw new Error('The selected audio port on ' + pc.name + ' is already cabled in Main Routing.');
        if (selection.kind === 'physical' && !physical) {
          if (strict) throw new Error('A selected PC audio port is no longer available.');
          updated[direction] = { kind: 'planned' };
        }
        const previous = original?.ports.find(port => port.key === 'audio-' + direction);
        return [linkedAudioPort(direction, previous?.id ?? id(), physical, previous)];
      });
      pcs.push(updated);
      if (original) {
        const device = { ...original, name: pc.name, ports };
        if (original.name !== device.name || JSON.stringify(original.ports) !== JSON.stringify(ports)) next = validateChange(next, device);
        continue;
      }
      if (project.pages.some(item => item !== page && item.devices.some(device => device.id === link.deviceId)))
        throw new Error('Audio PC ID is already in use.');
      let code = 'AUD-' + pc.code.slice(0, 24);
      let count = 2;
      while (taken.has(folded(code))) code = 'AUD-' + pc.code.slice(0, 22) + '-' + count++;
      taken.add(folded(code));
      const at = worldPoint({ x: (bounds?.x ?? 0) + (added % 3) * 560, y: (bounds ? bounds.y + bounds.height + 160 : 0) + Math.floor(added / 3) * 360 });
      added++;
      next = { ...next, devices: [...next.devices, { id: link.deviceId, templateId: audioPcTemplate, name: pc.name, code,
        category: 'PC Audio', at, ports, defaultMode: 'full' }] };
    }
    const removed = next.devices.filter(device => device.templateId === audioPcTemplate && !linked.has(device.id));
    if (removed.length) {
      if (strict) throw new Error('An audio PC is missing its Main Routing link.');
      const ids = new Set(removed.map(device => device.id));
      if (next.cables.some(cable => ids.has(cable.from.deviceId) || ids.has(cable.to.deviceId)))
        throw new Error('Disconnect the linked PC cables on Audio Routing before removing that PC.');
      const equipmentGroups = next.equipmentGroups?.flatMap(group => {
        const deviceIds = group.deviceIds.filter(id => !ids.has(id));
        return deviceIds.length >= 2 ? [{ ...group, deviceIds }] : [];
      });
      next = { ...next, devices: next.devices.filter(device => !ids.has(device.id)), equipmentGroups };
    }
    if (next.devices.length > 1000) throw new Error('Audio Routing has reached its device limit.');
    if (pcs.length !== routing.pcs.length || pcs.some((pc, i) => pc.input !== routing.pcs[i]?.input || pc.output !== routing.pcs[i]?.output))
      next = { ...next, audioRouting: { ...routing, pcs } };
    changed ||= next !== page;
    return next;
  });
  if (changed && pages.reduce((total, page) => total + page.devices.length, 0) > 5000)
    throw new Error('This project has reached its device limit.');
  return changed ? { ...project, pages } : project;
}
