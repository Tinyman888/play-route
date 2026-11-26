import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Point } from '../domain/model';

export const svgPath = (points:Point[])=>points.map((point,index)=>(index?'L':'M')+point.x+' '+point.y).join(' ');

export const FlowPulse=memo(function FlowPulse({d,speed,trail,strength,paused}:{d:string;speed:number;trail:number;strength:number;paused:boolean}){
  const trace=useRef<SVGPathElement>(null);
  const [length,setLength]=useState(0);
  useLayoutEffect(()=>{setLength(trace.current?.getTotalLength()??0);},[d]);
  const tail=length?Math.min(.52,trail/length):0,head=length?Math.min(.085,12/length):0;
  const count=tail?8:0;
  const parts=Array.from({length:count},(_,index)=>{
    const portion=(index+1)/count;
    return {behind:tail*(1-portion),length:tail/count*1.55,width:2.3+portion*1.9,opacity:.1+portion**2*.56};
  });
  if(head)parts.push({behind:0,length:head,width:5,opacity:1});
  return <g className="signal-flow" data-wire-flow-path={d} data-paused={paused} aria-hidden style={{opacity:strength/100}}>
    <path d={d} ref={trace} visibility="hidden"/>
    {parts.map((part,index)=><path key={index} d={d} pathLength="1" className={index===count?'signal-core':'signal-trail'}
      style={{'--start':part.behind+part.length,'--end':part.behind+part.length-(1+tail+head),'--duration':length/speed*(1+tail+head)+'s',
        strokeDasharray:part.length+' 2',strokeWidth:part.width,opacity:part.opacity} as CSSProperties}/>)}
  </g>;
});
