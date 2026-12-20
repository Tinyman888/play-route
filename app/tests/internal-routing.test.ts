import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { applyCommand, nextRevision } from '../src/domain/commands';
import { copyGraph, nodeClipboard } from '../src/domain/equipment-copy';
import { getRouteScene } from '../src/domain/geometry';
import { instantiate, reviseDevice, socket } from '../src/domain/hardware';
import { videohubPorts, type CrosspointChange } from '../src/domain/internal-routing';
import { manufacturerProfiles, videohubProfiles } from '../src/domain/manufacturers';
import { deriveMapping, endpointKey } from '../src/domain/mapping';
import { newProject, type Cable, type Crosspoint, type Device, type Page, type Project } from '../src/domain/model';
import { decodeProject, fromFile } from '../src/domain/portable';
import { createSignalIndexCache, traceSignal } from '../src/domain/signal-graph';
import { databaseName, LocalProjects } from '../src/persistence';

const hardware = (id: string, x=0) => instantiate(manufacturerProfiles.find(profile=>profile.id===id)!,{x,y:0},[]);
const endpoint = (device: Device, key: string) => ({deviceId:device.id, portId:device.ports.find(port=>port.key===key)!.id});
const wire = (id:string,source:Device,out:string,target:Device,input:string,signal='sdihd'):Cable =>
  ({id,from:endpoint(source,out),to:endpoint(target,input),signal});
const row = (output:number,input:number):Crosspoint => ({outputKey:'sdi-output-'+output,inputKey:'sdi-input-'+input});
const setRoutes = (project:Project,device:Device,...changes:CrosspointChange[]) =>
  applyCommand(project,{type:'set-crosspoints',pageId:project.pages[0]!.id,deviceId:device.id,changes});
const currentDevice = (project:Project,device:Device) => project.pages[0]!.devices.find(item=>item.id===device.id)!;
const assignments = (project:Project,device:Device) => {
  const routing = currentDevice(project,device).internalRouting;
  return routing?.kind === 'crosspoints' ? routing.assignments : undefined;
};
const newIndex = createSignalIndexCache();

function fixture() {
  const project=newProject(), page=project.pages[0]!;
  const hub=hardware(videohubProfiles[0]!.id,500);
  const converter=hardware('micro-converter-sdi-to-hdmi-3g',0);
  const amp=hardware('mini-converter-sdi-distribution',1050);
  converter.ports.find(port=>port.key==='sdi-loop')!.signalLabel='Program SDI';
  const cable=wire('one',converter,'sdi-loop',hub,'sdi-input-1');
  cable.label='Program cable';
  cable.color='#1199aa';
  page.devices=[converter,hub,amp];
  page.cables=[cable,wire('two',hub,'sdi-output-1',amp,'sdi-in')];
  page.equipmentGroups=[{id:'group-one',name:'Rack A',deviceIds:[hub.id,amp.id],color:'#aa7711'}];
  project.presentation={cableLabels:true,modes:{[hub.id]:'full'}};
  return {project,page,hub,converter,amp};
}

it('assigns Videohub fan-out and independent sources, preserving cables and atomic revision history',()=>{
  const {project,page,hub,amp}=fixture();
  expect(videohubPorts(hub)?.outputs).toHaveLength(20);
  expect(videohubPorts(hardware(videohubProfiles[1]!.id))?.inputs).toHaveLength(40);
  expect(videohubPorts(hardware('atem-2me-constellation-hd'))).toBeUndefined();
  const baseScene=getRouteScene(page.devices,page.cables);
  const configured=setRoutes(project,hub,row(1,1),row(2,1),row(4,1),row(3,2));
  const reassigned=setRoutes(configured,hub,row(3,3));
  const rows=[row(1,1),row(2,1),row(3,2),row(4,1)];
  expect(assignments(configured,hub)).toEqual(rows);
  expect(setRoutes(configured,hub,...rows.toReversed())).toBe(configured);
  expect(assignments(reassigned,hub)).toEqual([row(1,1),row(2,1),row(3,3),row(4,1)]);
  expect(reassigned.schemaVersion).toBe(5);
  const cleared=setRoutes(reassigned,hub,{outputKey:'sdi-output-3',inputKey:null});
  expect(assignments(cleared,hub)).toEqual([row(1,1),row(2,1),row(4,1)]);
  expect(reassigned.revision).toBe(project.revision+2);
  const undone=nextRevision(reassigned,project);
  expect(undone.schemaVersion).toBe(5);
  expect(currentDevice(undone,hub).internalRouting).toBeUndefined();
  expect(currentDevice(nextRevision(undone,reassigned),hub).internalRouting).toEqual(currentDevice(reassigned,hub).internalRouting);
  const updated=reassigned.pages[0]!;
  expect(updated.cables).toBe(page.cables);
  expect(updated.equipmentGroups).toBe(page.equipmentGroups);
  const updatedScene=getRouteScene(updated.devices,updated.cables,baseScene);
  expect(updatedScene.computed).toBe(0);
  expect(updatedScene.wires).toEqual(baseScene.wires);
  expect(deriveMapping(updated).get(endpointKey(endpoint(amp,'sdi-in')))?.[0]?.signalLabel).toBeUndefined();
});

