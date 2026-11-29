import { expect,it } from 'vitest';
import { audioEmbedder } from '../src/domain/broadcast-equipment';
import { instantiate } from '../src/domain/hardware';
import { manufacturerProfiles,videohubProfiles } from '../src/domain/manufacturers';
import { newProject,type Cable,type Device,type Page } from '../src/domain/model';
import { collectSignalDiagnostics } from '../src/domain/signal-diagnostics';
import { createSignalIndexCache } from '../src/domain/signal-graph';

const make=(id:string)=>instantiate(manufacturerProfiles.find(profile=>profile.id===id)!,{x:0,y:0},[]);
const port=(device:Device,key:string)=>device.ports.find(port=>port.key===key)!;
const wire=(id:string,source:Device,out:string,target:Device,input:string,signal='sdihd'):Cable=>
  ({id,from:{deviceId:source.id,portId:port(source,out).id},to:{deviceId:target.id,portId:port(target,input).id},signal});
const graph=(devices:Device[],cables:Cable[]=[]):Page=>({...newProject().pages[0]!,devices,cables});
const diagnose=(page:Page)=>collectSignalDiagnostics(page,createSignalIndexCache()(page));
const amp=()=>make('mini-converter-sdi-distribution');
const hub=()=>make(videohubProfiles[0]!.id);
const camera=()=>make('studio-camera-4k-pro-g2');

it('reports one required input for fan-out, skips unused sockets, and clears the warning once fed',()=>{
  const distributor=amp(), sink=hub(), source=camera(), unused=hub();
  const outgoing=[wire('a',distributor,'sdi-output-1',sink,'sdi-input-1'),
    wire('b',distributor,'sdi-output-2',sink,'sdi-input-2')];
  const page=graph([distributor,sink,source,unused],outgoing);
  expect(diagnose(page).map(finding=>[finding.severity,finding.title])).toEqual([['warning','Required signal source missing']]);
  expect(diagnose({...page,cables:[...outgoing,wire('feed',source,'sdi-out',distributor,'sdi-in')]})).toEqual([]);
  expect(diagnose(graph([distributor,sink,source,unused]))).toEqual([]);
});

it('separates declared format and signal conflicts from unknown cable or unsupported processing',()=>{
  const source=camera(), sink=hub(), unsupported=make('av-sc2030');
  port(source,'sdi-out').format='1080p60';
  port(sink,'sdi-input-1').format='1080p25';
  const incompatible=wire('direct',source,'sdi-out',sink,'sdi-input-1','sdi3g');
  expect(diagnose(graph([source,sink],[incompatible])).map(finding=>[finding.severity,finding.title]))
    .toEqual([['error','Video format conflict']]);
  delete port(source,'sdi-out').format;
  const unknown={...incompatible,signal:'unknown'};
  expect(diagnose(graph([source,sink],[unknown])).map(finding=>[finding.severity,finding.title]))
    .toEqual([['warning','Cable signal unknown']]);
  const output=wire('scaler',unsupported,'sdi-out-1',sink,'sdi-input-1');
  expect(diagnose(graph([unsupported,sink],[output])).map(finding=>[finding.severity,finding.title]))
    .toEqual([['information','Hardware processing not modeled']]);
  const custom=make('av-sc2030');
  port(custom,'sdi-out-1').connector='Custom: vendor';
  expect(diagnose(graph([custom,sink],[wire('unknown-custom',custom,'sdi-out-1',sink,'sdi-input-1')]))[0]?.severity).toBe('warning');
});

