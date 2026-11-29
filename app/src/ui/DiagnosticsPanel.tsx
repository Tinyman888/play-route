import { useMemo, useState } from 'react';
import { severities, type Diagnostic, type DiagnosticTarget, type Severity } from '../domain/signal-diagnostics';
import { portText } from '../domain/hardware';
import type { Page } from '../domain/model';

const labels:Record<Severity,string>={error:'Error',warning:'Warning',information:'Information'};
const pageSize=24;
const count=(total:number,singular:string)=>total+' '+singular+(total===1?'':'s');

export function DiagnosticsPanel({page,findings,locate,trace}:{
  page:Page; findings:Diagnostic[]; locate:(target:DiagnosticTarget)=>void; trace:(target:Diagnostic['trace'])=>void;
}) {
  const [filter,setFilter]=useState<Severity|'all'>('all');
  const [limit,setLimit]=useState(pageSize);
  const [selected,setSelected]=useState<string>();
  const byDevice=useMemo(()=>new Map(page.devices.map(device=>[device.id,device])),[page.devices]);
  const byCable=useMemo(()=>new Map(page.cables.map(cable=>[cable.id,cable])),[page.cables]);
  function label(target:DiagnosticTarget):string {
    if(target.kind==='device') return byDevice.get(target.id)?.name ?? 'Device';
    if(target.kind==='port') {
      const device=byDevice.get(target.endpoint.deviceId);
      const port=device?.ports.find(port=>port.id===target.endpoint.portId);
      return (device?.name ?? 'Device')+' / '+(port?portText(port):'Port');
    }
    const cable=byCable.get(target.id);
    if(!cable) return 'Cable';
    return cable.label || cable.name || label({kind:'port',endpoint:cable.from})+' → '+label({kind:'port',endpoint:cable.to});
  }
  const groups=useMemo(()=>{
    const result:Record<Severity,Diagnostic[]>={error:[],warning:[],information:[]};
    for(const finding of findings) result[finding.severity].push(finding);
    return result;
  },[findings]);
  const filtered=filter==='all'?severities.flatMap(level=>groups[level]):groups[filter];
  return <section className="inspect-section diagnostics-panel" aria-label="Signal diagnostics">
    <h4>Signal diagnostics</h4>
    <p className="inspect-annotation">Current page · Planned topology only</p>
    <p role="status" className="diagnostic-counts">{count(groups.error.length,'error')} · {count(groups.warning.length,'warning')} · {groups.information.length} info</p>
    <label className="field">Severity<select value={filter} onChange={event=>{
      setFilter(event.target.value as Severity|'all');setLimit(pageSize);setSelected(undefined);
    }}>
      <option value="all">All ({findings.length})</option>
      {severities.map(level=><option key={level} value={level}>{labels[level]} ({groups[level].length})</option>)}
    </select></label>
    {filtered.length===0 ? <p>No findings for this view.</p> : <ul className="diagnostic-list">
      {filtered.slice(0,limit).map(finding=><li key={finding.id} data-severity={finding.severity}>
        <small className="diagnostic-severity">{labels[finding.severity]}</small>
        <button type="button" className="diagnostic-locate" aria-expanded={selected===finding.id}
          onClick={()=>{setSelected(finding.id);locate(finding.target);}}>
          <strong>{finding.title}</strong><span>{label(finding.target)}</span>
        </button>
        {selected===finding.id&&<div className="diagnostic-detail">
          <p>{finding.detail}</p><p>{finding.action}</p>
          <button type="button" className="button secondary" onClick={()=>trace(finding.trace)}>Trace finding</button>
        </div>}
      </li>)}
    </ul>}
    {filtered.length>limit&&<button type="button" className="button secondary" onClick={()=>setLimit(limit+pageSize)}>
      Show more ({filtered.length-limit})
    </button>}
  </section>;
}
