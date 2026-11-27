import { expect,it } from 'vitest';
import { audioEmbedder,configureEmbedder,configureTelevision,embedderOutputStatus,genericTelevision,studioCamera } from '../src/domain/broadcast-equipment';
import { instantiate,reviseDevice } from '../src/domain/hardware';
import { applyCommand,planDeviceChange,validateLink } from '../src/domain/commands';
import { assessConversion } from '../src/domain/conversion';
import { decodeProject } from '../src/domain/portable';
import { newProject,NODE_SIZE_LIMIT,type Device } from '../src/domain/model';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { patchLayout } from '../src/domain/patch-layout';
import { projectPorts } from '../src/domain/port-view';

const node=(profile:Parameters<typeof instantiate>[0],x=0)=>instantiate(profile,{x,y:0},[]);
const end=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});

it('keeps the four audio jack IDs, reviews analog impact and round trips AES/EBU as a verified model',()=>{
  const device=node(audioEmbedder),updated=reviseDevice(device,configureEmbedder(audioEmbedder,'AES/EBU Digital'));
  const source=node(manufacturerProfiles.find(item=>item.id==='scarlett-2i2-gen3')!);
  let project=newProject(),page=project.pages[0]!;
  page.devices=[source,device];
  project=applyCommand(project,{type:'connect',pageId:page.id,from:end(source,'line-l'),to:end(device,'audio-in-1'),signal:'analog'});
  page=project.pages[0]!;
  expect(planDeviceChange(page,updated).invalid).toHaveLength(1);
  expect(updated.ports.map(port=>port.id)).toEqual(device.ports.map(port=>port.id));
  expect(updated.ports.filter(port=>port.capabilities.includes('aes3'))).toHaveLength(4);
  project.pages[0]={...page,devices:[source,updated],cables:[]};
  const decoded=decodeProject(project).pages[0]!.devices[1]!;
  expect(decoded.hardware?.kind).toBe('manufacturer');
  expect(decoded.hardware?.profile.variant).toBe('AES/EBU Digital');
  expect(decoded.ports.find(port=>port.key==='audio-in-4')?.function).toContain('7 and 8');
});

it('keeps camera return independent and the TV accepts HDMI with optional metadata',()=>{
  const camera=node(studioCamera),tv=node(configureTelevision(genericTelevision,4,{screenSize:'55-inch',intendedUse:'Caster'}),700);
  const atem=node(manufacturerProfiles.find(item=>item.id==='atem-2me-constellation-4k')!,400);
  const project=newProject(),page=project.pages[0]!;
  page.devices=[camera,tv,atem];
  expect(camera.ports).toHaveLength(13);
  expect(camera.ports.filter(port=>port.capabilities.includes('hdmi')).map(port=>port.role)).toEqual(['output']);
  expect(validateLink(page,end(camera,'sdi-out'),end(atem,'sdi-input-1'))).toMatchObject({ok:true});
  expect(validateLink(page,end(atem,'sdi-output-1'),end(camera,'sdi-return'))).toMatchObject({ok:true});
  expect(validateLink(page,end(camera,'hdmi-out'),end(tv,'hdmi-in-1'))).toMatchObject({ok:true,choices:['hdmi']});
  expect(assessConversion(page,end(atem,'sdi-output-1'),end(tv,'hdmi-in-2')).options.length).toBeGreaterThan(0);
  const decoded=decodeProject(project).pages[0]!.devices;
  expect(decoded[1]!.hardware?.profile.television).toMatchObject({screenSize:'55-inch',intendedUse:'Caster'});
  expect(decoded[0]!.ports.find(port=>port.key==='sdi-out')?.videoFormats).toContain('2160p59.94');
  expect(decoded[0]!.ports.find(port=>port.key==='sdi-out')?.videoFormats).not.toContain('480i59.94');
});

it('keeps track sums and anchors stable across narrow thresholds and the model width cap',()=>{
  for(const profile of [studioCamera,audioEmbedder,genericTelevision,manufacturerProfiles.find(p=>p.id==='blackmagic-videohub-40x40-12g')!]){
    const device=node(profile);
    for(const mode of ['full','connected','compact'] as const){
      const projection=projectPorts(device,mode,new Map(),null,1.16);
      for(const width of [1,...Array.from({length:401},(_,index)=>300+index),1024,2048,8192,NODE_SIZE_LIMIT]){
        const layout=patchLayout({...device,nodeSize:{width},projection})!;
        expect(layout.width).toBe(Math.max(layout.minWidth,width));
        if(layout.tracks.length)expect(layout.tracks.reduce((a,b)=>a+b,0)).toBe(layout.width);
        expect([...layout.anchors.values()].every(p=>p.x>=0&&p.x<=layout.width&&p.y>=0&&p.y<=layout.height)).toBe(true);
      }
    }
  }
});

it('keeps embedded video conditional on a planned SDI feed and restricts the converter to 6G',()=>{
  const embedder=node(audioEmbedder),camera=node(studioCamera);
  const target=node(manufacturerProfiles.find(item=>item.id==='atem-2me-constellation-4k')!,700);
  const project=newProject(),page=project.pages[0]!;
  page.devices=[camera,embedder,target];
  const wire={id:'embedded',from:end(embedder,'sdi-out'),to:end(target,'sdi-input-1'),signal:'sdi3g'};
  expect(embedderOutputStatus(page,wire)).toContain('pending');
  page.cables=[{id:'alt',from:end(camera,'sdi-out'),to:end(embedder,'sdi-alt'),signal:'sdi3g'}];
  expect(embedderOutputStatus(page,wire)).toBeUndefined();
  expect(embedder.ports.find(port=>port.key==='sdi-out')?.capabilities).not.toContain('sdi12g');
});
