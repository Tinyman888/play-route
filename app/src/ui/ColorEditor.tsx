import { useId, useState, type PointerEvent, type CSSProperties, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { contrastInk, headerPresets } from '../domain/header-color';
import { Modal } from './primitives';

type Hsv={h:number;s:number;v:number};
const valid=(text:string)=>/^#[0-9a-f]{6}$/i.test(text);
const rgb=(hex:string)=>[1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16)) as [number,number,number];
const toHex=(channels:number[])=>'#'+channels.map(value=>Math.round(value).toString(16).padStart(2,'0')).join('');
function hsv(hex:string):Hsv{
  const [r,g,b]=rgb(hex).map(value=>value/255);
  const high=Math.max(r!,g!,b!),low=Math.min(r!,g!,b!),difference=high-low;
  const hue=!difference?0:high===r?(g!-b!)/difference:high===g?(b!-r!)/difference+2:(r!-g!)/difference+4;
  return {h:(360+hue*60)%360,s:high?difference/high:0,v:high};
}
function hex({h,s,v}:Hsv){
  const f=(n:number)=>{const k=(n+h/60)%6;return 255*(v-v*s*Math.max(0,Math.min(k,4-k,1)));};
  return toHex([f(5),f(3),f(1)]);
}
const key='play-route.recentColors';
function recent():string[]{
  try {const items=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(items)?items.filter((item):item is string=>typeof item==='string'&&valid(item)).slice(0,8):[];}
  catch{return [];}
}

export function ColorEditor({title,current,fallback,preview,saveLabel,resetLabel='Reset to default',requireChoice=false,close,save}:{
  title:string;resetLabel?:string;requireChoice?:boolean;current?:string;fallback:string;preview:ReactNode;saveLabel:string;close:()=>void;save:(value?:string)=>void;
}){
  const [value,setValue]=useState(current);
  const [draft,setDraft]=useState(current??fallback);
  const [wheel,setWheel]=useState(()=>hsv(current??fallback));
  const [chosen,setChosen]=useState(!requireChoice);
  const [error,setError]=useState(false);
  const [history]=useState(recent);
  const id=useId();
  const effective=value??fallback;
  const accept=(next?:string)=>{
    setChosen(true);setValue(next);setDraft(next??fallback);setError(false);setWheel(hsv(next??fallback));
  };
  const setHsv=(next:Hsv)=>{const color=hex(next);setChosen(true);setWheel(next);setValue(color);setDraft(color);setError(false);};
  function point(event:PointerEvent<HTMLDivElement>){
    const rect=event.currentTarget.getBoundingClientRect(),x=(event.clientX-rect.x)/rect.width*2-1,y=(event.clientY-rect.y)/rect.height*2-1;
    setHsv({...wheel,h:(Math.atan2(y,x)*180/Math.PI+360)%360,s:Math.min(1,Math.hypot(x,y))});
  }
  return <Modal title={title} close={close}><form className="modal-content color-editor" onSubmit={event=>{
    event.preventDefault();
    if(!chosen)return;
    if(!valid(draft)){setError(true);return;}
    if(value)try{localStorage.setItem(key,JSON.stringify([value,...history.filter(color=>color!==value)].slice(0,8)));}catch{}
    save(value);close();
  }}>
    <div className="header-color-sample" style={{background:effective,color:contrastInk(effective)}}>{preview}</div>
    <div className="header-swatches" role="group" aria-label="Color presets">
      {headerPresets.map(preset=><button type="button" key={preset.hex} title={preset.name} aria-label={preset.name} aria-pressed={value===preset.hex} onClick={()=>accept(preset.hex)}
        style={{'--swatch':preset.hex,'--swatch-ink':contrastInk(preset.hex)} as CSSProperties}>{value===preset.hex&&<Check size={15}/>}</button>)}
    </div>
    {!!history.length&&<div className="header-swatches" role="group" aria-label="Recently used colors">{history.map(color=>
      <button type="button" key={color} title={color} aria-label={color} onClick={()=>accept(color)} style={{'--swatch':color} as CSSProperties}/>)}</div>}
    <div className="color-fields">
      <div className="color-wheel" aria-hidden="true" onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);point(event);}}
        onPointerMove={event=>{if(event.currentTarget.hasPointerCapture(event.pointerId))point(event);}}>
        <i style={{left:50+Math.cos(wheel.h*Math.PI/180)*wheel.s*48+'%',top:50+Math.sin(wheel.h*Math.PI/180)*wheel.s*48+'%',background:effective}}/>
      </div>
      <div>
        <label className="field">Hue<input type="range" min="0" max="359" value={Math.round(wheel.h)%360} onChange={event=>setHsv({...wheel,h:event.target.valueAsNumber})}/></label>
        <label className="field">Saturation<input type="range" min="0" max="100" value={Math.round(wheel.s*100)} onChange={event=>setHsv({...wheel,s:event.target.valueAsNumber/100})}/></label>
        <label className="field">Brightness<input type="range" min="0" max="100" value={Math.round(wheel.v*100)} onChange={event=>setHsv({...wheel,v:event.target.valueAsNumber/100})}/></label>
      </div>
    </div>
    <div className="color-numbers">
      <label className="field" htmlFor={id}>HEX<input id={id} value={draft} maxLength={7} aria-invalid={error} onChange={event=>{
        const next=event.target.value;setDraft(next);setError(!valid(next));if(valid(next))accept(next.toLowerCase());
      }}/></label>
      {rgb(effective).map((value,index)=><label className="field" key={index}>{['Red','Green','Blue'][index]}<input type="number" min="0" max="255" value={value} onChange={event=>{
        if(!Number.isFinite(event.target.valueAsNumber))return;
        const channels=rgb(effective);channels[index]=Math.max(0,Math.min(255,event.target.valueAsNumber));accept(toHex(channels));
      }}/></label>)}
      <label className="field">Custom color<input type="color" value={effective} onChange={event=>accept(event.target.value)}/></label>
    </div>
    {error&&<p role="alert" className="form-error">Enter six hexadecimal digits, starting with #.</p>}
    <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button>
      <button type="button" className="button secondary" onClick={()=>accept(undefined)}>{resetLabel}</button>
      <button className="button primary" disabled={!chosen}>{saveLabel}</button></footer>
  </form></Modal>;
}
