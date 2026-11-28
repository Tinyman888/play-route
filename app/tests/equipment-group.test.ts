import { expect,it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { LocalProjects } from '../src/persistence';
import { applyCommand } from '../src/domain/commands';
import { newProject,type EquipmentGroup,type Project } from '../src/domain/model';
import { decodeProject } from '../src/domain/portable';

function fixture(){
  const project=newProject(),page=project.pages[0]!;
  page.devices=['a','b','c','d'].map((id,index)=>({
    id,code:id,name:id,category:'Video',templateId:'fixture',at:{x:index*500,y:index*80},ports:[],
  }));
  return {project,page,group:{id:'g',name:'Control',deviceIds:['a','b'],color:'#19bc80'} satisfies EquipmentGroup};
}

it('persists optional group metadata across project versions and validates imported ownership',()=>{
  const {project,page,group}=fixture();
  for(const schemaVersion of [1,2,3,4]){
    const pages=schemaVersion===1?[{id:page.id,name:page.title,equipment:page.devices.map(device=>({
      id:device.id,name:device.name,code:device.code,type:device.category,position:device.at,ports:[],
    })),connections:[],groups:[{id:"legacy",name:"Legacy metadata"}]}]:project.pages;
    const decoded=decodeProject({...project,schemaVersion,pages});
    expect(decoded.schemaVersion).toBe(4);
    expect(decoded.pages[0]!.equipmentGroups).toBeUndefined();
    expect(decoded.pages[0]!.devices.map(({id,at})=>({id,at}))).toEqual(page.devices.map(({id,at})=>({id,at})));
  }
  const grouped=applyCommand(project,{type:'save-group',pageId:page.id,group});
  const imported=decodeProject(JSON.parse(JSON.stringify(grouped)));
  expect(imported.pages[0]!.equipmentGroups).toEqual([group]);
  const invalid=(groups:EquipmentGroup[])=>decodeProject({...grouped,pages:[{...page,equipmentGroups:groups}]});
  expect(()=>invalid([group,{...group,id:'other',deviceIds:['b','c']}])).toThrow(/membership/);
  expect(()=>invalid([{...group,deviceIds:['b','missing']}])).toThrow(/membership/);
  expect(()=>invalid([{...group,deviceIds:['a','a']}])).toThrow(/membership/);
  expect(()=>invalid([group,{...group,deviceIds:['c','d']}])).toThrow(/Duplicate group ID/);
});

it('moves, edits, ungroups and prunes orphan references with one revision per command',()=>{
  const {project,page,group}=fixture();
  const run=(state:Project,action:Parameters<typeof applyCommand>[1])=>applyCommand(state,action);
  const grouped=run(project,{type:'save-group',pageId:page.id,group});
  const moved=run(grouped,{type:'move-devices',pageId:page.id,ids:group.deviceIds,delta:{x:24,y:48}});
  expect(moved.pages[0]!.equipmentGroups).toBe(grouped.pages[0]!.equipmentGroups);
  expect(moved.pages[0]!.cables).toBe(page.cables);
  expect(moved.pages[0]!.devices[0]!.at).toEqual({x:24,y:48});
  const edited=run(moved,{type:'save-group',pageId:page.id,group:{...group,deviceIds:['a','b','c']}});
  const pruned=run(edited,{type:'remove',pageId:page.id,kind:'device',id:'a'});
  expect(pruned.pages[0]!.equipmentGroups?.[0]?.deviceIds).toEqual(['b','c']);
  expect(run(pruned,{type:'remove-devices',pageId:page.id,ids:['c']}).pages[0]!.equipmentGroups).toBeUndefined();
  const ungrouped=run(edited,{type:'remove-group',pageId:page.id,groupId:group.id});
  expect(ungrouped.revision).toBe(edited.revision+1);
  expect(ungrouped.pages[0]!.equipmentGroups).toBeUndefined();
  expect(ungrouped.pages[0]!.devices).toBe(edited.pages[0]!.devices);
});


it('reopens existing ungrouped local data and saves a version-four group without a database upgrade',async()=>{
  const factory=new IDBFactory(), {project,page,group}=fixture();
  const old={...project,schemaVersion:2 as const};
  const first=await LocalProjects.open(factory);
  await first.save(old,null);
  first.close();
  const reopened=await LocalProjects.open(factory);
  const migrated=decodeProject((await reopened.list())[0]);
  const grouped=applyCommand(migrated,{type:'save-group',pageId:page.id,group});
  await reopened.save(grouped,migrated.revision);
  reopened.close();
  const last=await LocalProjects.open(factory);
  try{
    expect(decodeProject((await last.list())[0]).pages[0]!.equipmentGroups).toEqual([group]);
  }finally{last.close();}
});
