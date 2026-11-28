import { expect,it } from 'vitest';
import { applyCommand } from '../src/domain/commands';
import { newProject } from '../src/domain/model';
import { layoutActions,planNodeLayout,type LayoutAction,type NodeBounds } from '../src/domain/node-layout';

const boxes:NodeBounds[]=[
  {id:'a',x:12.1234,y:10.125,width:70,height:40},
  {id:'b',x:240,y:180,width:113,height:51},
  {id:'c',x:490.1234,y:500.375,width:91,height:73},
];
const ids=new Set(boxes.map(box=>box.id));
const action=(id:LayoutAction['id'])=>layoutActions.find(action=>action.id===id)!;
function applyLayout(id:LayoutAction['id']){
  const result=planNodeLayout(boxes,ids,action(id));
  expect(result.reason).toBeUndefined();
  const positions=new Map(result.positions!.map(({id,at})=>[id,at]));
  return boxes.map(box=>({...box,...positions.get(box.id)}));
}

it.each([
  ['left','x','width',0,12.1234],
  ['horizontal-center','x','width',.5,296.6234],
  ['right','x','width',1,581.1234],
  ['top','y','height',0,10.125],
  ['vertical-middle','y','height',.5,291.75],
  ['bottom','y','height',1,573.375],
] as const)('aligns %s against the collective bounds without touching the other axis',(id,axis,size,factor,edge)=>{
  const other=axis==='x'?'y':'x';
  for(const [index,box] of applyLayout(id).entries()){
    expect(box[axis]+box[size]*factor).toBeCloseTo(edge,4);
    expect(box[other]).toBe(boxes[index]![other]);
  }
});

it.each([
  ['distribute-horizontal','x','width','y'],
  ['distribute-vertical','y','height','x'],
] as const)('preserves outer edges, ordering and equal edge gaps for %s',(id,axis,size,other)=>{
  const [a,b,c]=applyLayout(id);
  expect(a![axis]).toBe(boxes[0]![axis]);
  expect(c![axis]+c![size]).toBeCloseTo(boxes[2]![axis]+boxes[2]![size],4);
  expect(b![axis]-a![axis]-a![size]).toBeCloseTo(c![axis]-b![axis]-b![size],4);
  expect([a![other],b![other],c![other]]).toEqual(boxes.map(box=>box[other]));
});

it('blocks insufficient space, newly overlapping selected or unselected nodes, and too few nodes',()=>{
  const compressed=boxes.map((box,index)=>({...box,x:index*10}));
  expect(planNodeLayout(compressed,ids,action('distribute-horizontal')).reason).toMatch(/Not enough space/);
  expect(planNodeLayout(boxes,new Set(['a','b']),action('distribute-horizontal')).reason).toMatch(/three devices/);
  expect(planNodeLayout(boxes,new Set(['a']),action('left')).reason).toMatch(/two devices/);
  const sameRow=[boxes[0]!,{...boxes[1]!,y:10.125}];
  expect(planNodeLayout(sameRow,ids,action('left')).reason).toMatch(/overlap/);
  const obstacle={...boxes[1]!,id:'obstacle',x:20,y:185};
  expect(planNodeLayout([...boxes,obstacle],ids,action('left')).reason).toMatch(/overlap/);
  expect(planNodeLayout(applyLayout('left'),ids,action('left')).reason).toMatch(/Already arranged/);
});

it('commits layout as one revision, reuses cables and rejects stale or duplicate device IDs atomically',()=>{
  const base=newProject(),original=base.pages[0]!;
  const devices=boxes.map(({id,x,y})=>({id,name:id,code:id,category:'Computer',templateId:'test',at:{x,y},ports:[]}));
  const cable={id:'wire',from:{deviceId:'a',portId:'out'},to:{deviceId:'b',portId:'in'},signal:'hdmi'};
  const project={...base,pages:[{...original,cables:[cable],devices}]};
  const command={type:'layout-devices' as const,pageId:original.id,positions:[{id:'a',at:{x:15.1357,y:10.125}}]};
  const next=applyCommand(project,command);
  expect(next.revision).toBe(project.revision+1);
  expect(next.pages[0]!.devices[0]!.at).toEqual(command.positions[0]!.at);
  expect(next.pages[0]!.devices[1]).toBe(devices[1]);
  expect(next.pages[0]!.cables).toBe(project.pages[0]!.cables);
  expect(applyCommand(next,command)).toBe(next);
  expect(()=>applyCommand(project,{...command,positions:[...command.positions,{id:'missing',at:{x:0,y:0}}]})).toThrow();
  expect(()=>applyCommand(project,{...command,positions:[...command.positions,...command.positions]})).toThrow();
  expect(devices[0]!.at).toEqual({x:12.1234,y:10.125});
});
