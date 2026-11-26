import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { applyCommand, validateLink } from '../src/domain/commands';
import { blankCustom, buildEquipment, customCopy, equipmentFormat, generateRule, newRule, readEquipment } from '../src/domain/custom-equipment';
import { instantiate } from '../src/domain/hardware';
import { manufacturerProfiles } from '../src/domain/manufacturers';
import { newProject } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';
import { productionDemo } from '../src/domain/production-demo';
import { LocalProjects } from '../src/persistence';

function custom(name='Portable switcher') {
  const rule=newRule(1);
  return buildEquipment({...blankCustom(),name,rules:[rule],sockets:generateRule(rule)});
}
const asFile=(value:unknown)=>new File([JSON.stringify(value)],'profile.playroute-device.json');

describe('personal equipment storage',()=>{
  it('keeps instances on their original revision, serializes concurrent writes, and protects used profiles from deletion',async()=>{
    const factory=new IDBFactory(), repo=await LocalProjects.open(factory);
    const first=custom();
    await repo.writeProfile({profile:first,expected:null});
    const start=newProject();
    const device=instantiate(first,{x:0,y:0},[]);
    const project=applyCommand(start,{type:'add-device',pageId:start.pages[0]!.id,device});
    await repo.save(project,null);
    const second={...first,version:2,name:'Updated switcher'};
    await repo.writeProfile({profile:second,expected:1});
    expect((await repo.list())[0]?.pages[0]?.devices[0]?.hardware?.version).toBe(1);
    expect((await repo.profiles())[0]?.version).toBe(2);
    await expect(repo.writeProfile({profile:{...first,version:2},expected:1})).rejects.toThrow(/another tab/);
    await expect(repo.writeProfile({id:first.id,expected:2})).rejects.toThrow(/used in a saved project/);
    const spare=custom('Spare switcher');
    await repo.writeProfile({profile:spare,expected:null});
    await repo.writeProfile({id:spare.id,expected:1});
    expect((await repo.profiles()).map(item=>item.id)).toEqual([first.id]);
    repo.close();
  });

  it('validates portable files and gives an imported manufacturer profile a separate, user-created identity',async()=>{
    const original=manufacturerProfiles[0]!;
    const decoded=await readEquipment(asFile({format:equipmentFormat,schemaVersion:1,profile:original,persistedCredential:'does-not-return'}));
    const copy=customCopy(decoded,[original.name],true);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe(original.name+' (2)');
    expect(copy.kind).toBe('custom');
    expect(copy.provenance?.scope).toBe('user-created');
    expect(decoded).not.toHaveProperty('persistedCredential');
    await expect(readEquipment(asFile({format:equipmentFormat,schemaVersion:2,profile:original}))).rejects.toThrow(/Unsupported equipment/);
    await expect(readEquipment(new File(['x'.repeat(1048577)],'oversize.json'))).rejects.toThrow(/1 MiB/);
    await expect(readEquipment(asFile({format:equipmentFormat,schemaVersion:1,profile:{...original,sockets:[original.sockets[0],original.sockets[0]]}}))).rejects.toThrow(/Duplicate/);
  });

  it('requires both ends of a custom connector to explicitly agree on a cable family',()=>{
    const a=custom(),b=custom('Target');
    const from=instantiate({...a,sockets:[{...a.sockets[0]!,connector:'Custom: Studio A',role:'output'}]},{x:0,y:0},[]);
    const to=instantiate({...b,sockets:[{...b.sockets[0]!,connector:'Custom: Studio B'}]},{x:0,y:0},[]);
    const page=newProject().pages[0]!;
    page.devices=[from,to];
    const left={deviceId:from.id,portId:from.ports[0]!.id},right={deviceId:to.id,portId:to.ports[0]!.id};
    expect(validateLink(page,left,right)).toMatchObject({ok:false,code:'connector'});
    from.ports[0]!.compatibility='Studio patch v1';
    to.ports[0]!.compatibility='Studio patch v1';
    expect(validateLink(page,left,right)).toMatchObject({ok:true,choices:['sdi3g']});
  });

  it('decodes the mixed production fixture without losing exact hardware or cable endpoints',()=>{
    const original=productionDemo();
    const restored=decodeProject(JSON.parse(JSON.stringify(original)));
    expect(restored.pages[0]!.devices).toHaveLength(11);
    expect(restored.pages[0]!.cables).toEqual(original.pages[0]!.cables);
    for(const device of restored.pages[0]!.devices){
      const previous=original.pages[0]!.devices.find(item=>item.id===device.id)!;
      expect(device.ports.map(port=>port.id)).toEqual(previous.ports.map(port=>port.id));
      expect(device.hardware?.kind).toBe(previous.hardware?.kind);
    }
  });
});
