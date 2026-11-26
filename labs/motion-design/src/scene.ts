export type Point = readonly [number, number];
export type Preset = 'Technical' | 'Premium' | 'Cinematic' | 'Reduced';
export type Easing = 'Balanced' | 'Glide' | 'Quick';
export type Transition = 'Native CSS' | 'Motion for React';
export type Pulse = 'Luminous trail' | 'M1.4.1 reference';

export const center: Point = [480, 234.5];
export const home = { x: 0, y: 0, zoom: 1 };
export type Camera = typeof home;

export function roundedPath(points: readonly Point[], radius: number) {
  const first = points[0]!, last = points.at(-1)!;
  let path = 'M ' + first.join(' ');
  for (let index = 1; index < points.length - 1; index++) {
    const a = points[index - 1]!, b = points[index]!, c = points[index + 1]!;
    const incoming = [a[0] - b[0], a[1] - b[1]];
    const outgoing = [c[0] - b[0], c[1] - b[1]];
    const lengthIn = Math.hypot(...incoming), lengthOut = Math.hypot(...outgoing);
    const curve = Math.min(radius, lengthIn / 2, lengthOut / 2);
    if (!curve) { path += ' L ' + b.join(' '); continue; }
    const inset = (vector: number[], length: number) => [b[0] + vector[0]! * curve / length, b[1] + vector[1]! * curve / length];
    path += ' L ' + inset(incoming,lengthIn).join(' ') + ' Q ' + b.join(' ') + ' ' + inset(outgoing,lengthOut).join(' ');
  }
  return path + ' L ' + last.join(' ');
}

const routes = [
  { id:'key', title:'Graphics Key', signal:'KEY', source:'DeckLink 1 · SDI OUT 01', destination:'SDI IN 01', color:'#75ebd9',
    points:[[336,235],[457,235],[457,192],[619,192]] },
  { id:'fill', title:'Graphics Fill', signal:'FILL', source:'DeckLink 1 · SDI OUT 02', destination:'SDI IN 02', color:'#87b6ff',
    points:[[336,288],[492,288],[492,245],[619,245]] },
  { id:'replay', title:'Replay Feed', signal:'REPLAY', source:'DeckLink 2 · SDI OUT 01', destination:'SDI IN 03', color:'#f1bc74',
    points:[[336,341],[393,341],[393,425],[553,425],[553,298],[619,298]] },
] as const;

export const cables = routes.map(cable => ({ ...cable, path: roundedPath(cable.points, 15) }));
export type Cable = typeof cables[number];

export const presets: Record<Preset,{ speed:number; glow:number; trail:number; scale:number; easing:Easing; description:string }> = {
  Technical: { speed:330, glow:30, trail:26, scale:1.05, easing:'Balanced', description:'Clean and precise' },
  Premium: { speed:280, glow:64, trail:62, scale:1.07, easing:'Glide', description:'Layered light and a soft landing' },
  Cinematic: { speed:245, glow:90, trail:100, scale:1.10, easing:'Glide', description:'Brighter, longer emphasis' },
  Reduced: { speed:280, glow:22, trail:0, scale:1, easing:'Balanced', description:'Static emphasis' },
};

export function easingAt(easing: Easing, t: number) {
  switch (easing) {
    case 'Glide': return t * t * t * (t * (t * 6 - 15) + 10);
    case 'Quick': return t * t * (3 - 2*t);
    case 'Balanced': return (1 - Math.cos(Math.PI*t))/2;
  }
}

export function cameraOver(from: Camera, to: Camera, progress: number): Camera {
  return { x: from.x + (to.x - from.x)*progress, y: from.y + (to.y - from.y)*progress,
    zoom: from.zoom * Math.pow(to.zoom/from.zoom,progress) };
}

export function frameDuration(easing: Easing, from: Camera, to: Camera) {
  const distance = Math.hypot(to.x-from.x,to.y-from.y)*.45 + Math.abs(to.zoom-from.zoom)*80;
  const start = easing==='Quick' ? 370 : easing==='Glide' ? 455 : 420;
  return Math.min(start+145,start+distance);
}

export function focusAt(point: Point, zoom: number): Camera {
  return {x:center[0]-point[0]*zoom,y:center[1]-point[1]*zoom,zoom};
}

export function beamLayers(distance: number, trail: number) {
  const tail = Math.min(trail/distance,.52);
  const head = Math.min(12/distance,.085);
  const count = tail ? 8 : 0;
  const layers = Array.from({length:count},(_,index)=>{
    const part = (index+1)/count;
    return { behind:tail*(1-part), length:tail/count*1.55 || .001, width:2.3+part*1.9, opacity:.10+part**2*.56 };
  });
  return { layers:[...layers,{behind:0,length:head,width:5,opacity:1}], offset:tail+head };
}
