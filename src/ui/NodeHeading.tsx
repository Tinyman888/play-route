import { type Device } from '../domain/model';
import { EquipmentIcon } from './primitives';

const categoryIcons: [RegExp,string][]=[
  [/switcher|router/i,'switcher'],[/capture|workstation|software/i,'computer'],[/conver|distribution/i,'converter'],[/record/i,'recorder'],
  [/multiview|monitor|display/i,'display'],[/camera/i,'camera'],[/audio|intercom/i,'audio'],[/network|fiber/i,'network'],[/sync|reference/i,'sync'],[/control/i,'control'],
];
export function NodeHeading({device}:{device:Device}) {
  const profile=device.hardware?.profile;
  const icon=profile?.icon||categoryIcons.find(([pattern])=>pattern.test(device.category))?.[1]||device.category;
  return <><span className="device-icon"><EquipmentIcon size={16} category={icon}/></span>
    <span className="device-head-copy"><span className="device-code">{device.code}</span><strong>{device.name}</strong></span></>;
}
