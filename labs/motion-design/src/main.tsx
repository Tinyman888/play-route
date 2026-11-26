import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion } from 'motion/react';
import { cables, presets, type Cable, type Easing, type Preset, type Pulse, type Transition } from './scene';
import { SignalDiagram, type DiagramApi } from './SignalDiagram';
import './styles.css';

const labels = {
  connect:<><circle cx="5" cy="7" r="2"/><circle cx="19" cy="17" r="2"/><path d="M7 7h6a3 3 0 0 1 0 6h-2a2 2 0 0 0 0 4h6"/></>,
  source:<><circle cx="12" cy="12" r="5"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></>,
  target:<><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></>,
  fit:<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>,
  moon:<path d="M20.9 14.3A9 9 0 0 1 9.7 3.1 9 9 0 1 0 20.9 14.3Z"/>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
  arrow:<path d="M4 12h15m-5-5 5 5-5 5"/>,
  close:<path d="m6 6 12 12M18 6 6 18"/>,
};

function Icon({name,size=16}:{name:keyof typeof labels;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{labels[name]}</svg>;
}

function Slider({label,value,min,max,step=1,unit,onChange}:{
  label:string;value:number;min:number;max:number;step?:number;unit:string;onChange:(value:number)=>void;
}) {
  return <label className="slider">
    <span>{label}<span className="slider-value" aria-hidden="true">{value}{unit}</span></span>
    <input aria-label={label} aria-valuetext={value+unit} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(event.target.valueAsNumber)}/>
  </label>;
}

