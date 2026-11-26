import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { beamLayers, cables, cameraOver, center, easingAt, focusAt, frameDuration, home,
  type Cable, type Camera, type Easing, type Point, type Pulse, type Transition } from './scene';

export type DiagramApi = {
  focus: (point: Point) => void;
  fit: () => void;
  zoom: (factor: number) => void;
};
type Controls = { intensity:number; speed:number; glow:number; trail:number; scale:number; endpoints:boolean; easing:Easing; engine:Transition; pulse:Pulse; reduced:boolean };
type DiagramProps = Controls & { selected:Cable|null; onSelect:(cable:Cable|null)=>void };
type Gesture = { pointer:number; at:Point; from:Camera; moved:boolean };

export const SignalDiagram = forwardRef<DiagramApi,DiagramProps>(function SignalDiagram({selected,onSelect,...controls},ref){
  const view=useRef<SVGSVGElement>(null);
  const scene=useRef<SVGGElement>(null);
  const camera=useRef<Camera>(home);
  const gesture=useRef<Gesture|null>(null);
  const frame=useRef(0);
  const goal=useRef<Camera|null>(null);
  const [panning,setPanning]=useState(false);
  const [zoom,setZoom]=useState(100);
  const [navigating,setNavigating]=useState(false);

  function apply(next:Camera) {
    camera.current=next;
    scene.current?.setAttribute('transform',`translate(${next.x} ${next.y}) scale(${next.zoom})`);
  }
  function stop() {
    cancelAnimationFrame(frame.current);
    frame.current=0;
    goal.current=null;
    setNavigating(false);
  }
  function settle(next:Camera) {
    apply(next);
    setZoom(Math.round(next.zoom*100));
  }
  function travel(next:Camera) {
    stop();
    const from=camera.current;
    if(controls.reduced || Math.abs(from.x-next.x)+Math.abs(from.y-next.y)+Math.abs(from.zoom-next.zoom)<.01) {settle(next); return;}
    const duration=frameDuration(controls.easing,from,next);
    const started=performance.now();
    goal.current=next;
    setNavigating(true);
    const step=(now:number)=>{
      const progress=Math.min((now-started)/duration,1);
      if(progress<1) {
        apply(cameraOver(from,next,easingAt(controls.easing,progress)));
        frame.current=requestAnimationFrame(step);
      } else {
        settle(next);
        stop();
      }
    };
    frame.current=requestAnimationFrame(step);
  }
  function changeZoom(relative:number,at:Point=center) {
    stop();
    const before=camera.current;
    const nextZoom=Math.max(.65,Math.min(2.5,before.zoom*relative));
    settle({zoom:nextZoom,x:at[0]-(at[0]-before.x)*nextZoom/before.zoom,y:at[1]-(at[1]-before.y)*nextZoom/before.zoom});
  }
  function svgPoint(x:number,y:number):Point {
    const matrix=view.current?.getScreenCTM();
    if(!matrix) return [x,y];
    const point=new DOMPoint(x,y).matrixTransform(matrix.inverse());
    return [point.x,point.y];
  }
  const onWheel=useRef<(event:WheelEvent)=>void>(()=>{});
  onWheel.current=event=>{
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?160:1);
    changeZoom(Math.exp(-delta*.0015),svgPoint(event.clientX,event.clientY));
  };
  useLayoutEffect(()=>{
    const element=view.current;
    if(!element) return;
    const handler=(event:WheelEvent)=>onWheel.current(event);
    element.addEventListener('wheel',handler,{passive:false});
    return ()=>element.removeEventListener('wheel',handler);
  },[]);
  useLayoutEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  useLayoutEffect(()=>{
    if(!controls.reduced || !goal.current) return;
    settle(goal.current);
    stop();
  },[controls.reduced]);
  useImperativeHandle(ref,()=>({
    focus:point=>travel(focusAt(point,1.34)),
    fit:()=>travel(home),
    zoom:factor=>changeZoom(factor),
  }));

  function down(event:PointerEvent<SVGSVGElement>) {
    if(event.button!==0 && event.button!==1) return;
    stop();
    setZoom(Math.round(camera.current.zoom*100));
    gesture.current={pointer:event.pointerId,at:svgPoint(event.clientX,event.clientY),from:camera.current,moved:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event:PointerEvent<SVGSVGElement>) {
    const pending=gesture.current;
    if(!pending || pending.pointer!==event.pointerId) return;
    const point=svgPoint(event.clientX,event.clientY), x=point[0]-pending.at[0], y=point[1]-pending.at[1];
    if(!pending.moved && Math.hypot(x,y)<3) return;
    if(!pending.moved) setPanning(true);
    pending.moved=true;
    apply({...pending.from,x:pending.from.x+x,y:pending.from.y+y});
  }
  function finish(event:PointerEvent<SVGSVGElement>,cancelled=false) {
    const pending=gesture.current;
    if(!pending || pending.pointer!==event.pointerId) return;
    gesture.current=null;
    setPanning(false);
    if(!pending.moved && !cancelled && event.button===0) onSelect(null);
  }
  return <div className="diagram" data-navigating={navigating} data-panning={panning} aria-label="Signal diagram">
    <svg className="stage" ref={view} viewBox="0 0 960 469" aria-label="Signal paths from CG Main to the ATEM"
      onPointerDown={down} onPointerMove={move} onPointerUp={finishEvent=>finish(finishEvent)}
      onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>finish(event,true)}>
      <g ref={scene} data-world>
        <text x="57" y="134" className="stage-caption">SOURCE</text>
        <text x="619" y="91" className="stage-caption">DESTINATION</text>
        {cables.map(cable=><Wire key={cable.id} cable={cable} active={selected?.id===cable.id} onSelect={onSelect} controls={controls}/>)}
        <Device side="source" selected={selected} controls={controls}/>
        <Device side="destination" selected={selected} controls={controls}/>
      </g>
    </svg>
    <div className="diagram-key"><span className="route-icon" aria-hidden="true"/> Modeled signal direction</div>
    <div className="zoom" aria-label="Zoom controls">
      <button aria-label="Zoom out" title="Zoom out" onClick={()=>changeZoom(1/1.18)}>−</button>
      <output aria-label="Current zoom">{zoom}%</output>
      <button aria-label="Zoom in" title="Zoom in" onClick={()=>changeZoom(1.18)}>+</button>
    </div>
  </div>;
});

