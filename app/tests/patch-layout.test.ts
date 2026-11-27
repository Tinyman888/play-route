import { describe, expect, it } from 'vitest';
import { instantiate, socket, type HardwareProfile } from '../src/domain/hardware';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { deviceSize, getWires, labelPosition, moveWires, portAnchor } from '../src/domain/geometry';
import { deriveMapping } from '../src/domain/mapping';
import { patchLayout, resizePatch } from '../src/domain/patch-layout';
import { projectPorts } from '../src/domain/port-view';
import { productionDemo } from '../src/domain/production-demo';
import { applyCommand } from '../src/domain/commands';
import { decodeProject } from '../src/domain/portable';

describe('complete patch layout',()=>{
  it('lays out every physical connector in the six large reviewed profiles at its declared edge',()=>{
    for(const profile of manufacturerProfiles.filter(item=>/^(atem-|blackmagic-videohub)/.test(item.id))){
      const device=instantiate(profile,{x:101,y:-55},[]);
      device.projection=projectPorts(device,'full',new Map());
      const layout=patchLayout(device)!;
      const locations=device.ports.map(port=>portAnchor(device,port));
      expect(layout.columns).toEqual(['input','source','destination','output']);
      expect(layout.visible.size,profile.name).toBe(profile.sockets.length);
      expect(layout.anchors.size,profile.name).toBe(profile.sockets.length);
      expect(new Set(locations.map(point=>point.x+':'+point.y)).size).toBe(profile.sockets.length);
      for(const [index,port] of device.ports.entries()) {
        const point=locations[index]!;
        if(port.side==='left') expect(point.x).toBe(device.at.x);
        if(port.side==='right') expect(point.x).toBe(device.at.x+layout.width);
        if(port.side==='top') expect(point.y).toBe(device.at.y);
        if(port.side==='bottom') expect(point.y).toBe(device.at.y+layout.height);
      }
      expect(layout.height).toBeGreaterThan(780);
    }
  });

  it('keeps empty mapping columns compact and adapts mapped text within a manual width',()=>{
    const profile=manufacturerProfiles.find(item=>item.id==='atem-2me-constellation-hd')!;
    const device=instantiate(profile,{x:0,y:0},[]);
    const empty=patchLayout({...device,projection:projectPorts(device,'full',new Map())})!;
    expect(empty.tracks[0]).toBeGreaterThan(empty.tracks[1]!);
    expect(empty.tracks[3]).toBeGreaterThan(empty.tracks[2]!);
    expect(empty.width).toBeLessThan(548);
    const output=device.ports.find(port=>port.role==='output'&&port.side==='right')!;
    const wide={...device,nodeSize:{width:440}};
    const far={...instantiate(profile,{x:900,y:0},[]),name:'International replay and recording position '.repeat(4)};
    const input=far.ports.find(port=>port.role==='input'&&port.side==='left')!;
    const long=deriveMapping({id:'mapping',title:'Mapping',devices:[wide,far],cables:[{
      id:'mapping-line',from:{deviceId:wide.id,portId:output.id},to:{deviceId:far.id,portId:input.id},signal:'sdi3g'
    }]});
    const emptyWide=patchLayout({...wide,projection:projectPorts(wide,'full',new Map(),null,1.16)})!;
    const mapped=patchLayout({...wide,projection:projectPorts(wide,'full',long,null,1.16)})!;
    expect(mapped.width).toBe(440);
    expect(mapped.tracks[2]).toBeGreaterThan(emptyWide.tracks[2]!);
    expect(mapped.tracks[2]).toBeLessThanOrEqual(mapped.tracks[3]!);
    expect(mapped.right.find(row=>row.port?.id===output.id)?.height).toBeGreaterThan(42);
    expect(mapped.anchors.get(output.id)?.x).toBe(440);
  });

  it('keeps independent lanes, expands legitimate fan-out, and keeps reference interfaces',()=>{
    const profile:HardwareProfile={id:'synthetic',kind:'custom',version:1,name:'Test stage',manufacturer:'',model:'',category:'Custom Devices',domain:'video',code:'STG',
      sockets:[socket('out','Out','output','HDMI',['hdmi'],'Video',{capacity:3}),socket('ref','Sync','input','BNC',['ref'],'Reference',{side:'top'}),
        socket('power','Power','input','IEC C14',[],'Power',{side:'bottom',informational:true})]};
    const device=instantiate(profile,{x:0,y:0},[]);
    const mapping=new Map();
    device.projection=projectPorts(device,'full',mapping);
    const baseline=patchLayout(device)!;
    expect(baseline.columns).toEqual(['destination','output']);
    expect(baseline.left).toHaveLength(0);
    expect(baseline.top).toHaveLength(1);
    expect(baseline.bottom).toHaveLength(1);
    const key=device.id+'\u0000'+device.ports[0]!.id;
    mapping.set(key,[{}, {}, {}]);
    device.projection=projectPorts(device,'full',mapping);
    expect(patchLayout(device)!.right.find(row=>row.port)?.height).toBe(94);
  });

  it('recomputes an attached route on drag and reuses unrelated route objects',()=>{
    const page=productionDemo().pages[0]!;
    const mapping=deriveMapping(page);
    const devices=page.devices.map(device=>({...device,projection:projectPorts(device,'full',mapping)}));
    const wires=getWires(devices,page.cables);
    const origin=devices[0]!;
    const moved={...origin,at:{x:origin.at.x+40,y:origin.at.y+32}};
    const updated=moveWires(wires,moved,new Map(devices.map(device=>[device.id,device])),new Map(page.cables.map((cable,i)=>[cable.id,i])));
    expect(updated[0]!.points[0]).toEqual({x:wires[0]!.points[0]!.x+40,y:wires[0]!.points[0]!.y+32});
    expect(updated[1]).toBe(wires[1]);
    expect(deviceSize(moved)).toEqual(deviceSize(origin));
  });

  it('clamps both axes to complete content and keeps the requested size across display modes',()=>{
    const profile=manufacturerProfiles.find(item=>item.id==='blackmagic-videohub-40x40-12g')!;
    const original=instantiate(profile,{x:14,y:27},[]);
    const device={...original,projection:projectPorts(original,'full',new Map())};
    const initial=patchLayout(device)!;
    const request=resizePatch(device,initial,-1000,-10000);
    const resized={...device,nodeSize:request};
    const full=patchLayout(resized)!;
    expect(full.width).toBe(full.minWidth);
    expect(full.height).toBe(full.minHeight);
    expect(full.visible.size).toBe(original.ports.length);
    expect(portAnchor(resized,original.ports.find(port=>port.side==='bottom')!)!.y).toBe(resized.at.y+full.height);
    const preferred={...resized,nodeSize:{width:450,height:110}};
    const compact={...preferred,projection:projectPorts(preferred,'compact',new Map())};
    expect(deviceSize(compact)).toEqual({width:450,height:110});
    expect(deviceSize(preferred).height).toBeGreaterThan(1000);
    expect(compact.nodeSize).toBe(preferred.nodeSize);
  });

  it('persists size as an optional v4 device property without changing identifiers or cable references',()=>{
    const base=productionDemo();
    const page=base.pages[0]!,device=page.devices[0]!;
    const resized=applyCommand(base,{type:'resize',pageId:page.id,deviceId:device.id,size:{width:520,height:310}});
    expect(resized.revision).toBe(base.revision+1);
    expect(resized.pages[0]!.cables).toBe(page.cables);
    const restored=decodeProject(JSON.parse(JSON.stringify(resized)));
    expect(restored.pages[0]!.devices[0]).toMatchObject({id:device.id,nodeSize:{width:520,height:310},at:device.at});
    expect(restored.pages[0]!.devices[0]!.ports.map(port=>port.id)).toEqual(device.ports.map(port=>port.id));
    expect(applyCommand(resized,{type:'resize',pageId:page.id,deviceId:device.id,size:{width:520,height:310}})).toBe(resized);
    expect(applyCommand(resized,{type:'resize',pageId:page.id,deviceId:device.id}).pages[0]!.devices[0]!.nodeSize).toBeUndefined();
    expect(decodeProject(base).pages[0]!.devices[0]!.nodeSize).toBeUndefined();
  });

  it('positions readable captions off nodes, corner stubs and occupied caption space',()=>{
    const points=[{x:0,y:100},{x:20,y:100},{x:180,y:100},{x:200,y:100}];
    expect(labelPosition(points,64,[{x:-40,y:70,width:40,height:80},{x:200,y:70,width:40,height:80}])).toEqual({x:100,y:89});
    expect(labelPosition(points,64,[{x:50,y:70,width:100,height:27}])).toEqual({x:100,y:111});
    expect(labelPosition(points,64,[{x:50,y:70,width:100,height:60}])).toBeUndefined();
  });
});
