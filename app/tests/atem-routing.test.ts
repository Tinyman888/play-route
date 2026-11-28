import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { applyCommand, nextRevision } from '../src/domain/commands';
import { copyGraph, nodeClipboard } from '../src/domain/equipment-copy';
import { getRouteScene } from '../src/domain/geometry';
import { instantiate, reviseDevice } from '../src/domain/hardware';
import { atemPorts } from '../src/domain/internal-routing';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { deriveMapping } from '../src/domain/mapping';
import { newProject, type AtemRouting, type Device, type Project } from '../src/domain/model';
import { decodeProject, fromFile } from '../src/domain/portable';
import { createSignalIndexCache, traceSignal } from '../src/domain/signal-graph';
import { LocalProjects } from '../src/persistence';

const model=(id:string)=>manufacturerProfiles.find(profile=>profile.id===id)!;
const make=(id:string,x:number)=>instantiate(model(id),{x,y:0},[]);
const endpoint=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});
const bus=(device:Device,busKey:string)=>({deviceId:device.id,busKey});
const routing=(buses:AtemRouting['buses']=[],outputs:AtemRouting['outputs']=[]):AtemRouting=>({kind:'atem',buses,outputs});
const select=(busKey:string,n:number)=>({busKey,inputKey:'sdi-input-'+n});
const out=(n:number,busKey:string):AtemRouting['outputs'][number]=>({outputKey:'sdi-output-'+n,source:{kind:'bus',busKey}});
const direct=(n:number,input:number):AtemRouting['outputs'][number]=>({outputKey:'sdi-output-'+n,source:{kind:'input',inputKey:'sdi-input-'+input}});
const set=(project:Project,device:Device,value:AtemRouting)=>
  applyCommand(project,{type:'set-atem-routing',pageId:project.pages[0]!.id,deviceId:device.id,routing:value});
const deviceIn=(project:Project,device:Device)=>project.pages[0]!.devices.find(item=>item.id===device.id)!;
const pgm='me-1-program', pvw='me-1-preview', me2='me-2-program';

function fixture() {
  const project=newProject(), page=project.pages[0]!;
  const atem=make('atem-4me-constellation-4k',0), hub=make('blackmagic-videohub-20x20-12g',560);
  page.devices=[atem,hub];
  page.cables=[{id:'output-a',signal:'sdihd',label:'Program',from:endpoint(atem,'sdi-output-1'),to:endpoint(hub,'sdi-input-1')},
    {id:'output-b',signal:'sdihd',from:endpoint(atem,'sdi-output-2'),to:endpoint(hub,'sdi-input-2')}];
  page.equipmentGroups=[{id:'control',name:'Control',deviceIds:[atem.id,hub.id],color:'#317a9a'}];
  project.presentation={modes:{[atem.id]:'full'},cableLabels:true};
  return {project,page,atem,hub};
}

it.each([
  ['atem-2me-constellation-hd',2,20,12],['atem-2me-constellation-4k',2,20,12],
  ['atem-4me-constellation-hd',4,40,24],['atem-4me-constellation-4k',4,40,24],
] as const)('limits %s to its documented M/E and numbered SDI AUX inventory',(id,banks,inputs,outputs)=>{
  const atem=make(id,0), ports=atemPorts(atem)!;
  expect(ports.inputs).toHaveLength(inputs);
  expect(ports.outputs).toHaveLength(outputs);
  expect(ports.buses).toHaveLength(banks*2);
  expect(ports.buses.at(-1)?.key).toBe('me-'+banks+'-preview');
  expect(ports.outputs.every(port=>port.key.startsWith('sdi-output-'))).toBe(true);
  expect(atem.ports.some(port=>port.key===ports.buses[0]!.key)).toBe(false);
});

