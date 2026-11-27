import { expect,it } from 'vitest';
import { applyCommand,planDeviceChange } from '../src/domain/commands';
import { configureDeckDevice,createWorkstation,newCapture,workstationProfile } from '../src/domain/workstation';
import { deckGroups,deckLogicalChannel } from '../src/domain/decklink-mode';
import { instantiate } from '../src/domain/hardware';
import { catalog,newDevice } from '../src/domain/catalog';
import { newProject } from '../src/domain/model';
import { patchLayout } from '../src/domain/patch-layout';
import { projectPorts } from '../src/domain/port-view';
import { decodeProject } from '../src/domain/portable';

it('uses verified channel order and leaves physical positions unchanged during direction changes',()=>{
  expect([1,2,3,4].map(i=>deckLogicalChannel('decklink-duo-2','sdi-'+i,'independent'))).toEqual([1,3,2,4]);
  expect([1,2,3,4,5,6,7,8].map(i=>deckLogicalChannel('decklink-quad-2','sdi-'+i,'independent'))).toEqual([1,5,2,6,3,7,4,8]);
  expect(deckLogicalChannel('decklink-duo-2-mini','sdi-1','independent')).toBeUndefined();
  const config=createWorkstation(),card=newCapture();config.cards=[card];
  const initial=instantiate(workstationProfile(config),{x:10,y:10},[]);
  const changed=configureDeckDevice(initial,card.id,'independent',{'sdi-2':'output'});
  const a=deckGroups(initial)[0]!,b=deckGroups(changed)[0]!;
  expect(a.ports.map(({port,key,position})=>[port.id,key,position])).toEqual(b.ports.map(({port,key,position})=>[port.id,key,position]));
  const rows=patchLayout({...changed,projection:projectPorts(changed,'full',new Map())})!;
  const at=b.ports.map(({port})=>rows.anchors.get(port.id)!.y);
  expect(at).toEqual([...at].sort((x,y)=>x-y));
  expect(rows.anchors.get(b.ports[2]!.port.id)?.x).toBe(rows.width);
});

it('counts a real direction change once even if stored port fields deserialize in a different order',()=>{
  const config=createWorkstation(),card=newCapture();
  config.cards=[card,{...newCapture(2),profileId:'decklink-mini-monitor-4k'}];
  const initial=instantiate(workstationProfile(config),{x:10,y:10},[]);
  const page=newProject().pages[0]!;
  page.devices.push({...initial,ports:initial.ports.map(port=>
    Object.fromEntries(Object.entries(port).reverse()) as typeof port)});
  const updated=configureDeckDevice(page.devices[0]!,card.id,'independent',{'sdi-1':'output'});
  expect(planDeviceChange(page,updated).changed.map(port=>port.label)).toEqual(['DeckLink 1 · SDI 01 IN']);
});

it('requires explicit disconnect and retains other ports and metadata after a verified paired change',()=>{
  const config=createWorkstation(),card={...newCapture(),modes:{'sdi-1':'output' as const,'sdi-2':'output' as const}};
  config.cards=[card];
  const initial=instantiate(workstationProfile(config),{x:10,y:10},[]);
  const monitor=newDevice(catalog.find(item=>item.id==='monitor')!,{x:750,y:120},[]);
  const source=deckGroups(initial)[0]!.ports.find(item=>item.key==='sdi-1')!.port;
  source.signalLabel='CAMERA ISO';source.alias='Position one';source.notes='Original socket note';
  const project=newProject(),page=project.pages[0]!;
  page.devices.push(initial,monitor);
  const cable={id:'attached',from:{deviceId:initial.id,portId:source.id},to:{deviceId:monitor.id,portId:monitor.ports[0]!.id},signal:'sdi3g',label:'Patch 01',color:'#8271db'};
  page.cables.push(cable);
  const changed=configureDeckDevice(initial,card.id,'paired',{});
  expect(planDeviceChange(page,changed).invalid.map(item=>item.cable.id)).toEqual(['attached']);
  const command={type:'edit-device' as const,pageId:page.id,device:changed};
  expect(()=>applyCommand(project,command)).toThrow(/resolve/);
  expect(page.cables).toEqual([cable]);
  const result=applyCommand(project,{...command,confirmedDisconnect:[cable.id]});
  const reopened=decodeProject(JSON.parse(JSON.stringify(result))).pages[0]!.devices[0]!;
  const updated=deckGroups(reopened)[0]!;
  expect(updated.mode).toBe('paired');
  expect(updated.ports[1]?.port).toMatchObject({id:source.id,alias:'Position one',notes:'Original socket note',signalLabel:'CAMERA ISO',role:'input'});
  expect(updated.ports.slice(1).map(entry=>entry.logical)).toEqual([1,1,2,2]);
  expect(()=>configureDeckDevice(initial,card.id,'paired',{'sdi-1':'output'})).toThrow(/does not support/);
});
