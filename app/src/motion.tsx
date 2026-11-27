import { useEffect, useState } from 'react';
import { create } from 'zustand';
import type { Endpoint, Point } from './domain/model';
import { FlowPulse } from './ui/WireFlow';

export const motionPresets = { technical:{strength:100,speed:330,glowLevel:30,trail:26,portScale:1.05,easing:"balanced"}, premium:{strength:100,speed:280,glowLevel:64,trail:62,portScale:1.07,easing:"glide"}, cinematic:{strength:100,speed:480,glowLevel:100,trail:108,portScale:1.1,easing:"glide"}, reduced:{strength:0,speed:480,glowLevel:22,trail:0,portScale:1,easing:"glide"} } as const;
export type MotionPreset = keyof typeof motionPresets;
const pulseStyles=['spectrum','original','aurora'] as const;
export type PulseStyle=typeof pulseStyles[number];
export type Easing = "glide" | "balanced" | "quick";
type Intensity = 'reduced' | 'standard' | 'enhanced';
export type MotionSettings = { intensity: Intensity; glow: boolean; flow: boolean; focus: boolean; snap: boolean; smooth: boolean; preset:MotionPreset; pulseStyle:PulseStyle; strength:number; speed:number; glowLevel:number; trail:number; endpoints:boolean; easing:Easing };
const key = 'play-route.motion';
export const standardMotion: MotionSettings = { intensity: 'standard', glow: true, flow: true, focus: false, snap: true, smooth: true, ...motionPresets.cinematic, preset:'cinematic', pulseStyle:'spectrum', endpoints:true };
function restore(): MotionSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!saved || typeof saved !== 'object') return standardMotion;
    const base = { ...standardMotion };
    if (['reduced','standard','enhanced'].includes(saved.intensity)) base.intensity = saved.intensity;
    for (const field of ['glow','flow','focus','snap','smooth','endpoints'] as const) {
      if (typeof saved[field] === 'boolean') base[field] = saved[field];
    }
    if(Object.hasOwn(motionPresets,saved.preset??''))base.preset=saved.preset;
    base.pulseStyle=pulseStyles.includes(saved.pulseStyle)?saved.pulseStyle:base.preset==='cinematic'?'spectrum':'original';
    if(['glide','balanced','quick'].includes(saved.easing))base.easing=saved.easing;
    for(const [name,min,max] of [['strength',0,100],['speed',160,480],['glowLevel',0,100],['trail',0,108]] as const){
      if(Number.isFinite(saved[name]))base[name]=Math.max(min,Math.min(max,saved[name]));
    }
    return base;
  } catch { return standardMotion; }
}
export const useMotion = create<{settings: MotionSettings; update: (patch: Partial<MotionSettings>) => void}>((set) => ({
  settings: restore(),
  update: patch => set(state => {
    const settings = { ...state.settings, ...patch };
    try { localStorage.setItem(key, JSON.stringify(settings)); } catch {}
    return { settings };
  }),
}));

export function useMotionContext(intensity: Intensity,preset?:MotionPreset) {
  const [osReduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => setReduced(media.matches);
    const onVisibility = () => setHidden(document.hidden);
    media.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { media.removeEventListener('change', onMotion); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);
  return { reduced: osReduced || intensity === 'reduced' || preset==='reduced', hidden };
}
export type Magnet = { at: Point; end: Endpoint };
export function nearestMagnet(pointer: Point, targets: Magnet[], threshold = 14): Magnet | undefined {
  let first: Magnet | undefined, best = threshold + 1, next = Infinity;
  for (const target of targets) {
    const distance = Math.hypot(pointer.x - target.at.x, pointer.y - target.at.y);
    if (distance > threshold) continue;
    if (distance < best) { next = best > threshold ? Infinity : best; best = distance; first = target; }
    else next = Math.min(distance, next);
  }
  return next - best >= 4 ? first : undefined;
}

export function MotionControls() {
  const settings = useMotion(state => state.settings);
  const update = useMotion(state => state.update);
  const {reduced,hidden}=useMotionContext(settings.intensity,settings.preset);
  const sample='M12 40 H102 Q114 40 114 28 V26 Q114 14 126 14 H252';
  return <div className="modal-content motion-options">
    <label className="field">Motion preset<select value={settings.preset} onChange={event=>{
      const preset=event.target.value as MotionPreset;
      const {portScale:_,...values}=motionPresets[preset];
      update({...values,preset,pulseStyle:preset==='cinematic'?'spectrum':'original',intensity:preset==='reduced'?'reduced':'standard',endpoints:true});
    }}>{Object.keys(motionPresets).map(preset=><option value={preset} key={preset}>{preset[0]!.toUpperCase()+preset.slice(1)}</option>)}</select></label>
    <label className="field">Pulse style<select value={settings.pulseStyle} onChange={event=>update({pulseStyle:event.target.value as PulseStyle})}>
      {pulseStyles.map(style=><option key={style} value={style}>{style[0]!.toUpperCase()+style.slice(1)}</option>)}
    </select></label>
    <svg className="motion-pulse-sample" viewBox="0 0 264 54" role="img" aria-label="Cable pulse preview">
      <path className="sample-base" d={sample}/>
      {settings.endpoints&&<><circle className="sample-endpoint" cx="12" cy="40" r="3"/><circle className="sample-endpoint" cx="252" cy="14" r="3"/></>}
      {settings.flow&&!reduced&&!hidden&&settings.strength>0&&<FlowPulse d={sample} speed={settings.speed} trail={settings.trail}
        style={settings.pulseStyle} glow={settings.glow?settings.glowLevel:0} paused={false} strength={settings.strength}/>}
    </svg>
    <fieldset><legend>Animation intensity</legend>
      <div className="motion-choices">{(['reduced','standard','enhanced'] as const).map(level =>
        <label key={level}><input type="radio" name="intensity" checked={settings.intensity === level} onChange={() => update({ intensity: level })}/>
          {level[0]!.toUpperCase()+level.slice(1)}</label>)}</div>
    </fieldset>
    <div className="settings-ranges">{([['strength','Intensity',0,100,'%'],['speed','Pulse speed',160,480,' px/s'],['glowLevel','Glow',0,100,'%'],['trail','Trail length',0,108,' px']] as const).map(([field,label,min,max,unit])=>
      <label key={field}>{label}<span aria-hidden>{settings[field]}{unit}</span><input type="range" aria-label={label} aria-valuetext={settings[field]+unit} min={min} max={max} value={settings[field]} onChange={event=>update({[field]:event.target.valueAsNumber})}/></label>)}</div>
    <label className="field">Navigation easing<select value={settings.easing} onChange={event=>update({easing:event.target.value as Easing})}>
      <option value="glide">Glide</option><option value="balanced">Balanced</option><option value="quick">Quick</option>
    </select></label>
    {([['glow','Signal Glow'],['flow','Animated Signal Flow'],['focus','Focus Mode'],['snap','Magnetic Port Snapping'],['smooth','Smooth Viewport Transitions'],['endpoints','Endpoint emphasis']] as const)
      .map(([field,label]) => <label className="motion-toggle" key={field}><span>{label}</span><input type="checkbox" checked={settings[field]} onChange={e => update({ [field]: e.target.checked })}/></label>)}
    <button type="button" className="button secondary" onClick={()=>update(standardMotion)}>Reset Motion</button>
    <p>Selected pulses show modeled connection direction. System reduced-motion preferences take precedence.</p>
  </div>;
}