it('commits independent M/E selections and AUX fan-out with no physical routing or Signal Label changes',()=>{
  const {project,page,atem,hub}=fixture();
  const value=routing([select(pgm,1),select(pvw,2),select(me2,3),select('me-4-preview',4)],
    [out(1,pgm),out(2,pgm),direct(3,1),out(24,me2)]);
  const applied=set(project,atem,value);
  const updated=applied.pages[0]!;
  expect(applied.schemaVersion).toBe(6);
  expect(applied.revision).toBe(project.revision+1);
  expect(deviceIn(applied,atem).internalRouting).toEqual(value);
  expect(set(applied,atem,{...value,outputs:value.outputs.toReversed()})).toBe(applied);
  const changed=set(applied,atem,{...value,outputs:[out(1,pgm),out(2,pvw),direct(3,1),out(24,me2)]});
  expect(deviceIn(changed,atem).internalRouting).toEqual({...value,outputs:[out(1,pgm),out(2,pvw),direct(3,1),out(24,me2)]});
  expect(deviceIn(changed,hub)).toBe(hub);
  const undone=nextRevision(applied,project);
  expect(undone.schemaVersion).toBe(6);
  expect(deviceIn(undone,atem).internalRouting).toBeUndefined();
  expect(deviceIn(nextRevision(undone,applied),atem).internalRouting).toEqual(value);
  expect(set(applied,atem,routing()).schemaVersion).toBe(6);
  expect(updated.cables).toBe(page.cables);
  expect(updated.equipmentGroups).toBe(page.equipmentGroups);
  const scene=getRouteScene(page.devices,page.cables);
  const result=getRouteScene(updated.devices,updated.cables,scene);
  expect(result.computed).toBe(0);
  expect(result.wires).toEqual(scene.wires);
  expect(deriveMapping(updated)).toEqual(deriveMapping(page));
});

it('traces selected dependencies and AUX fan-out without marking composition as known',()=>{
  const {project,page,atem,hub}=fixture();
  page.cables.push({id:'feedback',signal:'sdihd',from:endpoint(hub,'sdi-output-1'),to:endpoint(atem,'sdi-input-1')});
  const viaHub=applyCommand(project,{type:'set-crosspoints',pageId:page.id,deviceId:hub.id,
    changes:[{outputKey:'sdi-output-1',inputKey:'sdi-input-1'}]});
  const applied=set(viaHub,atem,routing([select(pgm,1),select(pvw,2)],[out(1,pgm),out(2,pgm),direct(3,1),out(4,me2)]));
  const index=createSignalIndexCache();
  const graph=index(applied.pages[0]!);
  const forward=traceSignal(graph,endpoint(atem,'sdi-input-1'),'downstream');
  expect(forward.edges.filter(edge=>edge.kind==='bus-selection').map(edge=>edge.to)).toEqual([bus(atem,pgm)]);
  expect(forward.edges.filter(edge=>edge.kind==='aux-assignment').map(edge=>edge.to.portId)).toEqual(
    [1,2,3].map(i=>endpoint(atem,'sdi-output-'+i).portId));
  expect(forward.cycles).toHaveLength(1);
  expect(forward.unresolved).toContainEqual({endpoint:bus(atem,pgm),reason:'composition-unknown'});
  const upstream=traceSignal(graph,endpoint(atem,'sdi-output-2'),'upstream');
  expect(upstream.cycles).toHaveLength(1);
  expect(upstream.unresolved).toContainEqual({endpoint:bus(atem,pgm),reason:'composition-unknown'});
  const unresolved=traceSignal(graph,endpoint(atem,'sdi-output-4'),'upstream');
  expect(unresolved.edges.map(edge=>edge.kind)).toEqual(['aux-assignment']);
  expect(unresolved.unresolved).toContainEqual({endpoint:bus(atem,me2),reason:'unconfigured'});
  const moved=applyCommand(applied,{type:'move',pageId:page.id,deviceId:atem.id,at:{x:40,y:100}});
  expect(index(moved.pages[0]!)).toBe(graph);
  expect(index(set(moved,atem,routing([select(pgm,2)],[out(1,pgm)])).pages[0]!)).not.toBe(graph);
});

