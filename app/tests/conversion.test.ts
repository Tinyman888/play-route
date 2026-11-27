import { describe, expect, it } from 'vitest';
import { applyCommand, planDeviceChange, validateLink } from '../src/domain/commands';
import { assessConversion, assessFiber, planChain } from '../src/domain/conversion';
import { configureOptical } from '../src/domain/converter-profiles';
import { instantiate, reviseDevice } from '../src/domain/hardware';
import { deriveMapping, endpointKey } from '../src/domain/mapping';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { newProject, type Device, type Endpoint, type Port, type VideoFormat } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';

function node(id:string,role:Port['role'],signals:string[],format?:VideoFormat):Device{
  const connector=signals.includes('hdmi')?'HDMI':'BNC';
  return {id,templateId:'test',name:id,code:id,category:'Test',at:{x:role==='input'?850:20,y:100},
    ports:[{id:id+'-port',label:connector+' '+role,role,side:role==='input'?'left':'right',order:0,connector,capabilities:signals,capacity:1,format}]};
}
const endpoint=(device:Device,index=0):Endpoint=>({deviceId:device.id,portId:device.ports[index]!.id});
function fixture(...devices:Device[]){
  const project=newProject();
  project.pages[0]!.devices=devices;
  return project;
}
const profile=(id:string)=>manufacturerProfiles.find(item=>item.id===id)!;

describe('Smart Converter Assist',()=>{
  it('separates known, unknown, unsupported, direct and occupied links',()=>{
    const source=node('source','output',['hdmi'],'1080p59.94'),target=node('target','input',['sdihd','sdi3g'],'1080p59.94');
    const other=node('other','output',['sdi3g'],'1080p59.94');
    let project=fixture(source,target,other);
    const page=project.pages[0]!,a=endpoint(source),b=endpoint(target);
    const matching=assessConversion(page,a,b);
    expect(matching.status).toBe('required');
    expect(matching.options.some(option=>option.id==='micro-converter-hdmi-to-sdi-3g')).toBe(true);
    expect(matching.options.every(option=>!option.id.includes('sc2031'))).toBe(true);
    expect(assessConversion(page,b,a).options).toHaveLength(0);
    expect(assessConversion(page,endpoint(other),b).status).toBe('direct');
    source.ports[0]!.format='2160p60';
    expect(assessConversion(page,a,b)).toMatchObject({status:'incompatible',options:[]});
    delete source.ports[0]!.format;
    expect(assessConversion(page,a,b).status).toBe('conditional');
    project=applyCommand(project,{type:'connect',pageId:page.id,from:endpoint(other),to:b,signal:'sdi3g'});
    expect(assessConversion(project.pages[0]!,a,b).reason).toMatch(/in use/);
  });

  it('inserts verified ports and derives labels while preserving the original on failure',()=>{
    const source=node('source','output',['hdmi'],'1080p60'),target=node('target','input',['sdi3g'],'1080p60');
    source.ports[0]!.signalLabel='GAME FEED';
    const project=fixture(source,target),page=project.pages[0]!;
    const assist=assessConversion(page,endpoint(source),endpoint(target));
    expect(planChain(page,page.devices,[],assist,assist.options[0]!,1,undefined,[source.at])).toBeNull();
    const plan=planChain(page,page.devices,page.devices.map(device=>device.code),assist,assist.options[0]!,1)!;
    expect(plan.command.type).toBe('install-chain');
    if(plan.command.type!=='install-chain')throw Error('Unexpected command');
    const broken={...plan.command,cables:[...plan.command.cables,{...plan.command.cables[0]!,id:'invalid-segment'}]};
    expect(()=>applyCommand(project,broken)).toThrow(/already connected/);
    expect(page.cables).toHaveLength(0);
    const updated=applyCommand(project,plan.command);
    const edited=updated.pages[0]!;
    expect(edited.devices.at(-1)?.defaultMode).toBe('full');
    expect(edited.cables.map(cable=>cable.signal)).toEqual(['hdmi','sdi3g']);
    expect(deriveMapping(edited).get(endpointKey(endpoint(target)))?.[0]).toMatchObject({signalLabel:'GAME FEED',converterDerived:true});
    expect(decodeProject(JSON.parse(JSON.stringify(updated))).pages[0]?.cables).toHaveLength(2);
  });

  it('offers a verified scaler only for the specific format conversion and retains one physical cable ID when reconnecting',()=>{
    const source=node('source','output',['hdmi'],'1080p50'),monitor=node('old','input',['hdmi'],'1080p50');
    const target=node('target','input',['sdi3g'],'1080p60');
    let project=fixture(source,monitor,target);
    const pageId=project.pages[0]!.id;
    project=applyCommand(project,{type:'connect',pageId,from:endpoint(source),to:endpoint(monitor),signal:'hdmi'});
    const page=project.pages[0]!,original=page.cables[0]!;
    original.color='#4296ab';original.label='Cable 18';
    const assist=assessConversion(page,endpoint(source),endpoint(target),{original,retain:'from'});
    expect(assist.options.map(option=>option.id).sort()).toEqual(['av-sc2030','av-sc2031']);
    const patch=planChain(page,page.devices,[],assist,assist.options[0]!,1)!;
    const next=applyCommand(project,patch.command).pages[0]!;
    expect(next.cables[0]).toMatchObject({id:original.id,from:original.from,color:original.color,label:original.label,signal:'hdmi'});
    expect(next.cables[1]!.id).not.toBe(original.id);
    expect(next.cables[1]!.label).toBeUndefined();
    expect(page.cables[0]).toMatchObject(original);
    expect(()=>applyCommand({...project,pages:[{...page,cables:[{...original,color:'#001122'}]}]},patch.command)).toThrow(/changed/);
  });
});

