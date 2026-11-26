import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { applyCommand } from '../src/domain/commands';
import { instantiate, reviseDevice } from '../src/domain/hardware';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { cableCaption, deriveMapping, mappingFor } from '../src/domain/mapping';
import { newProject } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';
import { productionDemo } from '../src/domain/production-demo';
import { LocalProjects } from '../src/persistence';

describe('M1.4 instance annotations',()=>{
  it('keeps the cable identity, direct source mapping and receiver note independently',()=>{
    let project=productionDemo();
    const page=project.pages[0]!;
    const cable=page.cables[0]!;
    const receiver=page.devices.find(device=>device.id===cable.to.deviceId)!;
    const input=receiver.ports.find(port=>port.id===cable.to.portId)!;
    const port=(endpoint:typeof cable.to)=>project.pages[0]!.devices.find(d=>d.id===endpoint.deviceId)!.ports.find(p=>p.id===endpoint.portId)!;
    const update=(field:'signalLabel'|'notes',value:string,endpoint=cable.from)=>{
      project=applyCommand(project,{type:'annotate-port',pageId:page.id,endpoint,field,value});
    };
    update('signalLabel',' KEY ');
    update('signalLabel','Local patch role',cable.to);
    update('notes','Primary <strong>key</strong>.\nCheck during rehearsal.',cable.to);
    const current=project.pages[0]!;
    expect(current.cables).toBe(page.cables);
    expect(port(cable.to).signalLabel).toBe('Local patch role');
    const mapped=deriveMapping(current);
    expect(mappingFor(mapped,receiver,input)[0]).toMatchObject({direction:'Source',signalLabel:'KEY',deviceName:'PC CG Main'});
    const downstream=current.cables.find(item=>item.from.deviceId===receiver.id)!;
    expect(cableCaption(downstream)).toBeUndefined();
    expect(cableCaption(cable)).toBeUndefined();
    expect(cableCaption({...cable,name:'Studio tie'})).toBe('Studio tie');
    project=applyCommand(project,{type:'annotate-cable',pageId:page.id,cableId:cable.id,label:'Tie 001'});
    expect(cableCaption(project.pages[0]!.cables[0]!)).toBe('Tie 001');
    const restored=decodeProject(JSON.parse(JSON.stringify(project)));
    expect(restored.pages[0]!.cables[0]).toMatchObject({id:cable.id,label:'Tie 001'});
    expect(restored.pages[0]!.devices.find(d=>d.id===receiver.id)?.ports.find(p=>p.id===input.id)?.notes).toBe(port(cable.to).notes);
    expect(()=>update('signalLabel','x'.repeat(81))).toThrow(/80/);
    update('notes','',cable.to);
    expect(port(cable.to).notes).toBeUndefined();
  });

  it('keeps header, port notes and signal label on matching sockets during a profile upgrade',()=>{
    const template=manufacturerProfiles[0]!;
    const original=instantiate(template,{x:1,y:2},[]);
    let draft=newProject();
    const pageId=draft.pages[0]!.id;
    draft=applyCommand(draft,{type:'add-device',pageId,device:original});
    draft=applyCommand(draft,{type:'header-color',pageId,deviceId:original.id,color:'#FF8800'});
    const endpoint={deviceId:original.id,portId:original.ports[0]!.id};
    draft=applyCommand(draft,{type:'annotate-port',pageId,endpoint,field:'notes',value:'Dedicated feed'});
    const device=draft.pages[0]!.devices[0]!;
    const revised=reviseDevice(device,template);
    expect(revised.headerColor).toBe('#ff8800');
    expect(revised.ports[0]).toMatchObject({id:endpoint.portId,notes:'Dedicated feed'});
    expect(template.sockets[0]).not.toHaveProperty('notes');
    expect(decodeProject(draft).pages[0]!.devices[0]!.hardware?.kind).toBe('manufacturer');
  });

  it('keeps presentation preferences through independent storage updates and portable copies',async()=>{
    const repo=await LocalProjects.open(new IDBFactory());
    await repo.saveWorkspace({presentation:{id:'project',value:{modes:{one:'full'}}}});
    await repo.saveWorkspace({views:{'project:page':{x:10,y:25,zoom:1}}});
    await repo.saveWorkspace({presentation:{id:'project',value:{modes:{two:'compact'},cableLabels:false}}});
    expect((await repo.workspace()).presentation).toEqual({project:{modes:{one:'full',two:'compact'},cableLabels:false}});
    const project=productionDemo();
    const id=project.pages[0]!.devices[0]!.id;
    const decoded=decodeProject({...project,schemaVersion:3,presentation:{modes:{[id]:'full',missing:'connected'},cableLabels:false}});
    expect(decoded.presentation).toEqual({modes:{[id]:'full'},cableLabels:false});
    expect(decoded.pages[0]!.cables).toEqual(project.pages[0]!.cables);
    repo.close();
  });
});
