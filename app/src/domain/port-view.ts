import type { Device, Endpoint } from './model';
import type { DisplayMode } from './hardware';
import { mappingFor, type Mapping } from './mapping';

export const defaultDisplayMode=(device:Device):DisplayMode=>device.hardware?'connected':'full';
export function projectPorts(device:Device,mode:DisplayMode,map:Map<string,Mapping[]>,active:Endpoint|null=null) {
  const counts=new Map(device.ports.map(port=>[port.id,mappingFor(map,device,port).length]));
  const visible=mode==='full'?device.ports.map(port=>port.id):
    mode==='connected'?device.ports.filter(port=>counts.get(port.id)||active?.deviceId===device.id&&active.portId===port.id).map(port=>port.id):[];
  return {mode,visible,counts};
}