describe('Optical SDI',()=>{
  it('rejects a verified optical Ethernet protocol at an optical SDI input',()=>{
    const tx=instantiate(profile('fe1121-tx'),{x:0,y:0},[]);
    const rx=instantiate(profile('fe1121-rx'),{x:700,y:90},[]);
    const output=tx.ports.find(port=>port.optical&&port.role==='output')!;
    output.optical={...output.optical!,protocol:'Ethernet'};
    output.capabilities=['ethernet'];
    const input=rx.ports.find(port=>port.optical&&port.role==='input')!;
    expect(validateLink(fixture(tx,rx).pages[0]!,{deviceId:tx.id,portId:output.id},{deviceId:rx.id,portId:input.id}))
      .toMatchObject({ok:false,code:'optical',message:'Optical SDI and optical Ethernet use different protocols.'});
  });

  it('keeps an empty slot unavailable and checks manufacturer pairing and stable identity',()=>{
    const host=profile('mini-converter-optical-fiber-12g');
    const base=instantiate(host,{x:0,y:0},[]);
    const a=reviseDevice(base,configureOptical(host,'bmd-smpte-3g'));
    expect(a.ports[0]!.id).toBe(base.ports[0]!.id);
    expect(base.ports.find(port=>port.key==='sfp')).toMatchObject({informational:true});
    const incompatible=instantiate(profile('fe1121-rx'),{x:780,y:90},[]);
    const b=instantiate(configureOptical(host,'bmd-smpte-3g'),{x:780,y:90},['MC']);
    const page=fixture(a,b,incompatible).pages[0]!,out=endpoint(a,5);
    expect(validateLink(page,out,endpoint(b,4))).toMatchObject({ok:true});
    expect(validateLink(page,out,endpoint(incompatible))).toMatchObject({ok:false,code:'optical'});
    expect(validateLink(page,out,endpoint(b,2))).toMatchObject({ok:false,code:'interface'});
  });

  it('creates three segments with one original ID, optional length, dependable round-trip and safe module review',()=>{
    const source=node('source','output',['sdi3g'],'1080p60'),destination=node('target','input',['sdi3g'],'1080p60');
    source.ports[0]!.signalLabel='REMOTE PROGRAM';
    let project=fixture(source,destination);
    project=applyCommand(project,{type:'connect',pageId:project.pages[0]!.id,from:endpoint(source),to:endpoint(destination),signal:'sdi3g'});
    const page=project.pages[0]!,copper=page.cables[0]!;
    const assist=assessFiber(page,copper),pair=assist.options.find(option=>option.id==='bmd-smpte-12g')!;
    expect(()=>planChain(page,page.devices,[],assist,pair,1,7000)).toThrow(/6,000/);
    const plan=planChain(page,page.devices,[],assist,pair,1,250)!;
    const updated=applyCommand(project,plan.command);
    const edited=updated.pages[0]!;
    expect(edited.cables.map(cable=>[cable.signal,cable.lengthMeters])).toEqual([['sdi3g',undefined],['optical3g',250],['sdi3g',undefined]]);
    expect(edited.cables[0]!.id).toBe(copper.id);
    expect(edited.devices[2]!.at).not.toEqual(edited.devices[3]!.at);
    expect(deriveMapping(edited).get(endpointKey(endpoint(destination)))?.[0]).toMatchObject({signalLabel:'REMOTE PROGRAM',converterDerived:true});
    const decoded=decodeProject(JSON.parse(JSON.stringify(updated)));
    const optical=decoded.pages[0]!.devices[2]!;
    expect(optical.hardware?.profile.opticalModule).toBe(pair.id);
    expect(decoded.pages[0]!.cables[1]?.lengthMeters).toBe(250);
    const emptied=reviseDevice(optical,configureOptical(optical.hardware!.profile));
    expect(planDeviceChange(decoded.pages[0]!,emptied).invalid).toHaveLength(1);
    expect(()=>applyCommand(decoded,{type:'edit-device',pageId:page.id,device:emptied})).toThrow(/Review/);
  });
});
