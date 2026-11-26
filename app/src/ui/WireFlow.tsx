import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import type { Point } from '../domain/model';

export const svgPath = (points: Point[]) => points.map((point,index) =>
  (index ? 'L' : 'M') + point.x + ' ' + point.y).join(' ');

function travelFrames(points: Point[]) {
  let distance = 0;
  const stops = points.flatMap((point,index) => {
    const previous = points[index-1];
    const segment = previous ? Math.hypot(point.x-previous.x,point.y-previous.y) : 0;
    distance += segment;
    return index===0 || segment>0 ? [{point,distance}] : [];
  });
  if (!distance) return;
  const offsets = [...new Set([0,.045,.86,1,...stops.map(stop=>stop.distance/distance)])].sort((a,b)=>a-b);
  const frames = offsets.map(offset=>{
    const at = offset*distance;
    const index = stops.findIndex(stop=>stop.distance>=at);
    const next = stops[index] ?? stops.at(-1)!;
    const previous = stops[index-1] ?? next;
    const within = next.distance===previous.distance ? 0 : (at-previous.distance)/(next.distance-previous.distance);
    const x = previous.point.x+(next.point.x-previous.point.x)*within;
    const y = previous.point.y+(next.point.y-previous.point.y)*within;
    return {offset,transform:`translate3d(${x}px,${y}px,0)`,opacity:Math.min(1,offset/.045,(1-offset)/.14)};
  });
  return {frames,duration:Math.max(640,Math.min(4800,distance*4))};
}

export const FlowPulse = memo(function FlowPulse({points,large,reverse=false,paused}:{
  points: Point[]; large: boolean; reverse?: boolean; paused: boolean;
}) {
  const route = useMemo(()=>reverse ? [...points].reverse() : points,[points,reverse]);
  const group = useRef<HTMLSpanElement>(null);
  const flights = useRef<Animation[]>([]);
  useLayoutEffect(()=>{
    const timing = travelFrames(route);
    if (!timing || !group.current) return;
    flights.current = Array.from(group.current.children,(child,index)=>{
      const delay = (reverse ? 160 : 0) + index*32;
      const options = {duration:timing.duration,delay,iterations:Infinity,fill:'both' as const};
      const running = flights.current[index];
      const effect = running?.effect;
      if (!running || !(effect instanceof KeyframeEffect)) return child.animate(timing.frames,options);
      const oldDuration = Number(effect.getTiming().duration);
      const time = Number(running.currentTime) || 0;
      effect.setKeyframes(timing.frames);
      effect.updateTiming(options);
      if (oldDuration && oldDuration!==timing.duration && time>delay) {
        running.currentTime = delay+(time-delay)*timing.duration/oldDuration;
      }
      return running;
    });
  },[route,reverse]);
  useLayoutEffect(()=>{
    for (const animation of flights.current) {
      if (paused) animation.pause();
      else animation.play();
    }
  },[paused,route]);
  useLayoutEffect(()=>()=>{
    for (const animation of flights.current) animation.cancel();
    flights.current=[];
  },[]);
  return <span ref={group} className={large?'signal-flight enhanced-flight':'signal-flight'}>
    <span className="flow-dot" data-wire-flow-path={svgPath(route)}/>
    <span className="flow-trail flow-trail-near"/>
    <span className="flow-trail flow-trail-far"/>
  </span>;
});
