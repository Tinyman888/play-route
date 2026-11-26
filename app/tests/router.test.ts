import { describe,expect,it } from 'vitest';
import { getRouteScene, moveWires, portAnchor, type Wire } from '../src/domain/geometry';
import { type Cable, type Device, type Point, type Port, type Side, newPage } from '../src/domain/model';
import { roundedRoute, routeBox, routeOrthogonal, pathCrossesBox, type RouteBox, type Terminal } from '../src/domain/router';
import { esportsDemo } from '../src/domain/esports-demo';
import { deriveMapping } from '../src/domain/mapping';
import { projectPorts } from '../src/domain/port-view';

const terminal=(id:string,x:number,y:number,side:Side):Terminal=>({id,point:{x,y},side});
const obstacle=(id:string,x:number,y:number,width:number,height:number)=>routeBox(id,{x,y},{width,height});
const axis=(a:Point,b:Point)=>a.x===b.x||a.y===b.y;
const pair=[obstacle('left',0,0,120,100),obstacle('right',500,100,120,100)];
function expectClear(points:Point[],boxes:RouteBox[],from:Terminal,to:Terminal){
  expect(points[0]).toEqual(from.point);
  expect(points.at(-1)).toEqual(to.point);
  const outward=(point:Point,anchor:Terminal)=>{
    const {x,y}=anchor.point;
    if(anchor.side==='left'||anchor.side==='right'){
      expect(point.y).toBe(y);
      expect((point.x-x)*(anchor.side==='right'?1:-1)).toBeGreaterThanOrEqual(12);
    }else{
      expect(point.x).toBe(x);
      expect((point.y-y)*(anchor.side==='bottom'?1:-1)).toBeGreaterThanOrEqual(12);
    }
  };
  outward(points[1]!,from);
  outward(points.at(-2)!,to);
  for(let i=1;i<points.length;i++){
    const segment=[points[i-1]!,points[i]!];
    expect(axis(segment[0]!,segment[1]!)).toBe(true);
    for(const b of boxes){
      if(i===1&&b.id===from.id||i===points.length-1&&b.id===to.id)continue;
      expect(pathCrossesBox(segment,b),b.id+' intersected segment '+JSON.stringify(segment)).toBe(false);
    }
  }
}

