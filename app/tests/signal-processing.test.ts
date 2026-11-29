import { expect, it } from 'vitest';
import { audioEmbedder, configureEmbedder } from '../src/domain/broadcast-equipment';
import { applyCommand, nextRevision } from '../src/domain/commands';
import { configureOptical } from '../src/domain/converter-profiles';
import { copyGraph, nodeClipboard } from '../src/domain/equipment-copy';
import { instantiate, reviseDevice, type HardwareProfile } from '../src/domain/hardware';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { newProject, type Cable, type Device, type Page } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';
import { createSignalIndexCache, traceSignal } from '../src/domain/signal-graph';

const profile=(id:string)=>manufacturerProfiles.find(item=>item.id===id)!;
const make=(id:string|HardwareProfile)=>instantiate(typeof id==='string'?profile(id):id,{x:0,y:0},[]);
const end=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});
const cable=(id:string,from:Device,out:string,to:Device,input:string,signal:string):Cable=>
  ({id,from:end(from,out),to:end(to,input),signal});
const graph=(devices:Device[],cables:Cable[]=[]):Page=>({...newProject().pages[0]!,devices,cables});
const upstream=(page:Page,device:Device,key:string)=>traceSignal(createSignalIndexCache()(page),end(device,key),'upstream');
const fixed=(trace:ReturnType<typeof traceSignal>)=>trace.edges.filter(edge=>edge.kind==='fixed');

it('preserves source provenance through HDMI conversion, distribution and a passive cable assembly',()=>{
  const converter=make('micro-converter-hdmi-to-sdi-3g'), amp=make('sd1141');
  const source=make('studio-camera-4k-pro-g2');
  source.ports.find(port=>port.key==='hdmi-out')!.connector='Mini HDMI';
  const page=graph([source,converter,amp],[
    cable('video',source,'hdmi-out',converter,'hdmi-in','hdmi'),
    cable('converted',converter,'sdi-output-1',amp,'sdi-in','sdihd'),
  ]);
  const trace=upstream(page,amp,'sdi-output-2');
  expect(fixed(trace).map(edge=>edge.processing.kind)).toEqual(['distribution','conversion']);
  expect(fixed(trace)[1]?.signals).toEqual([{inputSignal:'hdmi',outputSignal:'sdihd'}]);
  expect(trace.edges).toContainEqual(expect.objectContaining({kind:'cable',cableId:'video',passiveAdaptation:expect.any(String)}));
  expect(trace.edges.at(-1)?.from).toEqual(end(source,'hdmi-out'));
  const downstream=traceSignal(createSignalIndexCache()(page),end(amp,'sdi-in'),'downstream');
  expect(fixed(downstream)).toHaveLength(4);
});

it('pairs verified fiber transmit and receive rates and rejects mismatched or absent modules',()=>{
  const tx=make('fe1121-tx'), rx=make('fe1121-rx'), mismatched=make('fe1121-12g-rx');
  const trace=upstream(graph([tx,rx],[cable('optical',tx,'fiber-out',rx,'fiber-in','opticalHd')]),rx,'sdi-out-1');
  expect(fixed(trace).map(edge=>edge.processing.kind)).toEqual(['optical-receive','optical-transmit']);
  expect(fixed(trace)[1]?.signals).toEqual([{inputSignal:'sdihd',outputSignal:'opticalHd'}]);
  const invalid=graph([tx,mismatched],[cable('invalid',tx,'fiber-out',mismatched,'fiber-in','opticalHd')]);
  const rejected=upstream(invalid,mismatched,'sdi-out-2');
  expect(rejected.edges.every(edge=>edge.kind!=='cable')).toBe(true);
  expect(rejected.unresolved).toContainEqual({endpoint:end(mismatched,'fiber-in'),reason:'incompatible-processing'});
  const base=profile('mini-converter-optical-fiber-12g');
  const empty=make(base), installed=make(configureOptical(base,'bmd-smpte-3g'));
  expect(upstream(graph([empty]),empty,'sdi-out').edges).toEqual([]);
  expect(fixed(upstream(graph([installed]),installed,'sdi-out'))[0]?.processing.kind).toBe('optical-receive');
});

