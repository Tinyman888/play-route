import { expect,it } from 'vitest';
import { deviceSize,getRouteScene,portAnchor } from '../src/domain/geometry';
import { inspectLanePair,LaneReservations } from '../src/domain/lane-routing';
import { pathCrossesBox,routeBox,routeOrthogonal,roundedRoute } from '../src/domain/router';
import type { Cable,Device,Role } from '../src/domain/model';

function station(id:string,x:number,y:number,role:Role,count=1):Device{
  return {id,templateId:'routing-fixture',name:id,code:id,category:'Video',at:{x,y},
    ports:Array.from({length:count},(_,i)=>({id:'sdi-'+i,role,side:role==='output'?'right':'left',
      order:i,label:'SDI '+i,capacity:i===0?4:1,capabilities:['sdi3g'],connector:'BNC'}))};
}
const cable=(id:string,a:Device,b:Device,from=0,to=0):Cable=>({id,from:{deviceId:a.id,portId:'sdi-'+from},to:{deviceId:b.id,portId:'sdi-'+to},signal:'sdi3g'});

it('routes independent reverse pairs with separate centerlines, exact anchors and permitted crossings',()=>{
  const devices=[station('A',0,0,'output'),station('B',0,200,'output'),station('C',600,0,'input'),station('D',600,200,'input')];
  const cables=[cable('patch-1',devices[0]!,devices[3]!),cable('patch-2',devices[1]!,devices[2]!)];
  const scene=getRouteScene(devices,cables);
  const [one,two]=scene.wires;
  expect(scene.wires.map(wire=>wire.route?.state)).toEqual(['routed','routed']);
  const result=inspectLanePair(one!.points,two!.points);
  expect(result.overlap).toBe(0);
  expect(result.crossings).toBeGreaterThan(0);
  expect(one!.points[0]).toEqual(portAnchor(devices[0]!,devices[0]!.ports[0]!));
  expect(two!.points.at(-1)).toEqual(portAnchor(devices[2]!,devices[2]!.ports[0]!));
  expect(roundedRoute(one!.points)).toContain(' Q');
  for(const device of devices){
    const box=routeBox(device.id,device.at,deviceSize(device),0);
    expect(scene.wires.every(wire=>!pathCrossesBox(wire.points,box))).toBe(true);
  }
  expect(getRouteScene(devices,cables).wires).toEqual(scene.wires);
});

it('reserves independent ordered lanes in a dense shared corridor and retains unaffected route identities',()=>{
  const source=station('Router',0,30,'output',8),target=station('Switcher',720,150,'input',8);
  const obstruction=station('Rack',330,90,'input',2);
  const devices=[source,target,obstruction];
  const cables=source.ports.map((_,i)=>cable('line-'+i,source,target,i,i));
  const previous=getRouteScene(devices,cables.slice(0,7));
  const scene=getRouteScene(devices,cables,previous);
  expect(scene.computed).toBe(1);
  expect(scene.wires.slice(0,7).every((wire,i)=>wire===previous.wires[i])).toBe(true);
  expect(scene.wires.every(wire=>wire.route?.state==='routed')).toBe(true);
  scene.wires.forEach((one,i)=>scene.wires.slice(i+1).forEach(two=>{
    expect(inspectLanePair(one.points,two.points).clearance).toBeGreaterThanOrEqual(scene.spacing);
  }));
  const edit=getRouteScene([...devices,station('Other',2500,2500,'output')],cables,scene);
  expect(edit.computed).toBe(0);
  expect(edit.wires).toEqual(scene.wires);
});

it('shares only a true common terminal stub and flags an impossible coincident independent terminal',()=>{
  const turns=new LaneReservations(10);
  const first={id:'source',point:{x:0,y:0},side:'right'} as const;
  const ends={from:'one-port',to:'destination-A'};
  const a=routeOrthogonal(first,{id:'dest-A',point:{x:320,y:0},side:'left'},[],0,0,turns,ends);
  turns.reserve(a.points!,ends);
  const b=routeOrthogonal(first,{id:'dest-B',point:{x:320,y:90},side:'left'},[],1,10,turns,{from:'one-port',to:'destination-B'});
  expect(b.status.state).toBe('routed');
  expect(inspectLanePair(a.points!,b.points!,{...ends,other:{from:'one-port',to:'destination-B'}}).overlap).toBe(0);
  const impossible=routeOrthogonal(first,{id:'dest-C',point:{x:320,y:180},side:'left'},[],1,10,turns,{from:'other-port'});
  expect(impossible.status).toEqual({state:'blocked',reason:'lane-conflict'});
});

it('keeps the cable in a dense Compact conflict and recovers after reopening physical port rows',()=>{
  const left=station('left',0,0,'output',2),right=station('right',530,0,'input',2);
  left.projection={mode:'compact',visible:[],counts:new Map([['sdi-0',1],['sdi-1',1]])};
  right.projection={mode:'compact',visible:[],counts:new Map([['sdi-0',1],['sdi-1',1]])};
  const cables=[cable('a',left,right),cable('b',left,right,1,1)];
  const scene=getRouteScene([left,right],cables);
  expect(scene.wires).toHaveLength(2);
  expect(scene.wires[1]?.route).toEqual({state:'blocked',reason:'lane-conflict'});
  const reopened=getRouteScene([{...left,projection:undefined},{...right,projection:undefined}],cables,scene);
  expect(reopened.wires.every(wire=>wire.route?.state==='routed')).toBe(true);
  expect(reopened.wires.map(wire=>wire.cable)).toEqual(cables);
});
