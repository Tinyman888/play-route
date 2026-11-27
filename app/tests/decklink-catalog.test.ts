import { expect,it } from 'vitest';
import { deckProfiles,manufacturerProfiles } from '../src/domain/manufacturers';
import { deckInfo } from '../src/domain/decklink-catalog';
import { configureOptical } from '../src/domain/converter-profiles';
import { instantiate } from '../src/domain/hardware';
import { validateLink } from '../src/domain/commands';
import { createWorkstation,newCapture,workstationProfile } from '../src/domain/workstation';
import { decodeProject } from '../src/domain/portable';
import { newProject } from '../src/domain/model';

it('keeps the 19 current DeckLink product variants and separates IP interfaces from Optical SDI',()=>{
  expect(deckProfiles.filter(profile=>deckInfo(profile.id)?.status==='Current')).toHaveLength(19);
  const get=(id:string)=>manufacturerProfiles.find(profile=>profile.id===id)!;
  const ip=instantiate(get('decklink-ip-hd-optical'),{x:0,y:0},[]);
  const fiber=instantiate(configureOptical(get('mini-converter-optical-fiber-12g'),'bmd-smpte-3g'),{x:400,y:0},[]);
  const out=fiber.ports.find(port=>port.key==='fiber-out')!;
  const link=validateLink({id:'page',title:'Protocols',devices:[fiber,ip],cables:[]},
    {deviceId:fiber.id,portId:out.id},{deviceId:ip.id,portId:ip.ports[0]!.id});
  expect(link).toMatchObject({ok:false});
  expect(ip.ports[0]).toMatchObject({connector:'SFP+',informational:true,capabilities:[]});
});

it('builds independently keyed duplicate cards and round-trips their ports',()=>{
  const config=createWorkstation();
  config.cards=[1,2].map(i=>({...newCapture(i),profileId:'decklink-ip-sdi-hd',modes:{'sdi-1':i===1?'input':'output' as const}}));
  const node=instantiate(workstationProfile(config),{x:60,y:80},[]);
  const project=newProject();
  project.pages[0]!.devices.push(node);
  const reread=decodeProject(JSON.parse(JSON.stringify(project))).pages[0]!.devices[0]!;
  expect(reread.ports.map(port=>port.id)).toEqual(node.ports.map(port=>port.id));
  expect(reread.ports.filter(port=>port.key?.endsWith(':sdi-1')).map(port=>port.role)).toEqual(['input','output']);
  expect(reread.ports.filter(port=>port.connector==='RJ45')).toHaveLength(3);
});

it('locks physical families and fixed or configurable roles for the covered hardware',()=>{
  const cases=[
    ['decklink-duo-2','BNC','bidirectional',4],
    ['decklink-duo-2-mini','Mini-DIN SDI','bidirectional',4],
    ['decklink-quad-2','Mini-DIN SDI','bidirectional',8],
    ['decklink-quad-hdmi-recorder','HDMI','input',4],
    ['decklink-mini-recorder-hd','HDMI','input',1],
    ['decklink-mini-monitor-hd','HDMI','output',1],
    ['decklink-mini-recorder-4k','BNC','input',1],
    ['decklink-8k-pro-mini','Micro BNC','bidirectional',4],
    ['decklink-ip-hd','RJ45','bidirectional',1],
  ] as const;
  for(const [id,connector,role,count] of cases){
    const profile=deckProfiles.find(item=>item.id===id)!;
    const ports=profile.sockets.filter(port=>port.connector===connector&&port.role===role&&!port.informational);
    expect(ports,id).toHaveLength(count);
    if(role==='bidirectional'&&connector!=='RJ45')expect(ports.every(port=>port.modes?.length===2)).toBe(true);
    else expect(ports.every(port=>!port.modes)).toBe(true);
  }
  const studio=deckProfiles.find(item=>item.id==='decklink-studio-2')!;
  expect(studio.sockets.find(port=>port.key==='breakout')).toMatchObject({informational:true,capabilities:[]});
});
