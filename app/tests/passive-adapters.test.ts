import { expect,it } from 'vitest';
import { applyCommand, validateLink, withoutCables } from '../src/domain/commands';
import { assessConversion, assessFiber, planChain } from '../src/domain/conversion';
import { deckBreakoutProfile } from '../src/domain/decklink-breakout';
import { instantiate } from '../src/domain/hardware';
import { endpointPort, newProject, type Cable, type Device, type Port } from '../src/domain/model';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { connectorName, plannedAdaptation } from '../src/domain/passive-adapters';
import { decodeProject } from '../src/domain/portable';
import { createWorkstation, newCapture, workstationProfile } from '../src/domain/workstation';

function bench(from='Mini-DIN SDI',to='BNC',rate='sdi3g',format:Port['format']='1080p60'){
  const project=newProject(),page=project.pages[0]!;
  const equipment=(id:string,connector:string,role:Port['role'],x:number):Device=>({
    id,at:{x,y:0},code:id.toUpperCase(),name:id,category:'Test',templateId:'test',ports:[{
      id:id+'-port',label:'VIDEO',role,side:role==='output'?'right':'left',connector,capacity:1,order:0,capabilities:[rate],format,
    }],
  });
  const a=equipment('source',from,'output',0),b=equipment('target',to,'input',1500);
  page.devices.push(a,b);
  const source=a.ports[0]!,target=b.ports[0]!;
  const cable:Cable={id:'original',from:{deviceId:a.id,portId:source.id},to:{deviceId:b.id,portId:target.id},signal:rate,color:'#7799dd',label:'TEST'};
  return {project,page,source,target,cable,validate:()=>validateLink(page,cable.from,cable.to)};
}

it('classifies passive coax in both directions and separates use from connector spelling',()=>{
  expect(bench().validate()).toMatchObject({ok:true,choices:['sdi3g'],adapter:{label:'DIN → BNC',spec:{impedance:75}}});
  expect(bench('BNC','Mini-DIN SDI').validate()).toMatchObject({ok:true,adapter:{label:'BNC → DIN'}});
  expect(bench('Mini BNC','BNC').validate()).toMatchObject({ok:true,adapter:{label:'Mini BNC → BNC'}});
  expect(bench('DIN 1.0/2.3','Mini-DIN SDI').validate()).not.toHaveProperty('adapter');
  expect(bench('BNC','BNC').validate()).not.toHaveProperty('adapter');
  expect(bench('Micro BNC','BNC').validate()).toMatchObject({ok:false,code:'connector'});
  expect(bench('Mini BNC','Mini-DIN SDI').validate()).toMatchObject({ok:false,code:'connector'});
  expect(connectorName('constructor')).toBe('constructor');
});
it('respects rate, direction, declared format, occupied ports and optical interfaces',()=>{
  expect(bench('DIN 1.0/2.3','BNC','sdi12g','2160p60').validate()).toMatchObject({ok:false,code:'format'});
  expect(bench('DIN 1.0/2.3','BNC','optical3g').validate()).toMatchObject({ok:false,code:'optical'});
  const lab=bench();lab.target.role='output';expect(lab.validate()).toMatchObject({ok:false,code:'direction'});
  lab.target.role='input';lab.target.format='1080p30';expect(lab.validate()).toMatchObject({ok:false,code:'format'});
  lab.target.format='1080p60';lab.page.cables.push(lab.cable);expect(lab.validate()).toMatchObject({ok:false,code:'duplicate'});
  const hdmi=bench('HDMI','HDMI Type C','hdmi');hdmi.source.format=undefined;hdmi.target.format=undefined;
  expect(hdmi.validate()).toMatchObject({ok:true,conditional:true,adapter:{label:'HDMI → Mini HDMI'}});
  expect(bench('Micro HDMI','HDMI','hdmi','2160p60').validate()).toMatchObject({ok:false,code:'format'});
});

