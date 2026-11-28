import type { BoxBounds } from './geometry';
import { WORLD_LIMIT, worldPoint, type Point } from './model';

export type NodeBounds = BoxBounds & { id: string };
export type NodePosition = { id: string; at: Point };
type Axis = 'x' | 'y';
type Anchor = 'start' | 'center' | 'end' | 'distribute';

export const layoutActions = [
  { id: 'left', label: 'Align Left', axis: 'x', anchor: 'start' },
  { id: 'horizontal-center', label: 'Align Horizontal Center', axis: 'x', anchor: 'center' },
  { id: 'right', label: 'Align Right', axis: 'x', anchor: 'end' },
  { id: 'top', label: 'Align Top', axis: 'y', anchor: 'start' },
  { id: 'vertical-middle', label: 'Align Vertical Middle', axis: 'y', anchor: 'center' },
  { id: 'bottom', label: 'Align Bottom', axis: 'y', anchor: 'end' },
  { id: 'distribute-horizontal', label: 'Distribute Horizontally', axis: 'x', anchor: 'distribute' },
  { id: 'distribute-vertical', label: 'Distribute Vertically', axis: 'y', anchor: 'distribute' },
] as const satisfies readonly { id: string; label: string; axis: Axis; anchor: Anchor }[];

export type LayoutAction = typeof layoutActions[number];
export type LayoutPlan = { positions: NodePosition[]; reason?: never } | { reason: string; positions?: never };

const precision = .0001;

function overlap(a: NodeBounds, b: NodeBounds) {
  return {
    x: Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),
    y: Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y),
  };
}

export function planNodeLayout(boxes: readonly NodeBounds[], ids: ReadonlySet<string>, action: LayoutAction): LayoutPlan {
  const selected=boxes.filter(box=>ids.has(box.id));
  const {axis,anchor}=action;
  const distributing=anchor==='distribute';
  if(selected.length<(distributing?3:2))return {reason:distributing?'Select at least three devices.':'Select at least two devices.'};

  const size=axis==='x'?'width':'height';
  const start=Math.min(...selected.map(box=>box[axis]));
  const end=Math.max(...selected.map(box=>box[axis]+box[size]));
  const gap=(end-start-selected.reduce((sum,box)=>sum+box[size],0))/(selected.length-1);
  if(distributing&&gap < -precision)return {reason:'Not enough space between the outer edges.'};

  const ordered=distributing?selected.slice().sort((a,b)=>a[axis]-b[axis]):selected;
  let cursor=start;
  const positions:NodePosition[]=[];
  const changes=new Map<string,{before:NodeBounds;after:NodeBounds}>();
  for(const [index,box] of ordered.entries()){
    const value=anchor==='start'?start:anchor==='end'?end-box[size]:anchor==='center'
      ?(start+end-box[size])/2:index===ordered.length-1?end-box[size]:cursor;
    cursor+=box[size]+Math.max(0,gap);
    if(value< -WORLD_LIMIT||value>WORLD_LIMIT)return {reason:'The layout would go outside the workspace.'};
    const at=worldPoint({x:box.x,y:box.y,[axis]:value});
    if(at.x===box.x&&at.y===box.y)continue;
    positions.push({id:box.id,at});
    changes.set(box.id,{before:box,after:{...box,...at}});
  }
  if(!positions.length)return {reason:'Already arranged.'};

  for(const {before,after} of changes.values()){
    for(const other of boxes){
      if(other.id===before.id)continue;
      const changed=changes.get(other.id);
      if(changed&&before.id>other.id)continue;
      const next=overlap(after,changed?.after??other);
      if(next.x<=precision||next.y<=precision)continue;
      const prior=overlap(before,other);
      if(prior.x<=precision||prior.y<=precision||next.x>prior.x+precision||next.y>prior.y+precision){
        return {reason:'This layout would overlap equipment.'};
      }
    }
  }
  return {positions};
}
