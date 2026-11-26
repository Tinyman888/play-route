import { describe, expect, it } from 'vitest';
import { instantiate, socket, type HardwareProfile } from '../src/domain/hardware';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { deviceSize, getWires, labelPosition, moveWires, portAnchor } from '../src/domain/geometry';
import { deriveMapping } from '../src/domain/mapping';
import { patchLayout } from '../src/domain/patch-layout';
import { projectPorts } from '../src/domain/port-view';
import { productionDemo } from '../src/domain/production-demo';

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
    expect(patchLayout(device)!.right.find(row=>row.port)?.height).toBe(86);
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

  it('positions readable captions off nodes, corner stubs and occupied caption space',()=>{
    const points=[{x:0,y:100},{x:20,y:100},{x:180,y:100},{x:200,y:100}];
    expect(labelPosition(points,64,[{x:-40,y:70,width:40,height:80},{x:200,y:70,width:40,height:80}])).toEqual({x:100,y:89});
    expect(labelPosition(points,64,[{x:50,y:70,width:100,height:27}])).toEqual({x:100,y:111});
    expect(labelPosition(points,64,[{x:50,y:70,width:100,height:60}])).toBeUndefined();
  });
});