it('treats unassigned outputs as unconfigured and rejects missing, reference, duplicate or unsupported routes',()=>{
  const {project,page,hub,amp}=fixture();
  const trace=traceSignal(newIndex(page),endpoint(hub,'sdi-output-1'),'upstream');
  expect(trace.edges).toEqual([]);
  expect(trace.unresolved).toEqual([{endpoint:endpoint(hub,'sdi-output-1'),reason:'unconfigured'}]);
  expect(traceSignal(newIndex(page),endpoint(hub,'ref-output'),'upstream').unresolved[0]?.reason).toBe('unknown');
  expect(traceSignal(newIndex(page),{deviceId:hub.id,portId:'missing'},'upstream').unresolved[0]?.reason).toBe('missing');
  expect(()=>setRoutes(project,hub,row(1,21))).toThrow(/Invalid Videohub crosspoint/);
  expect(()=>setRoutes(project,hub,{outputKey:'ref-output',inputKey:'sdi-input-1'})).toThrow(/Invalid Videohub crosspoint/);
  expect(()=>setRoutes(project,hub,row(1,1),row(1,2))).toThrow(/only one input/);
  expect(()=>setRoutes(project,amp,row(1,1))).toThrow(/unavailable/);
  expect(setRoutes(project,hub)).toBe(project);
});

it('traces branches through verified fixed converter and distribution links and records convergence and feedback',()=>{
  const {project,page,hub,amp,converter}=fixture();
  const convergent=instantiate({
    id:'fixture-processor',version:1,name:'Test processor',manufacturer:'Fixture',model:'Test',category:'Video Converters',domain:'video',code:'FX',
    kind:'manufacturer', sockets:[socket('a','A','input','BNC',['sdihd'],'inputs'),socket('b','B','input','BNC',['sdihd'],'inputs'),
      socket('out','Out','output','BNC',['sdihd'],'outputs')],
    internalLinks:[{fromKey:'a',toKey:'out',kind:'fixed'},{fromKey:'b',toKey:'out',kind:'fixed'}],
  },{x:1450,y:100},[]);
  page.devices.push(convergent);
  page.cables.push(
    wire('branch-a',amp,'sdi-output-1',convergent,'a'),
    wire('branch-b',hub,'sdi-output-2',convergent,'b'),
    wire('feedback',convergent,'out',hub,'sdi-input-2'),
  );
  const updated=setRoutes(project,hub,row(1,1),row(2,1),row(3,2)).pages[0]!;
  const converterTrace=traceSignal(newIndex(updated),endpoint(converter,'sdi-in'),'downstream');
  expect(converterTrace.edges.filter(edge=>edge.kind==='fixed'&&edge.from.deviceId===converter.id)).toHaveLength(2);
  const downstream=traceSignal(newIndex(updated),endpoint(hub,'sdi-input-1'),'downstream');
  expect(downstream.edges.filter(edge=>edge.kind==='cable').map(edge=>edge.cableId).sort()).toEqual(['branch-a','branch-b','feedback','two']);
  expect(downstream.edges.filter(edge=>edge.kind==='fixed'&&edge.from.deviceId===amp.id)).toHaveLength(8);
  expect(downstream.edges.filter(edge=>edge.kind==='fixed'&&edge.to.deviceId===convergent.id)).toHaveLength(2);
  expect(downstream.cycles).toEqual([]);
  const upstream=traceSignal(newIndex(updated),endpoint(convergent,'out'),'upstream');
  expect(upstream.edges.filter(edge=>edge.kind==='cable').map(edge=>edge.cableId).sort()).toEqual(['branch-a','branch-b','one','two']);
  const loop=setRoutes(project,hub,row(1,1),row(2,2),row(3,2)).pages[0]!;
  for(const direction of ['downstream','upstream'] as const) {
    const trace=traceSignal(newIndex(loop),endpoint(convergent,'out'),direction);
    expect(trace.cycles).toHaveLength(1);
    expect(trace.edges).toContain(trace.cycles[0]);
    expect(new Set(trace.edges).size).toBe(trace.edges.length);
  }
});

