import type { EscapeEnds, LaneReservations } from './lane-routing';
import type { Point, Side, Size } from './model';

export type RouteBox={id:string;left:number;right:number;top:number;bottom:number};
export type Terminal={id:string;point:Point;side:Side};
export type RouteStatus={state:'routed'|'blocked'|'provisional';reason?:'port-blocked'|'no-clear-route'|'lane-conflict'|'dragging';blocker?:string};
export const routeClearance=12;
export const cornerRadius=6;
const normals:Record<Side,Point>={right:{x:1,y:0},bottom:{x:0,y:1},left:{x:-1,y:0},top:{x:0,y:-1}};
const headings:Side[]=['right','bottom','left','top'];
const distance=(a:Point,b:Point)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const same=(a:Point,b:Point)=>a.x===b.x&&a.y===b.y;
const direction=(a:Point,b:Point)=>a.x===b.x?(a.y<b.y?1:3):(a.x<b.x?0:2);
const between=(value:number,min:number,max:number)=>value>min&&value<max;
const overlap=(a:number,b:number,min:number,max:number)=>Math.max(Math.min(a,b),min)<Math.min(Math.max(a,b),max);

export function routeBox(id:string,at:Point,size:Size,padding=routeClearance):RouteBox{
  return {id,left:at.x-padding,right:at.x+size.width+padding,top:at.y-padding,bottom:at.y+size.height+padding};
}

export function crossesBox(a:Point,b:Point,box:RouteBox){
  if(a.y===b.y)return between(a.y,box.top,box.bottom)&&overlap(a.x,b.x,box.left,box.right);
  if(a.x===b.x)return between(a.x,box.left,box.right)&&overlap(a.y,b.y,box.top,box.bottom);
  return true;
}
export function pathCrossesBox(points:Point[],box:RouteBox){
  return points.some((point,i)=>i>0&&crossesBox(points[i-1]!,point,box));
}

const clear=(a:Point,b:Point,boxes:RouteBox[])=>!boxes.some(box=>crossesBox(a,b,box));
function stub(port:Terminal){
  const step=normals[port.side];
  return {x:port.point.x+step.x*routeClearance,y:port.point.y+step.y*routeClearance};
}

function simplify(points:Point[]){
  const result:Point[]=[];
  for(const point of points){
    const end=result.at(-1);
    if(end&&same(end,point))continue;
    const previous=result.at(-2);
    if(previous&&end&&direction(previous,end)===direction(end,point))result.pop();
    result.push(point);
  }
  return result;
}

type AllowsLane=(a:Point,b:Point)=>boolean;
function validCandidate(points:Point[],fromHeading:number,toHeading:number,boxes:RouteBox[],lane?:AllowsLane){
  return points.every((end,i)=>{
    if(!i)return true;
    const start=points[i-1]!,heading=direction(start,end);
    if(i===1&&heading===(fromHeading+2)%4)return false;
    if(i===points.length-1&&heading===toHeading)return false;
    if(i>1&&heading===(direction(points[i-2]!,start)+2)%4)return false;
    return (!lane||lane(start,end))&&clear(start,end,boxes);
  });
}

function routeScore(points:Point[],startDirection:number,endDirection:number){
  let score=0,heading=startDirection;
  for(let i=1;i<points.length;i++){
    const a=points[i-1]!,b=points[i]!,next=direction(a,b);
    score+=distance(a,b)+(next===heading?0:18);
    heading=next;
  }
  return score+(heading===endDirection?0:18);
}

function coordinates(values:number[]){
  return [...new Set(values)].sort((a,b)=>a-b);
}
type Step={id:number;cost:number;score:number};
const better=(a:Step,b:Step)=>a.score<b.score||a.score===b.score&&(a.cost>b.cost||a.cost===b.cost&&a.id<b.id);
class Frontier{
  private steps:Step[]=[];
  get size(){return this.steps.length;}
  push(step:Step){
    let i=this.steps.length;
    this.steps.push(step);
    while(i>0){
      const parent=(i-1)>>1;
      if(!better(step,this.steps[parent]!))break;
      this.steps[i]=this.steps[parent]!;
      i=parent;
    }
    this.steps[i]=step;
  }
  take(){
    const first=this.steps[0]!;
    const end=this.steps.pop()!;
    if(this.steps.length===0)return first;
    let i=0;
    while(i*2+1<this.steps.length){
      let child=i*2+1;
      if(child+1<this.steps.length&&better(this.steps[child+1]!,this.steps[child]!))child++;
      if(!better(this.steps[child]!,end))break;
      this.steps[i]=this.steps[child]!;
      i=child;
    }
    this.steps[i]=end;
    return first;
  }
}