it('validates active and fiber insertion through the same command path',()=>{
  const active=bench('Mini-DIN SDI','HDMI');active.target.capabilities=['hdmi'];
  const assist=assessConversion(active.page,active.cable.from,active.cable.to);
  const option=assist.options.find(item=>item.id==='micro-converter-sdi-hdmi-3g')??assist.options[0]!;
  expect(option.adaptations).toEqual(['DIN → BNC']);
  const chain=planChain(active.page,active.page.devices,['SOURCE','TARGET'],assist,option,1);
  expect(chain).toBeTruthy();
  const converted=applyCommand(active.project,chain!.command).pages[0]!;
  expect(converted.devices).toHaveLength(3);
  expect(converted.cables).toHaveLength(2);
  const fiber=bench();fiber.page.cables.push(fiber.cable);
  const link=assessFiber(fiber.page,fiber.cable),selected=link.options[0]!;
  expect(selected.adaptations).toEqual(['DIN → BNC']);
  const flow=planChain(fiber.page,fiber.page.devices,['SOURCE','TARGET'],link,selected,1,200);
  const changed=applyCommand(fiber.project,flow!.command).pages[0]!;
  expect(changed.devices).toHaveLength(4);
  expect(changed.cables.map(cable=>cable.signal)).toEqual(['sdi3g','optical3g','sdi3g']);
  expect(changed.cables[0]).toMatchObject({id:'original',label:'TEST',color:'#7799dd'});
  expect(changed.cables[1]?.lengthMeters).toBe(200);
});
it('reconstructs adaptation after export and exposes only installed breakout sockets',()=>{
  const lab=bench();
  const edited=applyCommand(lab.project,{type:'connect',pageId:lab.page.id,from:lab.cable.from,to:lab.cable.to,signal:'sdi3g'});
  const loaded=decodeProject(JSON.parse(JSON.stringify(edited))).pages[0]!;
  const cable=loaded.cables[0]!;
  expect(validateLink(withoutCables(loaded,[cable.id]),cable.from,cable.to)).toMatchObject({ok:true,adapter:{label:'DIN → BNC'}});
  expect(plannedAdaptation(loaded.devices[0]!.ports[0],loaded.devices[1]!.ports[0],cable.signal,'1080p60')?.label).toBe('DIN → BNC');

  const recorder=manufacturerProfiles.find(profile=>profile.id==='decklink-micro-recorder')!;
  const sdiMicro=manufacturerProfiles.find(profile=>profile.id==='decklink-sdi-micro')!;
  const studio=manufacturerProfiles.find(profile=>profile.id==='decklink-studio-2')!;
  expect(recorder.sockets.every(port=>port.informational)).toBe(true);
  expect(studio.sockets.find(port=>/breakout/i.test(port.label))?.informational).toBe(true);
  const withSdi=deckBreakoutProfile(recorder,'sdi'),withHdmi=deckBreakoutProfile(withSdi,'hdmi');
  expect(withSdi.sockets.filter(port=>!port.informational).map(port=>[port.connector,port.role])).toEqual([['BNC','input']]);
  expect(withHdmi.sockets.filter(port=>!port.informational).map(port=>[port.connector,port.role])).toEqual([['HDMI','input']]);
  expect(deckBreakoutProfile(withHdmi).sockets).toEqual(recorder.sockets);
  expect(()=>deckBreakoutProfile(sdiMicro,'hdmi')).toThrow(/does not support/);
  expect(deckBreakoutProfile(sdiMicro,'sdi').sockets.filter(port=>!port.informational).map(port=>port.role)).toEqual(['input','output']);
  const project=newProject(),config=createWorkstation(),first={...newCapture(),profileId:recorder.id,deckBreakout:'hdmi' as const};
  config.cards=[first,{...newCapture(2),profileId:recorder.id,deckBreakout:'sdi'}];
  project.pages[0]!.devices.push(instantiate(withSdi,{x:0,y:0},[]),instantiate(workstationProfile(config),{x:500,y:0},[]));
  const [standalone,pc]=decodeProject(JSON.parse(JSON.stringify(project))).pages[0]!.devices;
  expect(standalone?.hardware?.profile).toMatchObject({kind:'manufacturer',deckBreakout:'sdi'});
  expect(pc?.hardware?.workstation?.cards.map(card=>card.deckBreakout)).toEqual(['hdmi','sdi']);
});

it('recalculates requirements on source reconnection and both swaps without replacing cable data',()=>{
  const a=bench();
  const b=bench('BNC','DIN 1.0/2.3');
  const [otherOut,otherIn]=b.page.devices.map(device=>({...device,id:'second-'+device.id,code:'SECOND-'+device.code}));
  a.page.devices.push(otherOut!,otherIn!);
  const second={...b.cable,id:'second',from:{...b.cable.from,deviceId:otherOut!.id},to:{...b.cable.to,deviceId:otherIn!.id}};
  const spare={...otherOut!,id:'spare',code:'SPARE'};
  a.page.devices.push(spare);
  a.page.cables.push(a.cable,second);
  const markers=(page:typeof a.page)=>page.cables.map(cable=>plannedAdaptation(endpointPort(page,cable.from),
    endpointPort(page,cable.to),cable.signal,'1080p60')?.label);
  expect(markers(a.page)).toEqual(['DIN → BNC','BNC → DIN']);
  for(const end of ['from','to'] as const){
    const result=applyCommand(a.project,{type:'swap-cables',pageId:a.page.id,ids:['original','second'],end}).pages[0]!;
    expect(markers(result)).toEqual([undefined,undefined]);
    expect(result.cables.map(({id,label,color})=>({id,label,color}))).toEqual(a.page.cables.map(({id,label,color})=>({id,label,color})));
  }
  const changed=applyCommand(a.project,{type:'reconnect',pageId:a.page.id,cableId:a.cable.id,end:'from',
    target:{deviceId:spare.id,portId:spare.ports[0]!.id}}).pages[0]!;
  expect(markers(changed)).toEqual([undefined,'BNC → DIN']);
  expect(markers(a.page)).toEqual(['DIN → BNC','BNC → DIN']);
});