it('copies crosspoints only with attributes, and reconciles stable keys during hardware changes',()=>{
  const {project,page,hub}=fixture();
  const source=setRoutes(project,hub,row(1,1),row(2,2));
  const device=currentDevice(source,hub);
  const {base,attributes}=nodeClipboard(device,'compact',[]);
  const copy=copyGraph([{source:attributes,identity:attributes}],[],{x:30,y:30},page.devices).devices[0]!;
  expect(copy.internalRouting).toEqual(device.internalRouting);
  expect(copy.internalRouting).not.toBe(device.internalRouting);
  expect(endpoint(copy,'sdi-input-1').portId).not.toBe(endpoint(device,'sdi-input-1').portId);
  expect(base.internalRouting).toBeUndefined();
  const installed=applyCommand(project,{type:'install-chain',pageId:page.id,devices:[copy],cables:[]});
  expect(installed.schemaVersion).toBe(5);
  const edited=setRoutes(installed,copy,row(1,2),{outputKey:'sdi-output-2',inputKey:null});
  expect(assignments(source,hub)).toEqual([row(1,1),row(2,2)]);
  expect(assignments(edited,copy)).toEqual([row(1,2)]);
  const hardware=hub.hardware!.profile;
  const updated=reviseDevice(device,hardware);
  const stillSupported=applyCommand(source,{type:'edit-device',pageId:page.id,device:updated});
  expect(currentDevice(stillSupported,hub).internalRouting).toBe(device.internalRouting);
  const changed=reviseDevice(device,{...hardware,sockets:hardware.sockets.filter(port=>port.key!=='sdi-input-2')});
  const reconciled=applyCommand(source,{type:'edit-device',pageId:page.id,device:changed});
  expect(currentDevice(reconciled,hub).internalRouting).toBeUndefined();
  expect(currentDevice(decodeProject(reconciled),hub).internalRouting).toBeUndefined();
  const replacement=reviseDevice(device,videohubProfiles[1]!);
  expect(currentDevice(applyCommand(source,{type:'edit-device',pageId:page.id,device:replacement}),hub).internalRouting).toBeUndefined();
  expect(reconciled.pages[0]!.cables).toEqual(page.cables);
});

it('reuses the signal index on geometry and annotation changes and invalidates it on cables or crosspoints',()=>{
  const {project,page,hub}=fixture();
  const index=createSignalIndexCache(), before=index(page);
  const moved=applyCommand(project,{type:'move',pageId:page.id,deviceId:hub.id,at:{x:50,y:700}});
  const resized=applyCommand(moved,{type:'resize',pageId:page.id,deviceId:hub.id,size:{width:340,height:220}});
  const annotated=applyCommand(resized,{type:'annotate-port',pageId:page.id,endpoint:endpoint(hub,'sdi-input-1'),field:'notes',value:'Camera'});
  const labeled=applyCommand(annotated,{type:'annotate-cable',pageId:page.id,cableId:'one',label:'Renamed'});
  for(const state of [moved,resized,annotated,labeled]) expect(index(state.pages[0]!)).toBe(before);
  const configured=setRoutes(labeled,hub,row(1,1));
  const after=index(configured.pages[0]!);
  expect(after).not.toBe(before);
  expect(index(configured.pages[0]!)).toBe(after);
  expect(index({...configured.pages[0]!,cables:[]})).not.toBe(after);
});