function throughTracks(a:Point,b:Point,startDirection:number,endDirection:number,boxes:RouteBox[],window:RouteBox,lane?:AllowsLane,tracks?:ReturnType<LaneReservations['tracks']>){
  const xs=coordinates([a.x,b.x,window.left,window.right,...(tracks?.x??[]),...boxes.flatMap(box=>[box.left,box.right]).filter(x=>between(x,window.left,window.right))]);
  const ys=coordinates([a.y,b.y,window.top,window.bottom,...(tracks?.y??[]),...boxes.flatMap(box=>[box.top,box.bottom]).filter(y=>between(y,window.top,window.bottom))]);
  const nx=xs.length, total=nx*ys.length;
  if(total>18_000)return;
  const first=(ys.indexOf(a.y)*nx+xs.indexOf(a.x))*4+startDirection;
  const goal=ys.indexOf(b.y)*nx+xs.indexOf(b.x);
  const best=new Float64Array(total*4).fill(Infinity);
  const parents=new Int32Array(total*4).fill(-1);
  const queue=new Frontier();
  const point=(cell:number)=>({x:xs[cell%nx]!,y:ys[Math.floor(cell/nx)]!});
  best[first]=0;
  queue.push({id:first,cost:0,score:distance(a,b)});
  let checks=0;
  while(queue.size&&checks++<2600){
    const {id,cost}=queue.take();
    if(cost!==best[id])continue;
    const cell=id>>2,heading=id%4;
    if(cell===goal){
      let step=id;
      const points:Point[]=[];
      while(step>=0){points.push(point(step>>2));step=parents[step]!;}
      return simplify(points.reverse());
    }
    const at=point(cell),ix=cell%nx,iy=Math.floor(cell/nx);
    for(let next=0;next<4;next++){
      if(next===(heading+2)%4)continue;
      const step=normals[headings[next]!],x=ix+step.x,y=iy+step.y;
      if(x<0||x>=nx||y<0||y>=ys.length)continue;
      const nextCell=y*nx+x;
      if(nextCell===goal&&next===endDirection)continue;
      const target=point(nextCell);
      if(lane&&!lane(at,target)||!clear(at,target,boxes))continue;
      const nextId=nextCell*4+next;
      const price=cost+distance(at,target)+(next===heading?0:18)+(nextCell===goal&&next!==(endDirection+2)%4?18:0);
      if(price>=best[nextId]!)continue;
      best[nextId]=price;parents[nextId]=id;
      queue.push({id:nextId,cost:price,score:price+distance(target,b)});
    }
  }
}

const routeBounds=(a:Point,b:Point,id:string,margin:number):RouteBox=>({id,left:Math.min(a.x,b.x)-margin,right:Math.max(a.x,b.x)+margin,top:Math.min(a.y,b.y)-margin,bottom:Math.max(a.y,b.y)+margin});
const boxesMeet=(a:RouteBox,b:RouteBox)=>a.left<=b.right&&a.right>=b.left&&a.top<=b.bottom&&a.bottom>=b.top;
const channelX=(a:Point,b:Point,x:number)=>[a,{x,y:a.y},{x,y:b.y},b];
const channelY=(a:Point,b:Point,y:number)=>[a,{x:a.x,y},{x:b.x,y},b];

