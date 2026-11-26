import { useEffect, useState } from 'react';
import { create } from 'zustand';
import type { Endpoint, Point } from './domain/model';

type Intensity = 'reduced' | 'standard' | 'enhanced';
export type MotionSettings = { intensity: Intensity; glow: boolean; flow: boolean; focus: boolean; snap: boolean; smooth: boolean };
const key = 'play-route.motion';
export const standardMotion: MotionSettings = { intensity: 'standard', glow: true, flow: true, focus: false, snap: true, smooth: true };
function restore(): MotionSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!saved || typeof saved !== 'object') return standardMotion;
    const base = { ...standardMotion };
    if (['reduced','standard','enhanced'].includes(saved.intensity)) base.intensity = saved.intensity;
    for (const field of ['glow','flow','focus','snap','smooth'] as const) {
      if (typeof saved[field] === 'boolean') base[field] = saved[field];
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

export function useMotionContext(intensity: Intensity) {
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
  return { reduced: osReduced || intensity === 'reduced', hidden };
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
  return <div className="modal-content motion-options">
    <fieldset><legend>Animation intensity</legend>
      <div className="motion-choices">{(['reduced','standard','enhanced'] as const).map(level =>
        <label key={level}><input type="radio" name="intensity" checked={settings.intensity === level} onChange={() => update({ intensity: level })}/>
          {level[0]!.toUpperCase()+level.slice(1)}</label>)}</div>
    </fieldset>
    {([['glow','Signal Glow'],['flow','Animated Signal Flow'],['focus','Focus Mode'],['snap','Magnetic Port Snapping'],['smooth','Smooth Viewport Transitions']] as const)
      .map(([field,label]) => <label className="motion-toggle" key={field}><span>{label}</span><input type="checkbox" checked={settings[field]} onChange={e => update({ [field]: e.target.checked })}/></label>)}
    <p>Selected pulses show modeled connection direction. System reduced-motion preferences take precedence.</p>
  </div>;
}