it('keeps the existing four-hop converter Signal Label policy separate from topology tracing',()=>{
  const {project,page}=fixture(), converter=hardware('micro-converter-sdi-to-hdmi-3g');
  const chain=Array.from({length:6},(_,i)=>instantiate({...converter.hardware!.profile,code:'Conv'+i},{x:200*i,y:0},[]));
  chain[0]!.ports.find(port=>port.key==='sdi-loop')!.signalLabel='Source label';
  page.devices=chain;
  page.cables=chain.slice(1).map((converter,i)=>wire(String(i),chain[i]!,'sdi-loop',converter,'sdi-in'));
  const trace=traceSignal(newIndex(page),endpoint(chain[5]!,'sdi-in'),'upstream');
  expect(trace.edges.filter(edge=>edge.kind==='cable')).toHaveLength(5);
  const label=(diagram:Page,index:number,key='sdi-in')=>deriveMapping(diagram).get(endpointKey(endpoint(chain[index]!,key)))?.[0]?.signalLabel;
  expect(label(page,5)).toBe('Source label');
  const extra=instantiate({...converter.hardware!.profile,code:'Conv6'},{x:1400,y:0},[]);
  page.devices=[...chain,extra];
  page.cables=[...page.cables,wire('six',chain[5]!,'sdi-loop',extra,'sdi-in')];
  expect(deriveMapping(project.pages[0]!).get(endpointKey(endpoint(extra,'sdi-in')))?.[0]?.signalLabel).toBeUndefined();
});

it('migrates legacy projects read-only, persists v5 on IndexedDB reopen, and round-trips portable files',async()=>{
  const {project,page,hub}=fixture();
  for(const schemaVersion of [2,3,4]) {
    const decoded=decodeProject({...project,schemaVersion});
    expect(decoded.schemaVersion).toBe(4);
    expect(currentDevice(decoded,hub).internalRouting).toBeUndefined();
    expect(decoded.pages[0]!.equipmentGroups).toEqual(page.equipmentGroups);
    expect(decoded.pages[0]!.cables).toEqual(page.cables);
  }
  const factory=new IDBFactory();
  const first=await LocalProjects.open(factory);
  await first.save(project,null);
  first.close();
  const second=await LocalProjects.open(factory);
  const reopened=decodeProject((await second.list())[0]);
  const assigned=setRoutes(reopened,hub,row(1,2),row(2,2));
  await second.save(assigned,reopened.revision);
  await expect(second.save({...assigned,schemaVersion:4},assigned.revision)).rejects.toThrow(/older format/);
  second.close();
  const third=await LocalProjects.open(factory);
  const persisted=decodeProject((await third.list())[0]);
  third.close();
  expect(persisted.schemaVersion).toBe(5);
  expect(assignments(persisted,hub)).toEqual([row(1,2),row(2,2)]);
  const imported=await fromFile(new File([JSON.stringify(persisted)],'portable.json'));
  expect(imported.schemaVersion).toBe(5);
  expect(imported.id).not.toBe(project.id);
  expect(imported.pages).toEqual(persisted.pages);
  expect(imported.presentation).toEqual(project.presentation);
});

it('rejects malformed or future project data without overwriting an unsupported IndexedDB record',async()=>{
  const {project,page,hub}=fixture();
  const assigned=setRoutes(project,hub,row(1,1));
  expect(()=>decodeProject({...assigned,schemaVersion:4})).toThrow(/requires project version 5/);
  expect(()=>decodeProject({...assigned,schemaVersion:8})).toThrow(/Unsupported project version/);
  const bad=(kind:string,assignments:Crosspoint[])=>({...assigned,pages:[{...page,devices:page.devices.map(device=>device===hub?{
    ...device,internalRouting:{kind,assignments},
  }:device)}]});
  expect(()=>decodeProject(bad('crosspoints',[row(1,90)]))).toThrow(/Invalid Videohub crosspoint/);
  expect(()=>decodeProject(bad('crosspoints',[row(1,1),row(1,2)]))).toThrow(/only one input/);
  expect(()=>decodeProject(bad('future',[row(1,1)]))).toThrow(/Unsupported internal routing/);
  const factory=new IDBFactory(), repository=await LocalProjects.open(factory);
  const future={...assigned,schemaVersion:8};
  const open=factory.open(databaseName);
  await new Promise<void>((resolve,reject)=>{
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result, transaction=db.transaction('projects','readwrite');
      transaction.objectStore('projects').put(future);
      transaction.oncomplete=()=>{db.close();resolve();};
      transaction.onabort=()=>{db.close();reject(transaction.error);};
    };
  });
  await expect(repository.save(assigned,future.revision)).rejects.toThrow(/Unsupported project version/);
  expect((await repository.list())[0]).toEqual(future);
  repository.close();
});
