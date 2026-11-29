import { expect,it } from 'vitest';
import { audioEmbedder } from '../src/domain/broadcast-equipment';
import { instantiate } from '../src/domain/hardware';
import { describeTrace,resolveTraceOrigin } from '../src/domain/interactive-trace';
import { manufacturerProfiles,videohubProfiles } from '../src/domain/manufacturers';
import { newProject,type Device,type Page } from '../src/domain/model';
import { createSignalIndexCache } from '../src/domain/signal-graph';

const make=(id:string)=>instantiate(manufacturerProfiles.find(profile=>profile.id===id)!,{x:0,y:0},[]);
const endpoint=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});
const wire=(id:string,source:Device,out:string,target:Device,input:string,signal='sdihd')=>
  ({id,from:endpoint(source,out),to:endpoint(target,input),signal});
const diagram=(devices:Device[],cables:Page['cables']):Page=>({...newProject().pages[0]!,devices,cables});

it('anchors cable traces in the two complementary directions and updates fan-out after reassignment',()=>{
  const hub=make(videohubProfiles[0]!.id), camera=make('studio-camera-4k-pro-g2');
  const sink=make(videohubProfiles[1]!.id), index=createSignalIndexCache();
  hub.internalRouting={kind:'crosspoints',assignments:[1,2].map(n=>({inputKey:'sdi-input-1',outputKey:'sdi-output-'+n}))};
  const feed=wire('feed',camera,'sdi-out',hub,'sdi-input-1');
  const page=diagram([camera,hub,sink],[feed,
    wire('a',hub,'sdi-output-1',sink,'sdi-input-1'),wire('b',hub,'sdi-output-2',sink,'sdi-input-2')]);
  expect(describeTrace(index(page),feed,'upstream').focus.cables).toEqual(new Set(['feed']));
  expect(describeTrace(index(page),feed,'downstream').focus.cables).toEqual(new Set(['feed','a','b']));
  expect(describeTrace(index(page),feed,'both').terminals.downstream).toHaveLength(2);
  const output=page.cables[1]!;
  expect(describeTrace(index(page),output,'both').focus.cables).toEqual(new Set(['a','feed']));
  const changed={...page,devices:[camera,{...hub,internalRouting:{kind:'crosspoints' as const,
    assignments:[{inputKey:'sdi-input-1',outputKey:'sdi-output-1'}]}},sink]};
  expect(describeTrace(index(changed),feed,'both').focus.cables).toEqual(new Set(['feed','a']));
  expect(index({...changed,devices:changed.devices.map(device=>({...device,at:{x:1,y:5}}))})).toBe(index(changed));
  expect(resolveTraceOrigin({...page,cables:[]},{kind:'cable',id:'feed'})).toBeUndefined();
  expect(resolveTraceOrigin({...page,devices:[camera,sink]},{kind:'port',endpoint:feed.to})).toBeUndefined();
});

it('keeps redundant video alternatives, embedding and ATEM partial composition distinct across a feedback loop',()=>{
  const atem=make('atem-2me-constellation-hd'), primary=make('studio-camera-4k-pro-g2');
  const audio=make('scarlett-2i2-gen3'), embed=instantiate(audioEmbedder,{x:0,y:0},[]);
  atem.internalRouting={kind:'atem',buses:[{busKey:'me-1-program',inputKey:'sdi-input-1'}],
    outputs:[{outputKey:'sdi-output-1',source:{kind:'bus',busKey:'me-1-program'}}]};
  const page=diagram([atem,primary,audio,embed],[
    wire('main',primary,'sdi-out',embed,'sdi-in'),
    wire('backup',atem,'sdi-output-1',embed,'sdi-alt'),
    wire('mixed',embed,'sdi-out',atem,'sdi-input-1'),
    wire('audio',audio,'line-l',embed,'audio-in-1','analog'),
  ]);
  const index=createSignalIndexCache();
  const trace=describeTrace(index(page),endpoint(embed,'sdi-out'),'both');
  expect(trace.focus.cables).toEqual(new Set(['backup','main','mixed','audio']));
  expect(trace.edges.filter(edge=>edge.kind==='fixed' && edge.processing.kind==='embedding')).toHaveLength(6);
  expect(trace.issues.map(issue=>issue.reason)).toEqual(expect.arrayContaining(['redundant-source-unknown','composition-unknown']));
  expect(trace.cycles.length).toBeGreaterThan(0);
  expect(new Set(trace.edges).size).toBe(trace.edges.length);
  const withoutAtemAssignment={...page,devices:[{...atem,internalRouting:undefined},primary,audio,embed]};
  const updated=describeTrace(index(withoutAtemAssignment),endpoint(embed,'sdi-out'),'upstream');
  expect(updated.cycles).toHaveLength(0);
  expect(updated.issues.map(issue=>issue.reason)).toContain('unconfigured');
});
