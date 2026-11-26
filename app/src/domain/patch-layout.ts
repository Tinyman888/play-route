import { groupedPort } from './hardware';
import type { Device, Point, Port, Side } from './model';

export type PatchRow = { port?:Port; group?:string; top:number; height:number };
export type PatchLayout={
  width:number; height:number; headTop:number; tableTop:number;
  columns:('input'|'source'|'destination'|'output')[];
  left:PatchRow[]; right:PatchRow[]; top:Port[]; bottom:Port[];
  topHeight:number; bottomHeight:number; anchors:Map<string,Point>; visible:Set<string>;
};
export const PATCH_HEADER=68;
export const PATCH_COLUMN_HEADER=21;
export const PATCH_EDGE_STEP=114;
const edges=['left','right','top','bottom'] as const;
const memo=new WeakMap<NonNullable<Device['projection']>,PatchLayout>();

function sideRows(ports:Port[],counts:Map<string,number>|undefined,showGroups:boolean):PatchRow[] {
  const rows:PatchRow[]=[];
  let y=0;
  let previous='';
  for(const port of ports) {
    const group=groupedPort(port);
    if(showGroups&&group!==previous) {
      rows.push({group,top:y,height:16});
      y+=16;
      previous=group;
    }
    const height=32+Math.max(0,(counts?.get(port.id)??0)-1)*27;
    rows.push({port,top:y,height});
    y+=height;
  }
  return rows;
}
const total=(rows:PatchRow[])=>{const last=rows.at(-1);return last?last.top+last.height:0;};

export function patchLayout(device:Device):PatchLayout|undefined {
  const projection=device.projection;
  if(!projection)return undefined;
  const cached=memo.get(projection);
  if(cached)return cached;
  const compact=projection.mode==='compact';
  const visible=new Set(projection.visible);
  const side=(key:Side)=>device.ports.filter(port=>port.side===key).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
  const overall={left:side('left'),right:side('right'),top:side('top'),bottom:side('bottom')};
  const shown=(edge:Side)=>overall[edge].filter(port=>visible.has(port.id));
  const top=shown('top'),bottom=shown('bottom');
  const bankHeight=(ports:Port[])=>ports.length?44+Math.max(0,...ports.map(port=>(projection.counts?.get(port.id)??0)*27)):0;
  const topHeight=bankHeight(top),bottomHeight=bankHeight(bottom);
  const hasLeft=overall.left.length>0,hasRight=overall.right.length>0;
  const columns:PatchLayout['columns']=compact?[]:[...(hasLeft?['input','source'] as const:[]),...(hasRight?['destination','output'] as const:[])];
  const both=hasLeft&&hasRight;
  const base=compact?218:device.hardware?(both?548:326):both?304:194;
  const width=Math.max(base,Math.max(top.length,bottom.length)*PATCH_EDGE_STEP);
  const left=sideRows(shown('left'),projection.counts,projection.mode==='full'&&!!device.hardware);
  const right=sideRows(shown('right'),projection.counts,projection.mode==='full'&&!!device.hardware);
  const tableTop=topHeight+PATCH_HEADER+(columns.length?PATCH_COLUMN_HEADER:0);
  const height=Math.max(93,tableTop+Math.max(total(left),total(right),compact?23:10)+bottomHeight+4);
  const anchors=new Map<string,Point>();
  for(const [side,rows] of [['left',left],['right',right]] as const) {
    for(const row of rows)if(row.port)anchors.set(row.port.id,{x:side==='left'?0:width,y:tableTop+row.top+15});
  }
  for(const [side,ports] of [['top',top],['bottom',bottom]] as const) {
    ports.forEach((port,index)=>anchors.set(port.id,{x:width*(index+.5)/ports.length,y:side==='top'?0:height}));
  }
  for(const key of edges) {
    const hidden=overall[key].filter(port=>!anchors.has(port.id));
    const inUse=hidden.filter(port=>projection.counts?.get(port.id));
    hidden.forEach(port=>{
      const index=inUse.indexOf(port);
      const fraction=index<0?.5:(index+1)/(inUse.length+1);
      anchors.set(port.id,key==='left'||key==='right'?{x:key==='left'?0:width,y:height-18+fraction*11}:
        {x:width*fraction,y:key==='top'?0:height});
    });
  }
  const layout={width,height,headTop:topHeight,tableTop,columns,left,right,top,bottom,topHeight,bottomHeight,anchors,visible};
  memo.set(projection,layout);
  return layout;
}