it('keeps audio contributions separate from mutually exclusive video sources and detects missing video',()=>{
  const embedder=make(audioEmbedder), camera=make('studio-camera-4k-pro-g2'), spare=make('studio-camera-4k-pro-g2');
  const audio=make('scarlett-2i2-gen3');
  const audioCable=cable('audio',audio,'line-l',embedder,'audio-in-1','analog');
  const page=graph([embedder,camera,spare,audio],[
    cable('main',camera,'sdi-out',embedder,'sdi-in','sdihd'),
    cable('backup',spare,'sdi-out',embedder,'sdi-alt','sdihd'),audioCable,
  ]);
  const trace=upstream(page,embedder,'sdi-out');
  expect(trace.edges.filter(edge=>edge.kind==='cable').map(edge=>edge.cableId).sort()).toEqual(['audio','backup','main']);
  const video=fixed(trace).flatMap(({processing})=>'selection' in processing?[processing.selection]:[]);
  expect(video.map(item=>item.priority)).toEqual(['primary','backup']);
  expect(new Set(video.map(item=>item.group)).size).toBe(1);
  expect(trace.unresolved.map(item=>item.reason)).toContain('redundant-source-unknown');
  expect(trace.unresolved.map(item=>item.reason)).not.toContain('video-feed-missing');
  expect(fixed(trace).map(edge=>edge.processing)).toContainEqual({
    kind:'embedding',contribution:'audio',mode:'analog',inputChannels:[4],requiresVideo:true,
  });
  const noVideo=upstream({...page,cables:[audioCable]},embedder,'sdi-out');
  expect(noVideo.unresolved.map(item=>item.reason)).toContain('video-feed-missing');
});

it('marks unknown selection or incompatible planned rates without inventing a path',()=>{
  const scaler=make('av-sc2030'), unsupported=upstream(graph([scaler]),scaler,'sdi-out-1');
  expect(unsupported.edges).toEqual([]);
  expect(unsupported.unresolved[0]?.reason).toBe('configuration-unknown');
  const redundant=make('av-sc1120');
  expect(fixed(upstream(graph([redundant]),redundant,'hdmi-out'))).toHaveLength(2);
  expect(upstream(graph([redundant]),redundant,'sdi-loop').unresolved[0]?.reason).toBe('configuration-unknown');
  const tx=make('fe1121-tx'), rx=make('fe1121-rx'), camera=make('studio-camera-4k-pro-g2');
  const trace=upstream(graph([tx,rx,camera],[
    cable('video',camera,'sdi-out',tx,'sdi-in','sdi3g'),
    cable('wrong-rate',tx,'fiber-out',rx,'fiber-in','opticalHd'),
  ]),rx,'sdi-out-1');
  expect(trace.edges.some(edge=>edge.kind==='cable' && edge.cableId==='video')).toBe(false);
  expect(trace.unresolved.map(item=>item.reason)).toContain('incompatible-processing');
});

it('derives mode from schema v6, preserves cloned identity and reuses the cache during geometry edits',()=>{
  const device=make(audioEmbedder), project={...newProject(),schemaVersion:6 as const,pages:[graph([device])]};
  const pageId=project.pages[0]!.id;
  const index=createSignalIndexCache(), before=index(project.pages[0]!);
  const moved=applyCommand(project,{type:'move',pageId,deviceId:device.id,at:{x:50,y:80}});
  expect(index(moved.pages[0]!)).toBe(before);
  const configured=reviseDevice(device,configureEmbedder(audioEmbedder,'AES/EBU Digital'));
  const edited=applyCommand(project,{type:'edit-device',pageId,device:configured});
  expect(edited.revision).toBe(project.revision+1);
  expect(index(edited.pages[0]!)).not.toBe(before);
  expect(nextRevision(edited,project).pages[0]!.devices[0]!.hardware?.profile.variant).toBe('Balanced Analog');
  const restored=decodeProject(nextRevision(project,edited));
  expect(restored.schemaVersion).toBe(6);
  const original=restored.pages[0]!.devices[0]!;
  const attributes=nodeClipboard(original,'compact',[]).attributes;
  const clone=copyGraph([{source:attributes,identity:attributes}],[],{x:100,y:100},[original]).devices[0]!;
  expect(end(clone,'audio-in-4')).not.toEqual(end(original,'audio-in-4'));
  for (const item of [original,clone]) {
    const aes=fixed(upstream(graph([item]),item,'sdi-out')).find(edge=>edge.from.portId===end(item,'audio-in-4').portId);
    expect(aes?.processing).toEqual({kind:'embedding',contribution:'audio',mode:'aes3',inputChannels:[7,8],requiresVideo:true});
    expect(aes?.signals.every(pair=>pair.inputSignal==='aes3')).toBe(true);
  }
});