it('rejects unsupported targets and copies or reconciles independent instance assignments',()=>{
  const {project,page,atem,hub}=fixture();
  expect(()=>set(project,atem,routing([select(pgm,41)]))).toThrow(/invalid ATEM M\/E/i);
  expect(()=>set(project,atem,routing([select(pgm,1),select(pgm,2)]))).toThrow(/invalid ATEM M\/E/i);
  expect(()=>set(project,atem,routing([],[out(1,'me-5-program')]))).toThrow(/invalid ATEM AUX/i);
  expect(()=>set(project,atem,routing([],[{...out(1,pgm),outputKey:'multiview-1'}]))).toThrow(/invalid ATEM AUX/i);
  expect(()=>set(project,hub,routing([select(pgm,1)]))).toThrow(/unavailable/);
  const value=routing([select(pgm,1)],[out(1,pgm)]);
  const configured=set(project,atem,value), original=deviceIn(configured,atem);
  const {base,attributes}=nodeClipboard(original,'compact',[]);
  expect(base.internalRouting).toBeUndefined();
  const copy=copyGraph([{source:attributes,identity:attributes}],[],{x:45,y:40},page.devices).devices[0]!;
  expect(copy.internalRouting).toEqual(value);
  expect(copy.internalRouting).not.toBe(original.internalRouting);
  expect(endpoint(copy,'sdi-input-1')).not.toEqual(endpoint(original,'sdi-input-1'));
  const installed=applyCommand(project,{type:'install-chain',pageId:page.id,devices:[copy],cables:[]});
  expect(installed.schemaVersion).toBe(6);
  expect(deviceIn(set(installed,copy,routing([select(pgm,2)])),copy).internalRouting).not.toEqual(original.internalRouting);
  const same=reviseDevice(original,original.hardware!.profile);
  expect(deviceIn(applyCommand(configured,{type:'edit-device',pageId:page.id,device:same}),atem).internalRouting).toBe(original.internalRouting);
  const replacement=reviseDevice(original,model('atem-2me-constellation-4k'));
  const replaced=applyCommand(configured,{type:'edit-device',pageId:page.id,device:replacement});
  expect(deviceIn(replaced,atem).internalRouting).toBeUndefined();
  expect(replaced.pages[0]!.cables.map(cable=>cable.id)).toEqual(page.cables.map(cable=>cable.id));
  expect(()=>set(replaced,atem,routing([select('me-3-preview',1)]))).toThrow(/invalid ATEM M\/E/i);
});

it('keeps legacy and D.1 projects readable, guards v6 and round-trips ATEM plus Videohub after reopening IndexedDB',async()=>{
  const {project,page,atem,hub}=fixture();
  expect(decodeProject(project).schemaVersion).toBe(4);
  const v5=applyCommand(project,{type:'set-crosspoints',pageId:page.id,deviceId:hub.id,
    changes:[{outputKey:'sdi-output-4',inputKey:'sdi-input-2'}]});
  const reopenedV5=decodeProject(structuredClone(v5));
  expect(reopenedV5.schemaVersion).toBe(5);
  expect(deviceIn(reopenedV5,atem).internalRouting).toBeUndefined();
  const v6=set(reopenedV5,atem,routing([select(pgm,1)],[out(1,pgm),out(2,pgm)]));
  expect(()=>decodeProject({...v6,schemaVersion:5})).toThrow(/ATEM routing requires project version 6/);
  expect(()=>decodeProject({...v6,schemaVersion:7})).toThrow(/Unsupported project version/);
  const malformed=structuredClone(v6);
  deviceIn(malformed,atem).internalRouting=routing([],[out(1,'me-9-program')]);
  expect(()=>decodeProject(malformed)).toThrow(/invalid ATEM AUX/i);
  const factory=new IDBFactory(), before=await LocalProjects.open(factory);
  await before.save(v5,null);
  await before.save(v6,v5.revision);
  await expect(before.save({...v6,schemaVersion:5},v6.revision)).rejects.toThrow(/older format/);
  before.close();
  const after=await LocalProjects.open(factory);
  const persisted=decodeProject((await after.list())[0]);
  after.close();
  const imported=await fromFile(new File([JSON.stringify(persisted)],'stage-d2.json'));
  expect(imported.schemaVersion).toBe(6);
  expect(imported.id).not.toBe(project.id);
  expect(imported.pages).toEqual(persisted.pages);
  expect(imported.pages[0]!.equipmentGroups).toEqual(page.equipmentGroups);
  expect(imported.pages[0]!.cables).toEqual(page.cables);
  expect(imported.presentation).toEqual(project.presentation);
  expect(deviceIn(imported,hub).internalRouting).toEqual(deviceIn(v5,hub).internalRouting);
  expect(deviceIn(imported,atem).internalRouting).toEqual(deviceIn(v6,atem).internalRouting);
});