function Wire({cable,active,controls,onSelect}:{cable:Cable;active:boolean;controls:Controls;onSelect:DiagramProps['onSelect']}) {
  const base=useRef<SVGPathElement>(null);
  const [distance,setDistance]=useState(0);
  useLayoutEffect(()=>{setDistance(base.current?.getTotalLength()??0);},[cable.path]);
  const style={'--cable':cable.color,'--glow':controls.glow/100,'--intensity':controls.intensity/100} as CSSProperties;
  return <g className="wire" data-selected={active} data-cable={cable.id} style={style}>
    <path d={cable.path} className="wire-aura"/>
    <path d={cable.path} className="wire-inner"/>
    <path d={cable.path} ref={base} className="wire-base" data-route={cable.id}/>
    {active && !controls.reduced && controls.intensity>0 && distance>0 &&
      <Flight key={controls.pulse} cable={cable} distance={distance} controls={controls}/>}
    <path d={cable.path} className="wire-hit" tabIndex={0} role="button" aria-label={'Select '+cable.title+' cable'}
      aria-pressed={active} onPointerDown={event=>event.stopPropagation()} onClick={()=>onSelect(active?null:cable)}
      onKeyDown={event=>{
        if(event.key!=='Enter' && event.key!==' ') return;
        event.preventDefault();
        onSelect(active?null:cable);
      }}/>
  </g>;
}

function Flight({cable,distance,controls}:{cable:Cable;distance:number;controls:Controls}) {
  const seconds=distance/controls.speed;
  if(controls.pulse==='M1.4.1 reference') {
    return <g className="reference-flight" aria-hidden="true" data-flight={cable.id}>
      {[0,1,2].map(index=><circle key={index} r={index===0?3.5:3-index*.55} className={index===0?'reference-head':'reference-tail'}
        style={{'--duration':seconds+'s',animationDelay:index*.032+'s'} as CSSProperties}>
        <animateMotion path={cable.path} dur={seconds+'s'} begin={index*.032+'s'} repeatCount="indefinite" calcMode="paced"/>
      </circle>)}
    </g>;
  }
  const {layers,offset}=beamLayers(distance,controls.trail);
  const duration=seconds*(1+offset);
  return <g className="beam" aria-hidden="true" data-flight={cable.id}>
    {layers.map(({behind,length,width,opacity},index)=><path key={index} d={cable.path} pathLength="1"
      className={index===layers.length-1?'beam-head':'beam-trail'}
      style={{'--start':behind+length,'--end':behind+length-(1+offset),'--duration':duration+'s',
        strokeDasharray:`${length} 2`,strokeWidth:width,opacity} as CSSProperties}/>)}
  </g>;
}