export function routeOrthogonal(from:Terminal,to:Terminal,obstacles:RouteBox[],rank=0,spread=0,reservations?:LaneReservations,ends?:EscapeEnds):{points?:Point[];status:RouteStatus}{
  const a=stub(from),b=stub(to);
  const fromDirection=headings.indexOf(from.side),toDirection=headings.indexOf(to.side);
  const blocker=obstacles.find(box=>(box.id!==from.id&&crossesBox(from.point,a,box))||(box.id!==to.id&&crossesBox(b,to.point,box)));
  if(blocker)return {status:{state:'blocked',reason:'port-blocked',blocker:blocker.id}};
  if(reservations&&(!reservations.allows(from.point,a,ends?.from)||!reservations.allows(b,to.point,ends?.to)))
    return {status:{state:'blocked',reason:'lane-conflict'}};
  let occupied=false;
  const available=reservations?((start:Point,end:Point)=>{
    const valid=reservations.allows(start,end,undefined,ends);
    occupied ||= !valid;
    return valid;
  }):undefined;
  if((a.x===b.x||a.y===b.y)&&validCandidate(simplify([a,b]),fromDirection,toDirection,obstacles,available)){
    return {points:same(a,b)?[from.point,a,to.point]:[from.point,a,b,to.point],status:{state:'routed'}};
  }
  const terminalBoxes=obstacles.filter(box=>box.id===from.id||box.id===to.id);
  const lane=Math.min(rank,24)*8;
  const initial=routeBounds(a,b,'initial',64+Math.abs(spread));
  const relevant=obstacles.filter(box=>boxesMeet(box,initial)||terminalBoxes.includes(box));
  const left=Math.min(a.x,b.x,...relevant.map(box=>box.left))-lane;
  const right=Math.max(a.x,b.x,...relevant.map(box=>box.right))+lane;
  const top=Math.min(a.y,b.y,...relevant.map(box=>box.top))-lane;
  const bottom=Math.max(a.y,b.y,...relevant.map(box=>box.bottom))+lane;
  const middleX=Math.max(Math.min(a.x,b.x),Math.min(Math.max(a.x,b.x),(a.x+b.x)/2+spread));
  const middleY=Math.max(Math.min(a.y,b.y),Math.min(Math.max(a.y,b.y),(a.y+b.y)/2+spread));
  const candidates=[
    channelX(a,b,middleX),channelY(a,b,middleY),
    [a,{x:a.x,y:b.y},b],[a,{x:b.x,y:a.y},b],
    channelX(a,b,left),channelX(a,b,right),channelY(a,b,top),channelY(a,b,bottom),
  ];
  if(fromDirection%2===toDirection%2){
    const extA={x:a.x+normals[from.side].x*lane,y:a.y+normals[from.side].y*lane};
    const extB={x:b.x+normals[to.side].x*lane,y:b.y+normals[to.side].y*lane};
    candidates.push(...(fromDirection%2?[left,right].map(x=>[a,...channelX(extA,extB,x),b]):[top,bottom].map(y=>[a,...channelY(extA,extB,y),b])));
  }
  let best:Point[]|undefined,bestScore=Infinity,bestCrossings=0;
  function consider(options:Point[][]){
    for(const candidate of options){
      const points=simplify(candidate);
      if(!validCandidate(points,fromDirection,toDirection,obstacles,available))continue;
      const base=routeScore(points,fromDirection,(toDirection+2)%4);
      if(base>=bestScore)continue;
      let crossings=0;
      if(reservations){
        for(let index=1;index<points.length&&crossings<6;index++){
          crossings+=reservations.crossings(points[index-1]!,points[index]!,6-crossings);
        }
      }
      const score=base+crossings*30;
      if(score<bestScore){best=points;bestScore=score;bestCrossings=crossings;}
    }
  }
  consider(candidates);
  if(reservations&&(bestCrossings>0||!best&&occupied)){
    const step=reservations.spacing;
    const offsets=[-1,1,-2,2,-3,3,-4,4,-6,6];
    consider(offsets.flatMap(offset=>[
      channelX(a,b,middleX+offset*step),channelY(a,b,middleY+offset*step),
      channelX(a,b,offset<0?left+offset*step:right+offset*step),
      channelY(a,b,offset<0?top+offset*step:bottom+offset*step),
    ]));
    if(!best){
      const around=reservations.tracks(routeBounds(a,b,'nearby lanes',96));
      consider([...around.x.map(x=>channelX(a,b,x)),...around.y.map(y=>channelY(a,b,y))]);
    }
  }
  if(!best){
    const corners=[a,b,...terminalBoxes.flatMap(box=>[{x:box.left,y:box.top},{x:box.right,y:box.bottom}])];
    const start={x:Math.min(...corners.map(p=>p.x)),y:Math.min(...corners.map(p=>p.y))};
    const end={x:Math.max(...corners.map(p=>p.x)),y:Math.max(...corners.map(p=>p.y))};
    for(const margin of [96,240,600]){
      const window=routeBounds(start,end,'search',margin);
      const local=obstacles.filter(box=>boxesMeet(window,box));
      best=throughTracks(a,b,fromDirection,toDirection,local,window,available,occupied?reservations?.tracks(window):undefined);
      if(best&&validCandidate(best,fromDirection,toDirection,obstacles,available))break;
      best=undefined;
    }
  }
  if(!best)return {status:{state:'blocked',reason:occupied?'lane-conflict':'no-clear-route'}};
  // Keep terminal stubs explicit so cache revalidation can exempt only their device.
  return {points:[from.point,...best,to.point],status:{state:'routed'}};
}

export function roundedRoute(points:Point[],radius=cornerRadius){
  const vertices=simplify(points);
  return vertices.reduce((d,point,index)=>{
    if(index===0)return 'M'+point.x+' '+point.y;
    const start=vertices[index-1]!,end=vertices[index+1];
    if(!end||radius===0||direction(start,point)%2===direction(point,end)%2)return d+' L'+point.x+' '+point.y;
    // The quadratic stays within this radius of the validated orthogonal centerline.
    const r=Math.min(radius,distance(start,point)/2,distance(point,end)/2);
    const sx=point.x+Math.sign(start.x-point.x)*r,sy=point.y+Math.sign(start.y-point.y)*r;
    const ex=point.x+Math.sign(end.x-point.x)*r,ey=point.y+Math.sign(end.y-point.y)*r;
    return d+' L'+sx+' '+sy+' Q'+point.x+' '+point.y+' '+ex+' '+ey;
  },'');
}
