import { useState } from 'react';
import { CABLE_LABEL_LIMIT, PORT_NOTES_LIMIT, SIGNAL_LABEL_LIMIT, type Device, type Port } from '../domain/model';
import { headerColorFor } from '../domain/header-color';
import { Modal } from './primitives';
import { ColorEditor } from './ColorEditor';

export function PortNoteEditor({port,viewer,close,save}:{port:Port;viewer:boolean;close:()=>void;save:(value:string)=>void}) {
  const [value,setValue]=useState(port.notes??'');
  const [error,setError]=useState('');
  return <Modal title="Port Notes" close={close}><form className="modal-content" onSubmit={event=>{
    event.preventDefault();
    try{save(value);}catch(reason){setError(reason instanceof Error?reason.message:'Port Notes could not be saved.');}
  }}>
    <p>{port.label}{port.alias&&' · '+port.alias}</p>
    {viewer?<p className="notes-value">{port.notes||'No Port Notes.'}</p>:<>
      <label className="field">Port Notes<textarea autoFocus rows={6} maxLength={PORT_NOTES_LIMIT} value={value} onChange={event=>setValue(event.target.value)}/></label>
      {error&&<p className="form-error" role="alert">{error}</p>}
    </>}
    <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>{viewer?'Done':'Cancel'}</button>
      {!viewer&&<><button type="button" className="button secondary" disabled={!value} onClick={()=>setValue('')}>Clear notes</button><button className="button primary">Save notes</button></>}</footer>
  </form></Modal>;
}

export function TextAnnotation({kind,current,context,close,save}:{kind:'Signal Label'|'Cable label';current?:string;context?:string;close:()=>void;save:(value:string)=>void}) {
  const [value,setValue]=useState(current??'');
  const [error,setError]=useState('');
  return <Modal title={'Edit '+kind} close={close}><form className="modal-content" onSubmit={event=>{
    event.preventDefault();
    try{save(value);close();}catch(reason){setError(reason instanceof Error?reason.message:'Label could not be saved.');}
  }}>
    {context&&<p>{context}</p>}
    <label className="field">{kind}<input autoFocus maxLength={kind==='Signal Label'?SIGNAL_LABEL_LIMIT:CABLE_LABEL_LIMIT} value={value} onChange={event=>setValue(event.target.value)}/></label>
    {error&&<p className="form-error" role="alert">{error}</p>}
    <footer className="modal-actions"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary">Save label</button></footer>
  </form></Modal>;
}

export function HeaderColorEditor({device,close,save}:{device:Device;close:()=>void;save:(value?:string)=>void}) {
  return <ColorEditor title="Device header color" current={device.headerColor} fallback={headerColorFor({...device,headerColor:undefined})??'#314355'}
    preview={device.name} close={close} save={save} saveLabel="Save header color"/>;
}
