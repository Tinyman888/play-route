import type { Point, Side } from './model';
import type { RouteBox } from './router';

export const laneSpacings={Compact:6,Balanced:10,Spacious:16} as const;
export type LaneSpacing=keyof typeof laneSpacings;
export type EscapeEnds={from?:string;to?:string};
type Segment={axis:0|1;line:number;start:number;end:number;escape?:string;guard?:string};
const segment=(a:Point,b:Point,escape?:string):Segment|undefined=>{
  if(a.x===b.x&&a.y!==b.y)return {axis:1,line:a.x,start:Math.min(a.y,b.y),end:Math.max(a.y,b.y),escape};
  if(a.y===b.y&&a.x!==b.x)return {axis:0,line:a.y,start:Math.min(a.x,b.x),end:Math.max(a.x,b.x),escape};
};
const intersects=(a:Segment,b:Segment)=>a.start<b.end&&b.start<a.end;

export class LaneReservations {
  private lanes:[Map<number,Segment[]>,Map<number,Segment[]>]=[new Map(),new Map()];
  private segments:Segment[]=[];
  constructor(readonly spacing:number){}
  allows(a:Point,b:Point,escape?:string,ends?:EscapeEnds){
    const next=segment(a,b,escape);
    if(!next)return a.x===b.x&&a.y===b.y;
    const rows=this.lanes[next.axis];
    if(!rows.size)return true;
    const {line,start,end}=next;
    const first=Math.floor((line-this.spacing)/this.spacing),last=Math.floor((line+this.spacing)/this.spacing);
    for(let bucket=first;bucket<=last;bucket++){
      const candidates=rows.get(bucket);
      if(!candidates)continue;
      if(candidates.some(track=>start<track.end&&track.start<end&&Math.abs(track.line-line)<this.spacing&&
        !(escape&&escape===track.escape&&line===track.line)&&
        !(track.guard&&(!ends||track.guard===ends.from||track.guard===ends.to))))return false;
    }
    return true;
  }
  crossings(a:Point,b:Point,limit:number){
    const next=segment(a,b);
    if(!next||limit<=0)return 0;
    const rows=this.lanes[next.axis===0?1:0];
    const first=Math.floor(next.start/this.spacing),last=Math.floor(next.end/this.spacing);
    let count=0;
    function countCrossings(tracks:Segment[]|undefined){
      for(const track of tracks??[]){
        if(!track.guard&&next!.start<track.line&&track.line<next!.end&&track.start<next!.line&&next!.line<track.end&&++count===limit)break;
      }
    }
    if(last-first<rows.size){
      for(let bucket=first;bucket<=last&&count<limit;bucket++)countCrossings(rows.get(bucket));
    }else{
      for(const [bucket,tracks] of rows){
        if(bucket>=first&&bucket<=last)countCrossings(tracks);
        if(count===limit)break;
      }
    }
    return count;
  }
  reserve(points:Point[],ends:EscapeEnds){
    for(let i=1;i<points.length;i++){
      const escape=i===1?ends.from:i===points.length-1?ends.to:undefined;
      const track=segment(points[i-1]!,points[i]!,escape);
      if(!track)continue;
      this.add(track);
    }
  }
  private add(track:Segment){
    const rows=this.lanes[track.axis];
    const key=Math.floor(track.line/this.spacing);
    const bucket=rows.get(key);
    if(bucket)bucket.push(track);
    else rows.set(key,[track]);
    this.segments.push(track);
  }
  protect(point:Point,side:Side,escapeLength:number,id:string){
    const horizontal=side==='left'||side==='right';
    const sign=side==='left'||side==='top'?-1:1;
    const along=(horizontal?point.x:point.y)+sign*escapeLength;
    const across=horizontal?point.y:point.x;
    const forward=along+sign*this.spacing/2;
    this.add({axis:horizontal?0:1,line:across,start:Math.min(along,forward),end:Math.max(along,forward),guard:id});
    this.add({axis:horizontal?1:0,line:along,start:across-this.spacing/4,end:across+this.spacing/4,guard:id});
  }
  tracks(window:RouteBox){
    const axes:[Set<number>,Set<number>]=[new Set(),new Set()];
    for(const track of this.segments){
      const {axis,line,start,end}=track;
      const [low,high,alongLow,alongHigh]=axis===0?[window.top,window.bottom,window.left,window.right]:
        [window.left,window.right,window.top,window.bottom];
      if(line<low-this.spacing||line>high+this.spacing||end<alongLow||start>alongHigh)continue;
      for(const side of [-1,1]){
        const offset=line+side*this.spacing;
        if(offset>low&&offset<high)axes[axis].add(offset);
      }
      if(start>alongLow&&start<alongHigh)axes[1-axis]!.add(start);
      if(end>alongLow&&end<alongHigh)axes[1-axis]!.add(end);
    }
    const nearest=(values:Set<number>,center:number)=>[...values].sort((a,b)=>Math.abs(a-center)-Math.abs(b-center)||a-b).slice(0,32);
    return {x:nearest(axes[1],(window.left+window.right)/2),y:nearest(axes[0],(window.top+window.bottom)/2)};
  }
}

export function inspectLanePair(first:Point[],second:Point[],shared:EscapeEnds&{other?:EscapeEnds}={}){
  const pieces=(points:Point[],ends?:EscapeEnds)=>points.slice(1).flatMap((b,i)=>{
    const track=segment(points[i]!,b,i===0?ends?.from:i===points.length-2?ends?.to:undefined);
    return track?[track]:[];
  });
  let overlap=0,clearance=Infinity,crossings=0;
  for(const a of pieces(first,shared))for(const b of pieces(second,shared.other)){
    if(a.axis===b.axis){
      if(!intersects(a,b)||a.escape&&a.escape===b.escape&&a.line===b.line)continue;
      const gap=Math.abs(a.line-b.line);
      clearance=Math.min(clearance,gap);
      if(!gap)overlap+=Math.min(a.end,b.end)-Math.max(a.start,b.start);
    }else if(a.start<b.line&&b.line<a.end&&b.start<a.line&&a.line<b.end)crossings++;
  }
  return {overlap,clearance,crossings};
}
