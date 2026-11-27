import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { blankCustom, buildEquipment, connectorTypes, deviceCategories, downloadEquipment, generateRule, iconChoices, newPort, newRule, portFunctions } from '../domain/custom-equipment';
import { deviceSize, portAnchor } from '../domain/geometry';
import { type DisplayMode, type HardwareProfile, type PortRule, type Socket } from '../domain/hardware';
import { projectPorts } from '../domain/port-view';
import { fontScale, usePreferences } from '../preferences';
import { patchLayout } from '../domain/patch-layout';
import { headerColorFor, contrastInk } from '../domain/header-color';
import { PatchBody } from './PatchBody';
import { domains, id, signals, type Device, type Domain, type Role, type Side } from '../domain/model';
import { Modal } from './primitives';
import { NodeHeading } from './NodeHeading';

const roles:Role[]=['input','output','bidirectional'];
const sides:Side[]=['left','right','top','bottom'];
const round=(value:string,min:number,max:number)=>Math.min(max,Math.max(min,Math.trunc(Number(value)||0)));
const titled=(value:string)=>value[0]!.toUpperCase()+value.slice(1);
type Overrides = Record<string,Partial<Socket>|null>;

function initialOverrides(profile:HardwareProfile):Overrides {
  const byKey=new Map(profile.sockets.map(port=>[port.key,port]));
  return Object.fromEntries((profile.rules??[]).flatMap(rule=>generateRule(rule)).flatMap<[string,Partial<Socket>|null]>(port=>{
    const real=byKey.get(port.key);
    if(!real) return [[port.key,null]];
    const patch=Object.fromEntries(Object.keys({...port,...real}).filter(key=>key!=='order'&&JSON.stringify(port[key as keyof Socket])!==JSON.stringify(real[key as keyof Socket])).map(key=>[key,real[key as keyof Socket]]));
    return Object.keys(patch).length?[[port.key,patch]]:[];
  }));
}

function PortFields({port,set,individual=false}:{port:Socket;set:(patch:Partial<Socket>)=>void;individual?:boolean}) {
  const custom=port.connector.startsWith('Custom:');
  const connector=custom?'Custom: unspecified':port.connector;
  const allConnectors=connectorTypes.includes(connector)?connectorTypes:[connector,...connectorTypes];
  return <>
    <div className="builder-grid">
      {individual&&<label className="field">Physical port label<input maxLength={60} value={port.label} onChange={event=>set({label:event.target.value})}/></label>}
      {individual&&<label className="field">Port group<input maxLength={60} value={port.group} onChange={event=>set({group:event.target.value})}/></label>}
      <label className="field">Connector type<select value={connector} onChange={event=>set({connector:event.target.value,compatibility:undefined})}>{allConnectors.map(value=><option value={value} key={value}>{value==='Custom: unspecified'?'Custom connector':value}</option>)}</select></label>
      <label className="field">Port direction<select value={port.logical?'logical':port.informational?'reference':port.role} onChange={event=>{
        const value=event.target.value;
        if(value==='reference'||value==='logical') set({informational:value==='reference',logical:value==='logical',role:'input',modes:undefined,side:'bottom'});
        else set({informational:false,logical:false,role:value as Role,side:value==='output'?'right':'left'});
      }}>{roles.map(value=><option key={value} value={value}>{titled(value)}</option>)}<option value="reference">Informational interface</option><option value="logical">Logical endpoint</option></select></label>
      {custom&&<label className="field">Custom connector name<input maxLength={32} value={port.connector.slice(7).trimStart().replace(/^unspecified$/,'')} placeholder="e.g. Tally multipin" onChange={event=>set({connector:'Custom: '+(event.target.value||'unspecified')})}/></label>}
      <label className="field">Port function<input list="custom-port-functions" maxLength={100} value={port.function} onChange={event=>set({function:event.target.value})}/></label>
      <label className="field">Port position<select value={port.side} onChange={event=>set({side:event.target.value as Side})}>{sides.map(value=><option key={value} value={value}>{titled(value)}</option>)}</select></label>
      <label className="field">Primary signal profile<select value={port.capabilities[0]??'unknown'} onChange={event=>set({capabilities:[...new Set([event.target.value,...port.capabilities.slice(1)])]})}>
        {Object.entries(signals).map(([key,signal])=><option key={key} value={key}>{signal.name}</option>)}
      </select></label>
    </div>
    <details className="builder-disclosure"><summary>Advanced port capabilities</summary>
      <div className="builder-grid">
        <label className="field">Physical termination limit<input type="number" min={1} max={32} value={port.capacity} onChange={event=>set({capacity:round(event.target.value,1,32)})}/></label>
        <label className="field">Shared channel key<input maxLength={160} placeholder="Optional · same key excludes other sockets" value={port.exclusive??''} onChange={event=>set({exclusive:event.target.value||undefined})}/></label>
        {custom&&<label className="field">Explicit cable compatibility key<input maxLength={60} placeholder="Blank = unknown compatibility" value={port.compatibility??''} onChange={event=>set({compatibility:event.target.value||undefined})}/></label>}
        <label className="field">Technical notes<input maxLength={240} placeholder="Format, pinout, channel count or sample rate" value={port.technical??''} onChange={event=>set({technical:event.target.value||undefined})}/></label>
      </div>
      <fieldset><legend>Supported operating modes</legend><div className="capabilities">{roles.map(mode=><label key={mode}><input type="checkbox" checked={!!port.modes?.includes(mode)} onChange={event=>{
        const next=event.target.checked?[...new Set([...(port.modes??[]),mode])]:port.modes?.filter(item=>item!==mode)??[];
        set({modes:next.length?next:undefined});
      }}/>{titled(mode)}</label>)}</div></fieldset>
      <fieldset><legend>Supported signal profiles</legend><div className="capabilities">{Object.entries(signals).map(([key,signal])=><label key={key}><input type="checkbox" checked={port.capabilities.includes(key)} onChange={event=>set({capabilities:event.target.checked?[...port.capabilities,key]:port.capabilities.filter(value=>value!==key)})}/>{signal.name}</label>)}</div></fieldset>
    </details>
  </>;
}

