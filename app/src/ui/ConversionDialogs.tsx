import { useState } from 'react';
import { ArrowRight, Cable, CircuitBoard } from 'lucide-react';
import type { Assist, ChainOption } from '../domain/conversion';
import { opticalModules } from '../domain/converter-profiles';
import { portText, signalName } from '../domain/hardware';
import { endpointPort, type Device, type Page } from '../domain/model';
import { Modal } from './primitives';

export function ConversionDialog({page,assist,close,confirm}:{page:Page;assist:Assist;close:()=>void;confirm:(option:ChainOption,length:number|undefined,manual:boolean)=>void}){
  const [choice,setChoice]=useState('');
  const [brand,setBrand]=useState('');
  const [path,setPath]=useState('');
  const available=assist.options.filter(option=>(!brand||option.hops[0]?.profile.manufacturer===brand)&&
    (!path||(path==='configuration')===!!option.configuration));
  const brands=[...new Set(assist.options.map(option=>option.hops[0]!.profile.manufacturer))];
  const [length,setLength]=useState('');
  const [manual,setManual]=useState(false);
  const [error,setError]=useState('');
  const fiber=assist.kind==='fiber';
  const source=endpointPort(page,assist.from),target=endpointPort(page,assist.to);
  const selected=available.find(option=>option.id===choice);
  const lengthNumber=length.trim()?Number(length):undefined;
  const endpoints=[
    {endpoint:assist.from,port:source,label:'Source'},
    {endpoint:assist.to,port:target,label:'Destination'},
  ];
  return <Modal title={fiber?'Convert to Fiber Link':'Converter Required'} close={close}>
    <form className="modal-content conversion-dialog" onSubmit={event=>{
      event.preventDefault();
      if(!selected)return;
      if(lengthNumber!==undefined&&(!Number.isFinite(lengthNumber)||lengthNumber<=0||lengthNumber>1_000_000)){
        setError('Enter a positive planned length in metres.');return;
      }
      if(lengthNumber!==undefined&&selected.maxMeters!==undefined&&lengthNumber>selected.maxMeters){
        setError('This pairing has a published limit of '+selected.maxMeters.toLocaleString('en-US')+' m.');return;
      }
      try{confirm(selected,lengthNumber,manual);}catch(reason){setError((reason as Error).message);}
    }}>
      <div className="conversion-endpoints">{endpoints.map(({endpoint,port,label})=><div key={label}>
        <span className="item-code">{label}</span>
        <strong>{page.devices.find(device=>device.id===endpoint.deviceId)?.name}</strong>
        <span>{port&&portText(port)} · {port?.format??'Unknown format'}</span>
      </div>)}</div>
      <p className="muted">{fiber?signalName(assist.replacement!.original.signal)+' · ':''}{assist.reason}</p>
      <div className="library-selects">
        <select aria-label="Converter brand" value={brand} onChange={event=>{setBrand(event.target.value);setChoice('');}}>
          <option value="">All brands</option>{brands.map(maker=><option key={maker}>{maker}</option>)}
        </select>
        <select aria-label="Conversion type" value={path} onChange={event=>{setPath(event.target.value);setChoice('');}}>
          <option value="">All configurations</option><option value="direct">No additional setup</option>
          <option value="configuration">Requires hardware setup</option>
        </select>
      </div>
      <fieldset className="conversion-choices"><legend>{fiber?'Transmitter and receiver':'Choose a converter'}</legend>
        {available.map(option=><label key={option.id} className="conversion-option">
          <input type="radio" name="conversion-hardware" value={option.id} checked={option.id===choice} onChange={()=>{setChoice(option.id);setError('');}}/>
          {fiber?<Cable size={17}/>:<CircuitBoard size={17}/>}
          <span><strong>{option.name}</strong><small>{option.details}</small>
            <small>{option.conditional?'Conditional · verify the active formats.':'Verified for the declared formats.'}</small>
            {option.adaptations?.length?<small>Passive connection · {option.adaptations.join(' · ')}</small>:null}
            {option.configuration&&<small>{option.configuration}</small>}
            {fiber&&<small>{option.maxMeters?'Published limit · '+option.maxMeters.toLocaleString('en-US')+' m':'Published limit unavailable for this configuration'}</small>}
          </span>
        </label>)}
        {!available.length&&<p className="muted">No model matches these filters.</p>}
      </fieldset>
      {selected?.hops[0]?.profile.provenance&&<a href={selected.hops[0].profile.provenance.url} target="_blank" rel="noreferrer">Manufacturer specifications ↗</a>}
      {!fiber&&<p className="muted">HDMI copy protection and hardware-specific settings can affect the physical signal.</p>}
      {fiber&&<label className="field">Planned fiber length (metres)<input type="number" step="any" min="0" value={length} placeholder="Optional" onChange={event=>{setLength(event.target.value);setError('');}}/>
        <small>The published limit supports planning. Field performance depends on the installation and optical budget.</small></label>}
      <label className="conversion-toggle"><input type="checkbox" checked={manual} onChange={event=>setManual(event.target.checked)}/> Choose placement on the canvas</label>
      {error&&<p className="conversion-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary" disabled={!selected}><ArrowRight size={16}/>{manual?'Choose positions':fiber?'Insert fiber link':'Insert converter'}</button>
      </div>
    </form>
  </Modal>;
}

export function OpticalModuleDialog({device,close,save}:{device:Device;close:()=>void;save:(module?:string)=>void}){
  const initial=device.hardware?.profile.opticalModule??'';
  const [value,setValue]=useState(initial);
  return <Modal title="Configure Optical Module" close={close}>
    <form className="modal-content" onSubmit={event=>{event.preventDefault();save(value||undefined);}}>
      <p className="muted">{device.name} uses a dedicated Optical SDI module. The slot stays in the physical inventory when empty.</p>
      <label className="field">Installed module<select value={value} onChange={event=>setValue(event.target.value)}>
        <option value="">Empty slot · configuration required</option>
        {opticalModules.map(module=><option key={module.id} value={module.id}>{module.name}</option>)}
      </select></label>
      {value&&<p className="muted">LC single-mode · 1310 nm · independent optical input and output</p>}
      <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button>
        <button className="button primary" disabled={value===initial}>Review module change</button></footer>
    </form>
  </Modal>;
}
