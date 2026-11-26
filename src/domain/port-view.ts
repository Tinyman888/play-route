import type { Device, Endpoint, Port, Side } from './model';
import type { DisplayMode } from './hardware';
import type { Mapping } from './mapping';
import { mappingFor } from './mapping';

export type PortView = { mode: DisplayMode; page: number; mapped: boolean };
export const defaultPortView: PortView = { mode:'connected', page:0, mapped:true };
const sides:Side[]=['left','right','top','bottom'];
const pageSize=8;

function sections(device:Device, view:PortView, map:Map<string,Mapping[]>) {
  const shown=view.mode==='compact'?[]:view.mode==='connected'?device.ports.filter(port=>mappingFor(map,device,port).length):device.ports;
  return sides.map(side=>shown.filter(port=>port.side===side).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)));
}
export function portPage(device:Device, port:Port, map:Map<string,Mapping[]>, view:PortView) {
  const index=sections(device,view,map).find(row=>row.some(p=>p.id===port.id))?.findIndex(p=>p.id===port.id)??0;
  return Math.floor(index/pageSize);
}
export function pageCount(device:Device, view:PortView, map:Map<string,Mapping[]>) {
  return Math.max(1,...sections(device,view,map).map(row=>Math.ceil(row.length/pageSize)));
}
export function projectPorts(device:Device, view:PortView, map:Map<string,Mapping[]>, active:Endpoint|null) {
  const rows=sections(device,view,map);
  const page=Math.min(view.page,pageCount(device,view,map)-1);
  const visible=rows.flatMap(group=>group.slice(page*pageSize,(page+1)*pageSize).map(port=>port.id));
  if(active?.deviceId===device.id&&!visible.includes(active.portId)) visible.push(active.portId);
  return { mode:view.mode, mapped:view.mapped, visible };
}
