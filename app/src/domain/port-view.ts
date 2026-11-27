import type { Device, Endpoint } from './model';
import type { DisplayMode } from './hardware';
import { mappingFor, type Mapping } from './mapping';

export const defaultDisplayMode=(device:Device):DisplayMode=>device.defaultMode??(device.hardware?'connected':'full');
export function projectPorts(device:Device,mode:DisplayMode,map:Map<string,Mapping[]>,active:Endpoint|null=null,scale=1,reveal?:ReadonlySet<string>) {
  const counts = new Map<string,number>();
  const mappings = new Map<string,Mapping[]>();
  for (const port of device.ports) {
    const links = mappingFor(map,device,port);
    if (links.length) { counts.set(port.id,links.length); mappings.set(port.id,links); }
  }
  if(mode==='compact'&&reveal?.size)mode='connected';
  const visible=mode==='full'?device.ports.map(port=>port.id):
    mode==='connected'?device.ports.filter(port=>counts.get(port.id)||reveal?.has(port.id)||active?.deviceId===device.id&&active.portId===port.id).map(port=>port.id):[];
  return {mode,visible,counts,mappings,scale};
}