function MotionLab() {
  const [preset,setPreset]=useState<Preset>('Premium');
  const [intensity,setIntensity]=useState(100);
  const [speed,setSpeed]=useState(presets.Premium.speed);
  const [glow,setGlow]=useState(presets.Premium.glow);
  const [trail,setTrail]=useState(presets.Premium.trail);
  const [endpoints,setEndpoints]=useState(true);
  const [easing,setEasing]=useState<Easing>(presets.Premium.easing);
  const [engine,setEngine]=useState<Transition>('Native CSS');
  const [pulse,setPulse]=useState<Pulse>('Luminous trail');
  const [theme,setTheme]=useState<'Dark'|'Light'>('Dark');
  const [selected,setSelected]=useState<Cable|null>(cables[0]!);
  const [osReduced,setOsReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced=osReduced||preset==='Reduced';
  const canvas=useRef<DiagramApi>(null);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setOsReduced(media.matches);
    media.addEventListener('change',update);
    return ()=>media.removeEventListener('change',update);
  },[]);
  function choosePreset(next:Preset) {
    const values=presets[next];
    setPreset(next);
    setIntensity(next==='Reduced'?0:100);
    setSpeed(values.speed);
    setGlow(values.glow);
    setTrail(values.trail);
    setEasing(values.easing);
    setEndpoints(true);
  }
  const selectionContent=<>
    <div className="selection-title">
      <span className="selection-label">{selected?'Selected connection':'No cable selected'}</span>
      <strong>{selected?.title??'Choose a cable in the diagram'}</strong>
    </div>
    {selected&&<div className="selection-route">
      <div><span>CG Main</span><strong>{selected.source}</strong></div>
      <Icon name="arrow" size={17}/>
      <div><span>ATEM Switcher</span><strong>{selected.destination}</strong></div>
    </div>}
  </>;
  return <div className="lab" data-theme={theme.toLowerCase()} data-preset={preset} data-reduced={reduced}
    onKeyDown={event=>{if(event.key==='Escape')setSelected(null);}}>
    <header className="topbar">
      <div className="top-inner">
        <div className="brand">
          <span className="brand-mark"><Icon name="connect" size={22}/></span>
          <div><strong>Play Route</strong><span>by PlayMedia</span></div>
        </div>
        <div className="theme-switch" role="group" aria-label="Theme">
          {(['Dark','Light'] as const).map(value=><button type="button" key={value} aria-pressed={theme===value} onClick={()=>setTheme(value)}>
            <Icon name={value==='Dark'?'moon':'sun'} size={15}/>{value}
          </button>)}
        </div>
      </div>
    </header>
    <main>
      <div className="intro">
        <h1>Motion Design Lab</h1>
        <p>Compare signal flow, endpoint feedback and camera motion on the same broadcast diagram.</p>
      </div>
      <div className="workspace">
        <section className="signal-card" aria-label="Signal preview">
          <div className="canvas-tools">
            <div className="canvas-title">
              <h2>Broadcast patch</h2>
              <span>CG Main → ATEM Switcher</span>
            </div>
            <div className="navigation">
              <button type="button" disabled={!selected} onClick={()=>selected&&canvas.current?.focus(selected.points[0]!)}><Icon name="source"/> Locate source</button>
              <button type="button" disabled={!selected} onClick={()=>selected&&canvas.current?.focus(selected.points.at(-1)!)}><Icon name="target"/> Locate destination</button>
              <button type="button" onClick={()=>canvas.current?.fit()}><Icon name="fit"/> Fit diagram</button>
            </div>
          </div>
          <SignalDiagram ref={canvas} selected={selected} onSelect={setSelected} intensity={intensity} speed={speed} glow={glow} trail={trail}
            endpoints={endpoints} easing={easing} engine={engine} pulse={pulse} scale={presets[preset].scale} reduced={reduced}/>
          <div className="selection-footer">
            <div className="selection-viewport" role="status">
              {engine==='Motion for React'&&!reduced
                ? <AnimatePresence initial={false}>
                    <motion.div key={selected?.id??'none'} className="selection-detail motion-detail" data-panel-engine="Motion for React"
                      initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-3}}
                      transition={{duration:.22,ease:[.2,.7,.2,1]}}>{selectionContent}</motion.div>
                  </AnimatePresence>
                : <div key={selected?.id??'none'} className="selection-detail native-detail" data-panel-engine="Native CSS">{selectionContent}</div>}
            </div>
            <button type="button" className="clear" disabled={!selected} onClick={()=>setSelected(null)}><Icon name="close" size={15}/> Clear selection</button>
          </div>
        </section>
        <aside className="controls" aria-label="Motion controls">
          <section className="control-section">
            <h2>Motion preset</h2>
            <div className="presets" role="group" aria-label="Motion preset">
              {(Object.keys(presets) as Preset[]).map(value=><button type="button" key={value} aria-pressed={preset===value} onClick={()=>choosePreset(value)}>
                <span>{value}</span><small>{presets[value].description}</small>
              </button>)}
            </div>
          </section>
          <section className="control-section">
            <h2>Connection</h2>
            <div className="cable-choices" role="group" aria-label="Connection">
              {cables.map(cable=><button type="button" key={cable.id} aria-pressed={selected?.id===cable.id} onClick={()=>setSelected(selected?.id===cable.id?null:cable)}>
                <i style={{'--swatch':cable.color} as React.CSSProperties} aria-hidden="true"/>{cable.title}
              </button>)}
            </div>
            {osReduced&&<p className="motion-note">System Reduced Motion is active.</p>}
            <fieldset className="tuning" disabled={reduced}><legend className="sr-only">Live motion tuning</legend>
              <Slider label="Intensity" value={intensity} min={0} max={100} unit="%" onChange={setIntensity}/>
              <Slider label="Pulse speed" value={speed} min={160} max={480} step={5} unit=" px/s" onChange={setSpeed}/>
              <Slider label="Glow" value={glow} min={0} max={100} unit="%" onChange={setGlow}/>
              <Slider label="Trail length" value={trail} min={0} max={108} unit=" px" onChange={setTrail}/>
            </fieldset>
            <label className="switch-row"><span>Endpoint emphasis</span><input type="checkbox" checked={endpoints} onChange={event=>setEndpoints(event.target.checked)}/></label>
          </section>
          <section className="control-section compare">
            <h2>Compare motion</h2>
            <Choice label="Navigation easing" value={easing} onChange={setEasing} choices={['Balanced','Glide','Quick']}/>
            <Choice label="UI transitions" value={engine} onChange={setEngine} choices={['Native CSS','Motion for React']}/>
            <Choice label="Cable pulse" value={pulse} onChange={setPulse} choices={['Luminous trail','M1.4.1 reference']}/>
          </section>
        </aside>
      </div>
      <p className="workspace-note">Drag the canvas to pan. Scroll to zoom. Click a cable to select it.</p>
    </main>
  </div>;
}

function Choice<T extends string>({label,value,onChange,choices}:{label:string;value:T;onChange:(value:T)=>void;choices:T[]}):ReactNode {
  return <label className="choice"><span>{label}</span><select aria-label={label} value={value} onChange={event=>onChange(event.target.value as T)}>
    {choices.map(choice=><option key={choice}>{choice}</option>)}
  </select></label>;
}

createRoot(document.getElementById('root')!).render(<MotionLab/>);