it('requires an assignment only on connected outputs, and reuses the index on geometry changes',()=>{
  const router=hub(), sink=hub(), source=camera(), index=createSignalIndexCache();
  const page=graph([router,sink,source],[wire('out',router,'sdi-output-1',sink,'sdi-input-1')]);
  expect(diagnose(page).map(finding=>finding.title)).toEqual(['Internal route unconfigured']);
  const configured={...router,internalRouting:{kind:'crosspoints' as const,assignments:[{outputKey:'sdi-output-1',inputKey:'sdi-input-1'}]}};
  const changed={...page,devices:[configured,sink,source]};
  expect(diagnose(changed).map(finding=>finding.title)).toEqual(['Required signal source missing']);
  const conflicting={...changed,cables:[...page.cables,wire('feed',source,'sdi-out',router,'sdi-input-1','sdi3g')]};
  expect(diagnose(conflicting).map(finding=>[finding.severity,finding.title])).toEqual([['error','Crosspoint signal or format conflict']]);
  const moved={...changed,devices:changed.devices.map(device=>({...device,at:{x:1,y:2}}))};
  expect(index(moved)).toBe(index(changed));
  expect(collectSignalDiagnostics(moved,index(moved))).toBe(collectSignalDiagnostics(changed,index(changed)));
  expect(index(conflicting)).not.toBe(index(changed));
});

it('merges a modeled feedback component, ignores a wiring loop without a modeled internal path',()=>{
  const a=amp(),b=amp(),sink=hub();
  const cables=[wire('there',a,'sdi-output-1',b,'sdi-in'),wire('back',b,'sdi-output-1',a,'sdi-in'),
    wire('sink',a,'sdi-output-2',sink,'sdi-input-1')];
  expect(diagnose(graph([a,b,sink],cables)).map(finding=>[finding.severity,finding.title]))
    .toEqual([['information','Planned signal feedback']]);
  const model=hub();
  const rawLoop=[wire('there',a,'sdi-output-1',model,'sdi-input-1'),wire('back',model,'sdi-output-1',a,'sdi-in')];
  expect(diagnose(graph([a,model],rawLoop)).map(finding=>finding.title)).toEqual(['Internal route unconfigured']);
});

it('separates incomplete embedding from conditional redundancy and leaves optional audio unused',()=>{
  const embed=instantiate(audioEmbedder,{x:0,y:0},[]), source=camera(), spare=camera(), sink=hub();
  const audio=make('scarlett-2i2-gen3'), output=wire('mix',embed,'sdi-out',sink,'sdi-input-1');
  const unmodeledSource=graph([audio,embed],[wire('host',audio,'line-l',embed,'audio-in-1','analog')]);
  expect(diagnose(unmodeledSource).map(finding=>[finding.severity,finding.title]))
    .toEqual([['information','Signal source unverified']]);
  const externalAudio={...audio,ports:audio.ports.filter(port=>port.key==='line-l')};
  const external=wire('audio',audio,'line-l',embed,'audio-in-1','analog');
  const primary=wire('main',source,'sdi-out',embed,'sdi-in');
  const backup=wire('backup',spare,'sdi-out',embed,'sdi-alt');
  const devices=[externalAudio,embed,source,spare,sink];
  expect(diagnose(graph(devices,[external,output])).map(finding=>[finding.severity,finding.title]))
    .toEqual([['warning','Incomplete audio/video contribution']]);
  expect(diagnose(graph(devices,[primary,output]))).toEqual([]);
  expect(diagnose(graph(devices,[external,primary,backup,output])).map(finding=>finding.title))
    .toEqual(['Conditional redundant input']);
  expect(diagnose(graph(devices,[backup,output]))[0]?.detail).toContain('Only the backup');
  expect(diagnose(graph(devices,[external]))).toEqual([]);
});

it('deduplicates converging AUX demand on the same missing ATEM source and identifies partial composition',()=>{
  const atem=make('atem-2me-constellation-hd'),sink=hub();
  atem.internalRouting={kind:'atem',buses:[],outputs:[1,2].map(n=>({outputKey:'sdi-output-'+n,source:{kind:'bus',busKey:'me-1-program'}}))};
  const cables=[wire('a',atem,'sdi-output-1',sink,'sdi-input-1'),wire('b',atem,'sdi-output-2',sink,'sdi-input-2')];
  expect(diagnose(graph([atem,sink],cables)).map(finding=>finding.title)).toEqual(['ATEM bus source unconfigured']);
  atem.internalRouting={...atem.internalRouting,buses:[{busKey:'me-1-program',inputKey:'sdi-input-1'}]};
  expect(diagnose(graph([atem,sink],cables)).map(finding=>finding.title).sort())
    .toEqual(['Partial ATEM provenance','Required signal source missing']);
});
