import { describe, expect, it } from 'vitest';
import { applyCommand, planDeviceChange, validateLink } from '../src/domain/commands';
import { instantiate, reviseDevice } from '../src/domain/hardware';
import { manufacturerProfiles, softwareProfiles } from '../src/domain/manufacturers';
import { deriveMapping, mappingFor } from '../src/domain/mapping';
import { newProject, type Endpoint } from '../src/domain/model';
import { decodeHardwareProfile, decodeProject } from '../src/domain/portable';
import { createWorkstation, newCapture, newGpu, standaloneAudio, workstationProfile } from '../src/domain/workstation';

const profile=(key:string)=>manufacturerProfiles.find(item=>item.id===key)!;
const at={x:40,y:100};
const end=(deviceId:string,portId:string):Endpoint=>({deviceId,portId});

describe('reviewed equipment',()=>{
  it('has exact physical counts and unique identities for every reviewed model',()=>{
    const byModel={
      'mini-converter-audio-to-sdi-4k':9,'studio-camera-4k-pro-g2':13,
      'atem-2me-constellation-hd':42,'atem-2me-constellation-4k':42,'atem-4me-constellation-hd':83,'atem-4me-constellation-4k':83,
      'blackmagic-videohub-20x20-12g':45,'blackmagic-videohub-40x40-12g':86,
      'decklink-duo-2':5,'decklink-duo-2-mini':5,'decklink-quad-2':9,'decklink-quad-hdmi-recorder':4,'decklink-mini-recorder-4k':2,'decklink-mini-monitor-4k':2,
      'decklink-mini-recorder-hd':2,'decklink-mini-monitor-hd':2,'decklink-sdi-4k':4,'decklink-studio-4k':5,
      'decklink-4k-extreme-12g':9,'decklink-8k-pro-g2':8,'decklink-8k-pro-mini':5,'decklink-micro-recorder':2,'decklink-sdi-micro':3,
      'decklink-ip-hd':1,'decklink-ip-hd-optical':1,'decklink-ip-sdi-hd':4,'decklink-ip-100g':3,'decklink-8k-pro':5,
      'decklink-duo':5,'decklink-quad':9,'decklink-sdi':4,'decklink-optical-fiber':5,'decklink-studio-2':5,'decklink-hd-extreme-3d-plus':7,
      'micro-converter-hdmi-to-sdi-3g':4,'micro-converter-hdmi-to-sdi-12g':4,'micro-converter-sdi-to-hdmi-3g':4,'micro-converter-sdi-to-hdmi-12g':4,
      'micro-converter-bidirectional-sdi-hdmi-3g':5,'micro-converter-bidirectional-sdi-hdmi-12g':5,
      'mini-converter-sdi-distribution':10,'mini-converter-sdi-distribution-4k':10,sd1141:7,sd1191:11,'sd1151-12g':10,sd2080:11,
      'mini-converter-optical-fiber-12g':4,'fe1121-tx':4,'fe1121-rx':4,'fe1121-12g-tx':4,'fe1121-12g-rx':4,
      'av-mini-sc1221':4,'av-mini-sc1112':4,'av-sc1221-12g':5,'av-sc1112-12g':4,
      'av-sc1120':11,'av-sc2031':11,'av-sc2030':9,'av-sc2020-12g':11,
      umc202hd:6,'scarlett-2i2-gen3':6,'scarlett-2i2-gen4':9,'hyperdeck-studio-hd-mini':14,
    };
    expect(manufacturerProfiles).toHaveLength(Object.keys(byModel).length);
    for(const [key, count] of Object.entries(byModel)){
      const item=profile(key);
      expect(item?.sockets.length,key).toBe(count);
      expect(new Set(item.sockets.map(socket=>socket.key)).size,key).toBe(count);
      expect(new Set(item.sockets.map(socket=>socket.label)).size,key).toBe(count);
      expect(item.provenance?.scope).toBe('reviewed-ports');
      expect(item.sockets.every(socket=>socket.source===item.provenance?.url)).toBe(true);
      expect(decodeHardwareProfile(item).kind).toBe('manufacturer');
    }
    expect(softwareProfiles.every(item=>!item.sockets.length)).toBe(true);
  });

  it('preserves reviewed manufacturer status for a documented per-socket deck mode',()=>{
    const original=profile('decklink-duo-2');
    const edited={...original,sockets:original.sockets.map(socket=>socket.key==='sdi-1'?{...socket,role:'output' as const}:socket)};
    expect(decodeHardwareProfile(edited).kind).toBe('manufacturer');
    edited.sockets[0]!.label='Invented extra';
    expect(decodeHardwareProfile(edited).kind).toBe('custom');
  });

  it('keeps independently configured GPUs, mixed DeckLink, and one patchable interface per physical socket',()=>{
    const config=createWorkstation('vMix Main');
    const a=newCapture(),b={...newCapture(2),profileId:'decklink-quad-2'};
    config.gpus.push(newGpu(2));
    config.cards=[{...a,modes:{'sdi-1':'output'}},b];
    config.audio={id:'audio',profileId:'umc202hd',style:'integrated'};
    const workstation=workstationProfile(config);
    expect(workstation.sockets.filter(socket=>socket.component===a.label&&!!socket.modes)).toHaveLength(4);
    expect(workstation.sockets.find(socket=>socket.key===a.id+':decklink-duo-2:sdi-1')?.role).toBe('output');
    expect(workstation.sockets.filter(socket=>socket.component===b.label&&!!socket.modes)).toHaveLength(8);
    expect(workstation.sockets.filter(socket=>socket.component==='Audio Interface')).toHaveLength(6);
    config.audio.style='standalone';
    expect(workstationProfile(config).sockets.some(socket=>socket.component==='Audio Interface')).toBe(false);
    expect(standaloneAudio(config)?.id).toBe('umc202hd');
  });

  it('keeps mapping and identities with alias and display names, and requires resolution for mode changes',()=>{
    const a=profile('decklink-duo-2'), b=profile('atem-2me-constellation-hd');
    const source=instantiate({...a,sockets:a.sockets.map(p=>p.key==='sdi-1'?{...p,role:'output',side:'right'}:p)},at,[]);
    const target=instantiate(b,at,[]);
    let project=newProject();
    const pageId=project.pages[0]!.id;
    const send=(action:Parameters<typeof applyCommand>[1])=>{project=applyCommand(project,action);};
    send({type:'add-device',pageId,device:source,companion:target});
    const from=end(source.id,source.ports[0]!.id), to=end(target.id,target.ports[0]!.id);
    send({type:'connect',pageId,from,to,signal:'sdihd'});
    send({type:'edit-device',pageId,device:{...target,name:'Main switcher',ports:target.ports.map((port,i)=>i===0?{...port,alias:'CAM 01'}:port)}});
    const page=project.pages[0]!;
    expect(mappingFor(deriveMapping(page),source,source.ports[0]!)[0]?.label).toContain('Main switcher · SDI IN 01 · CAM 01');
    const disabled=reviseDevice(source,{...a,sockets:a.sockets.map(port=>({...port,role:'input'}))});
    expect(disabled.ports[0]!.id).toBe(from.portId);
    expect(planDeviceChange(page,disabled).invalid).toHaveLength(1);
    expect(()=>send({type:'edit-device',pageId,device:disabled})).toThrow(/affected connections/);
    expect(decodeProject(project).pages[0]!.cables[0]?.from).toEqual(from);
    send({type:'edit-device',pageId,device:disabled,confirmedDisconnect:[page.cables[0]!.id]});
    expect(project.pages[0]!.cables).toHaveLength(0);
  });

  it('rejects a second connector sharing a Scarlett 4th generation physical input and rejects reference-only power',()=>{
    const target=instantiate(profile('scarlett-2i2-gen4'),at,[]);
    const mic=instantiate(profile('hyperdeck-studio-hd-mini'),at,[]);
    const port=(key:string)=>target.ports.find(p=>p.key===key)!;
    mic.ports=[{...mic.ports[0]!,role:'output',connector:'XLR',capabilities:['mic']},{...mic.ports[1]!,role:'output',connector:'TRS 6.35mm',capabilities:['analog']}];
    const p=newProject().pages[0]!;
    p.devices.push(target,mic);
    p.cables.push({id:'existing',signal:'mic',from:end(mic.id,mic.ports[0]!.id),to:end(target.id,port('xlr-1').id)});
    expect(validateLink(p,end(mic.id,mic.ports[1]!.id),end(target.id,port('jack-1').id))).toMatchObject({ok:false,code:'mode'});
    expect(validateLink(p,end(mic.id,mic.ports[1]!.id),end(target.id,port('usb-power').id))).toMatchObject({ok:false,code:'interface'});
  });
});

