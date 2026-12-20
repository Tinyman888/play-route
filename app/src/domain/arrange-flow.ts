import { deviceBounds, deviceSize } from './geometry';
import type { Device, Page } from './model';

// Keep feedback loops in a common column. Only forward edges advance a layer.
export function arrangeSignalFlow(page: Page, devices: Device[]) {
  const bounds = deviceBounds(devices);
  if (!bounds) return [];
  const next = new Map(devices.map(device => [device.id, new Set<string>()]));
  const incoming = new Map(devices.map(device => [device.id, 0]));
  for (const { from, to } of page.cables) {
    const outputs = next.get(from.deviceId);
    if (!outputs || !incoming.has(to.deviceId) || from.deviceId === to.deviceId || outputs.has(to.deviceId)) continue;
    outputs.add(to.deviceId);
    incoming.set(to.deviceId, incoming.get(to.deviceId)! + 1);
  }
  const queue = devices.filter(device => !incoming.get(device.id)).map(device => device.id);
  const depth = new Map<string, number>();
  for (const source of queue) {
    for (const target of next.get(source)!) {
      depth.set(target, Math.max(depth.get(target) ?? 0, (depth.get(source) ?? 0) + 1));
      const count = incoming.get(target)! - 1;
      incoming.set(target, count);
      if (!count) queue.push(target);
    }
  }
  const columns = new Map<number, Device[]>();
  const rows = Math.max(3, Math.ceil(Math.sqrt(devices.length)));
  const spare = Math.max(0, ...depth.values()) + 1;
  let isolated = 0;
  for (const device of devices) {
    const layer = depth.get(device.id) ?? (next.get(device.id)!.size ? 0 : spare + Math.floor(isolated++ / rows));
    const column = columns.get(layer) ?? [];
    column.push(device);
    columns.set(layer, column);
  }
  let x = bounds.x;
  return [...columns].sort(([a], [b]) => a - b).flatMap(([, column]) => {
    const sizes = column.map(deviceSize);
    const height = sizes.reduce((sum, size) => sum + size.height + 88, 0) - 88;
    let y = Math.round(bounds.y + (bounds.height - height) / 2);
    const positions = column.map((device, index) => {
      const at = { x, y };
      y += sizes[index]!.height + 88;
      return { id: device.id, at };
    });
    x += Math.max(...sizes.map(size => size.width)) + 192;
    return positions;
  });
}