describe('Intelligent orthogonal routing',()=>{
  it.each([
    ['standard',terminal('left',120,50,'right'),terminal('right',500,150,'left'),pair],
    ['reverse',terminal('right',620,150,'right'),terminal('left',0,50,'left'),pair],
    ['single obstacle',terminal('left',120,50,'right'),terminal('right',500,150,'left'),[...pair,obstacle('block',255,20,110,150)]],
    ['multiple obstacles',terminal('left',120,50,'right'),terminal('right',500,150,'left'),[...pair,obstacle('block',195,20,65,155),obstacle('block2',305,-15,70,198),obstacle('block3',401,90,65,195)]],
    ['top and bottom sides',terminal('lower',160,310,'top'),terminal('upper',285,200,'bottom'),[obstacle('lower',120,310,100,80),obstacle('upper',230,100,100,100)]],
    ['narrow orthogonal gap',terminal('left',120,50,'right'),terminal('right',148,50,'left'),[obstacle('left',0,0,120,100),obstacle('right',148,0,120,100)]],
  ] as const)('%s respects exact port directions and padded obstacles',(_,from,to,boxes)=>{
    const route=routeOrthogonal(from,to,[...boxes]);
    expect(route.status.state).toBe('routed');
    expectClear(route.points!,[...boxes],from,to);
  });
  it('uses separate 8-unit tracks for four forward and reverse lanes',()=>{
    const direct:number[]=[],reverse:number[]=[];
    for(let i=0;i<4;i++){
      const forward=routeOrthogonal(terminal('left',120,25+i*14,'right'),terminal('right',500,124+i*14,'left'),pair,i,(i-1.5)*8);
      expect(forward.status.state).toBe('routed');
      direct.push(forward.points![2]!.x);
      const back=routeOrthogonal(terminal('right',620,125+i*14,'right'),terminal('left',0,22+i*14,'left'),pair,i,(i-1.5)*8);
      expect(back.status.state).toBe('routed');
      const horizontals=back.points!.filter((point,index)=>index&&point.y===back.points![index-1]!.y&&Math.abs(point.x-back.points![index-1]!.x)>600);
      reverse.push(horizontals[0]!.y);
    }
    expect(direct.slice(1).map((lane,i)=>lane-direct[i]!)).toEqual([8,8,8]);
    expect(new Set(reverse).size).toBe(4);
  });
  it('returns a blocked port diagnostic for overlap and leaves the live geometry as a preview',()=>{
    const from=terminal('left',120,50,'right'),to=terminal('right',500,150,'left');
    expect(routeOrthogonal(from,to,[...pair,obstacle('blocker',116,10,110,100)])).toMatchObject({
      status:{state:'blocked',reason:'port-blocked',blocker:'blocker'},
    });
    const walls=[obstacle('wall1',180,-60,80,140),obstacle('wall2',180,90,80,130)];
    expect(routeOrthogonal(from,to,[...pair,...walls]).status.state).toBe('routed');
  });
  it('allows independent crossings without adding synthetic junctions',()=>{
    const routes=[
      routeOrthogonal(terminal('a',100,250,'right'),terminal('b',500,250,'left'),[]),
      routeOrthogonal(terminal('c',300,50,'bottom'),terminal('d',300,450,'top'),[]),
    ];
    for(const route of routes){
      expect(route.status.state).toBe('routed');
      expect(route.points).not.toContainEqual({x:300,y:250});
    }
  });
  it('retains wire objects after unrelated edits and refines routes when a moved or resized device enters a corridor',()=>{
    const port=(name:string,side:Side):Port=>({id:name,label:name,side,role:side==='right'?'output':'input',order:0,capacity:1,connector:'HDMI',capabilities:['hdmi']});
    const equipment=(name:string,x:number,y:number,ports:Port[])=>({id:name,name,templateId:'test',code:name,category:'Test',at:{x,y},ports});
    const output=equipment('output',0,50,[port('send','right')]),input=equipment('input',600,50,[port('receive','left')]);
    const remote=equipment('remote',265,270,[]);
    const link:Cable={id:'link',signal:'hdmi',from:{deviceId:output.id,portId:'send'},to:{deviceId:input.id,portId:'receive'}};
    const baseline=getRouteScene([output,input,remote],[link]);
    const far={...remote,at:{x:275,y:400}};
    const unchanged=getRouteScene([output,input,far],[link],baseline);
    expect(unchanged.wires[0]).toBe(baseline.wires[0]);
    expect(unchanged.computed).toBe(0);
    const moving={...remote,at:{x:260,y:80}};
    const during=moveWires(baseline.wires,moving,new Map([[output.id,output],[input.id,input],[remote.id,remote]]),new Map([[link.id,0]]));
    expect(during[0]?.route?.state).toBe('provisional');
    const after=getRouteScene([output,input,moving],[link],unchanged);
    expect(after.wires[0]?.route?.state).toBe('routed');
    expect(after.wires[0]?.points).not.toEqual(baseline.wires[0]?.points);
    expect(after.computed).toBe(1);
    const sized:Device={...remote,ports:[port('unused','left')]};
    sized.projection=projectPorts(sized,'full',new Map());
    const above={...sized,at:{x:258,y:-350}};
    const beforeResize=getRouteScene([output,input,above],[link]);
    const expanded={...above,nodeSize:{height:530}};
    const afterResize=getRouteScene([output,input,expanded],[link],beforeResize);
    expect(afterResize.computed).toBe(1);
    expect(afterResize.wires[0]?.route?.state).toBe('routed');
    expect(afterResize.wires[0]?.points).not.toEqual(beforeResize.wires[0]?.points);
  });
  it('routes a synthetic ATEM and Videohub cluster and matches every physical endpoint',()=>{
    const page=esportsDemo().pages[0]??newPage();
    const mapping=deriveMapping(page);
    const devices=page.devices.map(device=>({...device,projection:projectPorts(device,/ATEM|Videohub/.test(device.name)?'full':'connected',mapping)}));
    const {wires,boxes}=getRouteScene(devices,page.cables);
    const routed=wires.filter(wire=>wire.route?.state==='routed');
    expect(wires).toHaveLength(22);
    expect(routed.length).toBeGreaterThanOrEqual(17);
    for(const wire of routed){
      const find=(end:Wire['cable']['from'])=>{
        const d=devices.find(device=>device.id===end.deviceId)!;
        const port=d.ports.find(p=>p.id===end.portId)!;
        const point=portAnchor(d,port);
        return terminal(d.id,point.x,point.y,port.side);
      };
      expectClear(wire.points,[...boxes.values()],find(wire.cable.from),find(wire.cable.to));
    }
  });
  it('rounds the orthogonal route with radius limited by neighboring segments',()=>{
    const d=roundedRoute([{x:0,y:0},{x:66,y:0},{x:66,y:5},{x:90,y:5}]);
    expect(d).toBe('M0 0 L63.5 0 Q66 0 66 2.5 L66 2.5 Q66 5 68.5 5 L90 5');
  });
});