function NodePreview({profile}:{profile:HardwareProfile}) {
  const [mode,setMode]=useState<DisplayMode>('full');
  const map=useMemo(()=>new Map(),[]);
  const fontSize=usePreferences(state=>state.values.fontSize);
  const device:Device={id:'device-builder',templateId:profile.id,name:profile.name||'Custom device',code:profile.code||'DEV',category:profile.category,at:{x:0,y:0},
    ports:profile.sockets.map(port=>({...port,id:port.key})),hardware:{profileId:profile.id,profile,kind:profile.kind,manufacturer:profile.manufacturer,model:profile.model,version:profile.version}};
  device.projection=projectPorts(device,mode,map,null,fontScale[fontSize]);
  const layout=patchLayout(device)!;
  const color=headerColorFor(device);
  const size=deviceSize(device);
  const scale=Math.min(1,290/size.width);
  return <aside className="builder-preview" aria-label="Live hardware preview">
    <h3>Live hardware preview</h3>
    <p>{[profile.manufacturer,profile.model,profile.category].filter(Boolean).join(' · ')}</p>
    <div className="port-view-selectors">{(['compact','connected','full'] as const).map(item=><button key={item} type="button" aria-pressed={mode===item} onClick={()=>setMode(item)}>{titled(item)}</button>)}</div>
    <p>{profile.sockets.filter(port=>!port.logical).length} physical · {mode}</p>
    <div className="preview-viewport full-preview" style={{height:size.height*scale+20}}>
      <div className="device-card preview-card patch-node preview-builder-node" style={{width:size.width,height:size.height,transform:'scale('+scale+')','--patch-head-top':layout.headTop+'px','--patch-head-height':layout.headHeight+'px','--patch-code-width':layout.codeWidth+'px',...(color?{'--node-header':color,'--node-header-ink':contrastInk(color)}:{})} as CSSProperties}>
        <div className="device-head"><NodeHeading device={device}/></div>
        <PatchBody device={device} mapping={map}/>
        {device.ports.filter(port=>device.projection?.visible.includes(port.id)).map(port=>{
          const at=portAnchor(device,port);
          return <div className={'device-port preview-port port-'+port.side+' domain-'+(signals[port.capabilities[0]??'']?.domain??'video')} key={port.id} style={{left:at.x,top:at.y}} title={port.label+' · '+port.group}><span className="port-target inactive"><span className="port-center"/></span></div>;
        })}
      </div>
    </div>
    <dl className="preview-counts">
      {roles.map(role=><div key={role}><dt>{titled(role)}</dt><dd>{profile.sockets.filter(port=>port.role===role&&!port.informational&&!port.logical).length}</dd></div>)}
      <div><dt>Reference / logical</dt><dd>{profile.sockets.filter(port=>port.informational||port.logical).length}</dd></div>
    </dl>
    {[...new Set(profile.sockets.map(port=>port.group))].map(group=><details className="builder-disclosure" key={group}><summary>{group} · {profile.sockets.filter(port=>port.group===group).length}</summary><p>{profile.sockets.filter(port=>port.group===group).map(port=>port.label).join(', ')}</p></details>)}
  </aside>;
}

