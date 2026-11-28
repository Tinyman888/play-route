import { memo, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { Point } from '../domain/model';
import type { PulseStyle } from '../motion';

export const svgPath = (points:Point[])=>points.map((point,index)=>(index?'L':'M')+point.x+' '+point.y).join(' ');

const spectrumColors=['#38edff','#5688ff','#a279ff','#fa54dd','#ffae65'] as const;
const auroraColors=['#9e79f8','#6788ea','#47acd8','#33c9c1','#32dcaa','#63f1c0','#91f4d6','#a1fbff'] as const;

function SpectrumChain({d,length,speed,trail,glow}:{d:string;length:number;speed:number;trail:number;glow:number}){
  const count=Math.min(240,Math.max(2,Math.round(length/92)));
  const spacing=length/count;
  const pulse=spacing*(.22+.32*trail/108);
  const cycle=spacing*spectrumColors.length;

  function stroke(kind:string,offset:number,dash:number,repeat:number,width:number,color:string,opacity=1){
    return <path key={kind+color} d={d} className={'signal-'+kind} strokeDasharray={dash+' '+(repeat-dash)}
      style={{'--start':offset,'--end':offset-cycle,'--pulse-color':color,strokeWidth:Math.min(width,spacing*.23),opacity} as CSSProperties}/>;
  }

  return <g data-spectrum-pulse-count={count} style={{'--duration':cycle/speed+'s'} as CSSProperties}>
    {glow>0&&stroke('halo',0,pulse,spacing,14,'#bdd7ff',glow/100*.25)}
    {spectrumColors.map((color,index)=>stroke('spectrum-color',-index*spacing,pulse,cycle,7,color))}
    {stroke('core',-pulse*.38,pulse*.58,spacing,3.1,'#e8f8ff',.96)}
  </g>;
}

function travelingPulse(d:string,length:number,speed:number,trail:number,style:'original'|'aurora',glow:number){
  const tail=length?Math.min(.52,trail/length):0,head=length?Math.min(.085,12/length):0;
  const count=tail?8:0;
  const palette=style==='aurora'?auroraColors:undefined;
  const lead=palette?.at(-1);
  const parts:Array<{kind:string;behind:number;length:number;width:number;opacity:number;color?:string}>=Array.from({length:count},(_,index)=>{
    const portion=(index+1)/count;
    return {kind:'trail',behind:tail*(1-portion),length:tail/count*(palette?1.7:1.55),width:2.3+portion*1.9,
      opacity:palette ? .08+portion**1.8*.63 : .1+portion**2*.56,color:palette?.[index]};
  });
  if(head){
    if(lead&&glow){
      // Round, translucent strokes keep the glow local to the lit length of the cable.
      parts.push({kind:'halo',behind:0,length:head*1.45,width:13,opacity:glow/100*.09,color:lead},
        {kind:'halo',behind:0,length:head*1.25,width:9,opacity:glow/100*.22,color:lead});
    }
    parts.push({kind:'core',behind:0,length:head,width:5,opacity:1,color:lead});
  }
  return parts.map((part,index)=><path key={part.kind+index} d={d} pathLength="1" className={'signal-'+part.kind}
      style={{'--start':part.behind+part.length,'--end':part.behind+part.length-(1+tail+head),'--duration':length/speed*(1+tail+head)+'s',
        '--pulse-color':part.color,strokeDasharray:part.length+' 2',strokeWidth:part.width,opacity:part.opacity} as CSSProperties}/>);
}

export const FlowPulse=memo(function FlowPulse({d,speed,trail,strength,paused,style='original',glow=0,unresolved=false}:{
  d:string;speed:number;trail:number;strength:number;paused:boolean;style?:PulseStyle;glow?:number;unresolved?:boolean;
}){
  const trace=useRef<SVGPathElement>(null);
  const [length,setLength]=useState(0);
  useLayoutEffect(()=>{setLength(trace.current?.getTotalLength()??0);},[d]);
  return <g className="signal-flow" data-wire-flow-path={d} data-paused={paused} data-pulse-style={style}
    data-unresolved={unresolved} aria-hidden style={{opacity:paused?0:strength/100,'--pulse-glow':glow/100} as CSSProperties}>
    <path d={d} ref={trace} visibility="hidden"/>
    {style==='spectrum'
      ?length>0&&<SpectrumChain d={d} length={length} speed={speed} trail={trail} glow={glow}/>
      :travelingPulse(d,length,speed,trail,style,glow)}
  </g>;
});
