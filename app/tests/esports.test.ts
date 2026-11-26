import { expect, it } from 'vitest';
import { esportsDemo } from '../src/domain/esports-demo';
import { decodeProject } from '../src/domain/portable';
import { deriveMapping, mappingFor } from '../src/domain/mapping';

it('builds a portable independent esports fixture with four annotated Duo 2 output sockets and Full switcher/router',()=>{
  const demo=decodeProject(esportsDemo());
  const page=demo.pages[0]!;
  expect(page.devices).toHaveLength(16);
  expect(page.cables).toHaveLength(22);
  const pc=page.devices.find(device=>device.code==='CG-MAIN')!;
  const atem=page.devices.find(device=>device.code==='ATEM')!;
  const router=page.devices.find(device=>device.code==='VH')!;
  expect(pc.ports.filter(port=>port.role==='output'&&port.component==='DeckLink 1').map(port=>port.signalLabel)).toEqual(['KEY','FILL','BG LOOP','BACKUP']);
  expect(demo.presentation?.modes?.[atem.id]).toBe('full');
  expect(demo.presentation?.modes?.[router.id]).toBe('full');
  const map=deriveMapping(page);
  const sources=atem.ports.slice(0,4).map(port=>mappingFor(map,atem,port)[0]?.signalLabel);
  expect(sources).toEqual(['KEY','FILL','BG LOOP','BACKUP']);
});