function Device({side,selected,controls}:{side:'source'|'destination';selected:Cable|null;controls:Controls}) {
  const source=side==='source';
  const box=source?{x:57,y:153,w:279}:{x:619,y:110,w:282};
  return <g className="device" data-device={side}>
    <rect x={box.x+1} y={box.y+4} width={box.w} height={232} rx="12" className="device-depth"/>
    <rect x={box.x} y={box.y} width={box.w} height={232} rx="12" className="device-shell"/>
    <path d={`M ${box.x+12} ${box.y} H ${box.x+box.w-12} Q ${box.x+box.w} ${box.y} ${box.x+box.w} ${box.y+12} V ${box.y+55} H ${box.x} V ${box.y+12} Q ${box.x} ${box.y} ${box.x+12} ${box.y} Z`}
      className={source?'device-head source-head':'device-head destination-head'}/>
    <path d={`M ${box.x} ${box.y+55} h ${box.w}`} className="device-divider"/>
    <g className="device-icon" fill="none" strokeWidth="1.45" transform={`translate(${box.x+17} ${box.y+19})`}>
      {source?<><rect x="0" y="0" width="19" height="13" rx="2"/><path d="M6 17h7m-3.5-4v4"/></>:
        <><rect x="0" y="0" width="19" height="15" rx="2"/><path d="M4 5h11m-11 5h2m3 0h2m3 0h1"/></>}
    </g>
    <text x={box.x+50} y={box.y+23} className="device-name">{source?'CG Main':'ATEM Switcher'}</text>
    <text x={box.x+50} y={box.y+40} className="device-meta">{source?'Graphics workstation · Dual DeckLink':'Production switcher · SDI inputs'}</text>
    {cables.map((cable,index)=>{
      const item=source?cable.points[0]!:cable.points.at(-1)!;
      const active=selected?.id===cable.id && controls.endpoints;
      const className=source?'patch-content source-content':'patch-content';
      const rows=<>
        <text x="0" y="-1" className="port-name">{source?cable.source:cable.destination}</text>
        <text x="0" y="15" className="port-signal">{source?cable.signal:'Source · CG Main '+cable.signal}</text>
      </>;
      const style={'--cable':cable.color,'--port-scale':active&&!controls.reduced?controls.scale:1,
        '--arrival':source?'0ms':'110ms','--intensity':controls.intensity/100} as CSSProperties;
      return <g key={cable.id} className="patch-row" data-endpoint={side+'-'+cable.id} data-emphasized={active} style={style}>
        {index>0&&<line x1={box.x+12} x2={box.x+box.w-12} y1={item[1]-26} y2={item[1]-26} className="device-divider"/>}
        <rect x={box.x+11} y={item[1]-20} width={box.w-22} height={43} rx="5" className="row-wash"/>
        <g transform={`translate(${box.x+19} ${item[1]})`}>
          {controls.engine==='Motion for React' && !controls.reduced
            ? <motion.g className={className} data-engine="Motion for React" initial={false} animate={{scale:active?controls.scale:1}}
                style={{transformOrigin:'0% 50%',transformBox:'fill-box'}}
                transition={{type:'spring',stiffness:355,damping:28,mass:.72}}>{rows}</motion.g>
            : <g className={className+' native-content'} data-engine="Native CSS">{rows}</g>}
        </g>
        {active && !controls.reduced && controls.intensity>0 && <circle cx={item[0]} cy={item[1]} r="10" className="port-halo"/>}
        <circle cx={item[0]} cy={item[1]} r="5.2" className="port-anchor" data-anchor={side+'-'+cable.id}/>
      </g>;
    })}
  </g>;
}