export function DeviceBuilder({ initial, editing=false, importing=false, inUse=false, close, save, remove }:{
  initial?:HardwareProfile;editing?:boolean;importing?:boolean;inUse?:boolean;close:()=>void;
  save:(profile:HardwareProfile,place:boolean)=>Promise<void>;remove?:()=>Promise<void>;
}) {
  const [base,setBase]=useState(()=>structuredClone(initial??blankCustom()));
  const [individual,setIndividual]=useState(()=>base.sockets.filter(port=>!(base.rules??[]).some(rule=>port.key.startsWith(rule.id+':'))));
  const [rules,setRules]=useState(base.rules??[]);
  const [overrides,setOverrides]=useState(()=>initialOverrides(base));
  const [focused,setFocused]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [deleting,setDeleting]=useState(false);
  const patch=(value:Partial<HardwareProfile>)=>setBase(previous=>({...previous,...value}));
  const sockets=[...rules.flatMap(generateRule).flatMap(port=>overrides[port.key]===null?[]:[{...port,...overrides[port.key]}]),...individual].map((port,order)=>({...port,order}));
  const draft={...base,rules,sockets,version:editing?(initial?.version??0)+1:1};
  function editRule(index:number,delta:Partial<PortRule>) {setRules(rows=>rows.map((row,j)=>j===index?{...row,...delta}:row));}
  function moveRule(index:number,step:number) {
    setRules(rows=>{const next=[...rows];[next[index],next[index+step]]=[next[index+step]!,next[index]!];return next;});
  }
  function editSocket(port:Socket,delta:Partial<Socket>) {
    if(individual.some(socket=>socket.key===port.key)) setIndividual(rows=>rows.map(row=>row.key===port.key?{...row,...delta}:row));
    else setOverrides(rows=>({...rows,[port.key]:{...rows[port.key],...delta}}));
  }
  const selected=sockets.find(port=>port.key===focused);
  const report=(reason:unknown)=>setError(reason instanceof Error?reason.message:'The equipment profile could not be saved.');
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const intent=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    setError('');setBusy(true);
    try { await save(buildEquipment(draft),intent==='place'); } catch(reason) {report(reason);} finally {setBusy(false);}
  }
  function writeReference(url:string) {
    patch({provenance:url?{...base.provenance,url,scope:'user-created',publisher:base.provenance?.publisher??base.manufacturer,section:base.provenance?.section??'User reference',reviewed:base.provenance?.reviewed??''}:undefined});
  }
  return <Modal title={importing?'Review imported equipment':editing?'Edit saved equipment':'Device Builder'} close={close}>
    <form className="modal-content builder custom-builder" onSubmit={submit}>
      <datalist id="custom-port-functions">{portFunctions.map(value=><option key={value} value={value}/>)}</datalist>
      <div className="custom-builder-layout">
        <div className="builder-fields">
          {importing&&<p className="import-note">Review the imported ports. Saving creates a separate local profile.</p>}
          {editing&&<p className="import-note">Saving creates revision {draft.version}. Existing project devices keep their current revision.</p>}
          <section className="builder-section"><h3>Equipment information <span>User-created</span></h3>
            <div className="builder-grid">
              <label className="field">Equipment name<input autoFocus required maxLength={120} value={base.name} onChange={event=>patch({name:event.target.value})}/></label>
              <label className="field">Device code<input required maxLength={32} value={base.code} onChange={event=>patch({code:event.target.value})}/></label>
              <label className="field">Manufacturer<input maxLength={100} value={base.manufacturer} onChange={event=>patch({manufacturer:event.target.value})}/></label>
              <label className="field">Model<input maxLength={120} value={base.model} onChange={event=>patch({model:event.target.value})}/></label>
              <label className="field">Device category<select value={base.category} onChange={event=>patch({category:event.target.value})}>{[...new Set([base.category,...deviceCategories])].map(value=><option key={value}>{value}</option>)}</select></label>
              <label className="field">Node icon<select value={base.icon??''} onChange={event=>patch({icon:event.target.value||undefined})}><option value="">Automatic</option>{iconChoices.map(value=><option key={value} value={value}>{titled(value)}</option>)}</select></label>
            </div>
            <details className="builder-disclosure"><summary>More equipment information</summary><div className="builder-grid">
              <label className="field">Signal domain<select value={base.domain} onChange={event=>patch({domain:event.target.value as Domain})}>{Object.entries(domains).map(([key,value])=><option key={key} value={key}>{value}</option>)}</select></label>
              <label className="field">Node accent<input type="color" value={base.color??'#4ac8af'} onChange={event=>patch({color:event.target.value})}/></label>
              <label className="field">Hardware revision<input maxLength={120} value={base.revision??''} onChange={event=>patch({revision:event.target.value})}/></label>
              <label className="field">SKU<input maxLength={120} value={base.sku??''} onChange={event=>patch({sku:event.target.value})}/></label>
              <label className="field">Specification URL<input type="url" maxLength={1000} value={base.provenance?.url??''} onChange={event=>writeReference(event.target.value)}/></label>
              <label className="field">Description<textarea maxLength={400} rows={2} value={base.description??''} onChange={event=>patch({description:event.target.value})}/></label>
              <label className="field">Notes<textarea maxLength={400} rows={2} value={base.notes??''} onChange={event=>patch({notes:event.target.value})}/></label>
            </div></details>
          </section>
          <section className="builder-section">
            <h3>Port groups <button className="button secondary" type="button" disabled={sockets.length>=256} onClick={()=>setRules(rows=>[...rows,newRule(rows.length+1)])}><Plus size={16}/>Add Port Group</button></h3>
            {rules.map((rule,index)=><details className="builder-disclosure group-rule" key={rule.id} open>
              <summary>{rule.socket.group||'Port group'} · {rule.quantity} ports</summary>
              <div className="builder-item">
                <div className="rule-actions">
                  <button className="icon-button" type="button" title="Move group up" aria-label={'Move group '+(index+1)+' up'} disabled={index===0} onClick={()=>moveRule(index,-1)}><ArrowUp size={15}/></button>
                  <button className="icon-button" type="button" title="Move group down" aria-label={'Move group '+(index+1)+' down'} disabled={index===rules.length-1} onClick={()=>moveRule(index,1)}><ArrowDown size={15}/></button>
                  <button className="icon-button" type="button" aria-label={'Duplicate group '+(index+1)} title="Duplicate group" onClick={()=>{
                    setRules(rows=>[...rows,{...structuredClone(rule),id:id(),prefix:rule.prefix.slice(0,48)+' COPY',socket:{...rule.socket,group:rule.socket.group.slice(0,53)+' copy'}}]);
                  }}><Copy size={15}/></button>
                  <button className="icon-button danger" type="button" aria-label={'Remove group '+(index+1)} title="Remove group" onClick={()=>setRules(rows=>rows.filter(row=>row.id!==rule.id))}><Trash2 size={15}/></button>
                </div>
                <div className="builder-grid">
                  <label className="field">Group name<input required maxLength={60} value={rule.socket.group} onChange={event=>editRule(index,{socket:{...rule.socket,group:event.target.value}})}/></label>
                  <label className="field">Naming prefix<input required maxLength={55} value={rule.prefix} onChange={event=>editRule(index,{prefix:event.target.value})}/></label>
                  <label className="field">Quantity<input type="number" min={1} max={256} value={rule.quantity} onChange={event=>editRule(index,{quantity:round(event.target.value,1,256)})}/></label>
                  <label className="field">Numbering starts at<input type="number" min={0} max={9999} value={rule.start} onChange={event=>editRule(index,{start:round(event.target.value,0,9999)})}/></label>
                  <label className="field">Numbering format<select value={rule.digits} onChange={event=>editRule(index,{digits:Number(event.target.value)})}>{[0,2,3,4].map(value=><option key={value} value={value}>{String(1).padStart(value,'0')}</option>)}</select></label>
                </div>
                <PortFields port={rule.socket} set={changes=>editRule(index,{socket:{...rule.socket,...changes}})}/>
              </div>
            </details>)}
          </section>
          <section className="builder-section">
            <h3>Individual ports <button className="button secondary" type="button" disabled={sockets.length>=256} onClick={()=>{const port={...newPort(),label:'PORT '+(sockets.length+1)};setIndividual(rows=>[...rows,port]);setFocused(port.key);}}><Plus size={16}/>Add individual port</button></h3>
            {!!sockets.length&&<label className="field">Edit a socket<select value={selected?.key??''} onChange={event=>setFocused(event.target.value)}><option value="">Choose a socket</option>{sockets.map(port=><option key={port.key} value={port.key}>{port.group} · {port.label}</option>)}</select></label>}
            {selected&&<div className="builder-item"><PortFields port={selected} set={changes=>editSocket(selected,changes)} individual/>
              <button className="button danger" type="button" onClick={()=>{
                if(individual.some(port=>port.key===selected.key)) setIndividual(rows=>rows.filter(port=>port.key!==selected.key));
                else setOverrides(rows=>({...rows,[selected.key]:null}));
                setFocused('');
              }}><Trash2 size={15}/>Remove socket</button></div>}
          </section>
          <details className="builder-section builder-disclosure"><summary>Internal assignments</summary>
            <p>Optional design notes for future signal tracing.</p>
            {(base.internalLinks??[]).map((link,index)=><div className="builder-item" key={index}>
              <label className="field">Assignment source<select value={link.fromKey} onChange={event=>patch({internalLinks:base.internalLinks?.map((entry,j)=>index===j?{...entry,fromKey:event.target.value}:entry)})}><option value="">Choose a port</option>{sockets.map(port=><option key={port.key} value={port.key}>{port.label}</option>)}</select></label>
              <label className="field">Assignment destination<select value={link.toKey} onChange={event=>patch({internalLinks:base.internalLinks?.map((entry,j)=>index===j?{...entry,toKey:event.target.value}:entry)})}><option value="">Choose a port</option>{sockets.map(port=><option key={port.key} value={port.key}>{port.label}</option>)}</select></label>
              <label className="field">Assignment type<select value={link.kind} onChange={event=>patch({internalLinks:base.internalLinks?.map((entry,j)=>index===j?{...entry,kind:event.target.value as 'fixed'|'assignable'}:entry)})}><option value="fixed">Fixed</option><option value="assignable">Assignable</option></select></label>
              <button className="button danger" type="button" onClick={()=>patch({internalLinks:base.internalLinks?.filter((_,j)=>j!==index)})}>Remove assignment</button>
            </div>)}
            <button className="button secondary" type="button" disabled={sockets.length<2} onClick={()=>patch({internalLinks:[...(base.internalLinks??[]),{fromKey:'',toKey:'',kind:'fixed'}]})}>Add internal assignment</button>
          </details>
        </div>
        <NodePreview profile={draft}/>
      </div>
      {error&&<div className="form-error" role="alert">{error}</div>}
      {deleting&&<div className="impact-warnings"><p>Delete this unused local profile?</p><div className="row"><button className="button secondary" type="button" onClick={()=>setDeleting(false)}>Keep profile</button><button className="button danger" type="button" onClick={async()=>{setBusy(true);try{await remove?.();}catch(reason){report(reason);}finally{setBusy(false);}}}>Confirm delete</button></div></div>}
      <footer className="modal-actions">
        <button className="button secondary" type="button" onClick={close}>Cancel</button>
        {remove&&<button className="button danger" type="button" disabled={inUse||busy} title={inUse?'Profile is used in a project':undefined} onClick={()=>setDeleting(true)}>Delete unused profile</button>}
        <button className="button secondary" type="button" disabled={busy} onClick={()=>{try {downloadEquipment(editing?initial!:draft);} catch(reason) {report(reason);}}}>Export profile</button>
        <button className="button secondary" type="submit" value="save" disabled={busy}>Save to My Equipment</button>
        <button className="button primary" type="submit" value="place" disabled={busy}>Save and place</button>
      </footer>
    </form>
  </Modal>;
}
