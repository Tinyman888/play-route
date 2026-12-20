import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Check, ChevronRight, Plus, Search, Star, X } from 'lucide-react';
import { catalog, type Template } from '../domain/catalog';
import { type Device } from '../domain/model';
import { EquipmentIcon } from './primitives';
import { equipmentProfiles } from '../domain/manufacturers';
import type { HardwareProfile } from '../domain/hardware';
import { breakoutAssemblies, passiveAdapters } from '../domain/passive-adapters';
import { equipmentMatches, equipmentPresentation, searchWords } from '../domain/equipment-presentation';

export const templateDrag = 'application/x-play-route-template';
export const workstationDrag = 'special:workstation';
function libraryPreview(event:React.DragEvent,title:string,subtitle:string){
  const source=event.currentTarget;
  const layer=document.createElement('div'), card=document.createElement('div');
  layer.className='library-drag-layer';
  layer.setAttribute('aria-hidden','true');
  card.className='library-drag-ghost';
  const icon=source.querySelector('.tile-icon');
  if(icon)card.append(icon.cloneNode(true));
  const copy=document.createElement('span');
  const name=document.createElement('strong'), metadata=document.createElement('small');
  name.textContent=title;metadata.textContent=subtitle;
  copy.append(name,metadata);card.append(copy);layer.append(card);
  const blank=document.createElement('canvas');
  blank.width=blank.height=1;
  blank.className='library-drag-image';
  const app=source.closest('.app')??document.body;
  app.append(layer,blank);
  event.dataTransfer.setDragImage(blank,0,0);
  source.classList.add('library-item-lifted');
  let frame=0, x=event.clientX, y=event.clientY;
  function paint(){frame=0;layer.style.transform='translate3d('+Math.min(x+14,window.innerWidth-230)+'px,'+Math.min(y+12,window.innerHeight-70)+'px,0)';}
  function update(move:DragEvent){
    x=move.clientX;y=move.clientY;
    layer.dataset.overCanvas=String(move.target instanceof Element&&!!move.target.closest('.canvas-stage'));
    if(!frame)frame=requestAnimationFrame(paint);
  }
  const escape=(key:KeyboardEvent)=>{if(key.key==='Escape')cleanup();};
  function cleanup(){
    cancelAnimationFrame(frame);layer.remove();blank.remove();source.classList.remove('library-item-lifted');
    window.removeEventListener('dragover',update,true);window.removeEventListener('dragend',cleanup,true);
    window.removeEventListener('drop',cleanup,true);window.removeEventListener('keydown',escape,true);window.removeEventListener('blur',cleanup);
  }
  window.addEventListener('dragover',update,true);window.addEventListener('dragend',cleanup,true);
  window.addEventListener('drop',cleanup,true);window.addEventListener('keydown',escape,true);window.addEventListener('blur',cleanup);
  paint();
  return cleanup;
}

export function Equipment({ devices, placing, pick, center, reveal, close, inspectProfile, workstation, personal = [], newCustom, manageCustom, importCustom }: {
  devices: Device[]; placing: string | null; pick: (template: Template) => void;
  center: (template: Template) => void; reveal: (device: Device) => void; close: () => void;
  inspectProfile:(profile:HardwareProfile)=>void; workstation:()=>void; personal?:HardwareProfile[];
  newCustom?:()=>void; manageCustom?:(profile:HardwareProfile)=>void; importCustom?:()=>void;
}) {
  const dragCleanup=useRef<()=>void>(undefined);
  useEffect(()=>()=>dragCleanup.current?.(),[]);
  function dragEquipment(event:React.DragEvent,key:string,title:string,subtitle:string){
    dragCleanup.current?.();
    event.dataTransfer.setData(templateDrag,key);
    event.dataTransfer.effectAllowed='copy';
    dragCleanup.current=libraryPreview(event,title,subtitle);
  }
  const [tab, setTab] = useState<'library' | 'placed'>('library');
  const [query, setQuery] = useState('');
  const [shelf,setShelf]=useState<'hardware'|'workstations'|'personal'|'media'>('hardware');
  const [maker,setMaker]=useState('');
  const [category,setCategory]=useState('');
  const [catalogView,setCatalogView]=useState<'all'|'favorites'|'recent'>('all');
  const [favorites,setFavorites]=useState<string[]>(()=>readKeys('play-route.favorites'));
  const [recent,setRecent]=useState<string[]>(()=>readKeys('play-route.hardware-recent'));
  function record(key:string,values:string[]) { try { localStorage.setItem(key,JSON.stringify(values)); } catch {} }
  function readKeys(key:string) { try { const items=JSON.parse(localStorage.getItem(key)??'[]'); return Array.isArray(items)?items.filter(value=>typeof value==='string'):[]; } catch {return [];} }
  const q=useMemo(()=>searchWords(query),[query]);
  const matchesName=(value:string)=>q.every(word=>searchWords(value).some(term=>term.includes(word)));
  const templates = catalog.filter(template =>matchesName(template.name+' '+template.category+' '+template.ports.map(port=>port.label).join(' ')));
  const placed = devices.filter(device => matchesName(device.name+' '+device.code));
  const pool=useMemo(()=>shelf==='hardware'?equipmentProfiles:personal.filter(profile=>
    shelf==='personal'?profile.kind!=='workstation':profile.kind==='workstation'),[shelf,personal]);
  const profiles=useMemo(()=>shelf==='media'?[]:pool.filter(profile=>
    (!maker||profile.manufacturer===maker)&&(!category||profile.category===category)&&equipmentMatches(profile,q)&&
    (catalogView==='all'||(catalogView==='favorites'?favorites:recent).includes(profile.id))),[shelf,pool,maker,category,q,catalogView,favorites,recent]);
  return <div className="equipment-panel" data-searching={!!query}>
    <header className="panel-heading equipment-heading"><h2><Box size={17}/> Equipment Library</h2><button onClick={close} className="icon-button drawer-close" aria-label="Close equipment"><X size={18}/></button></header>
    <div className="panel-tabs" aria-label="Equipment sections">
      <button aria-pressed={tab === 'library'} onClick={() => setTab('library')}>Library</button>
      <button aria-pressed={tab === 'placed'} onClick={() => setTab('placed')}>On canvas <span>{devices.length}</span></button>
    </div>
    <div className="library-controls">
      <label className="search"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find equipment…" aria-label="Find equipment"/>
        {query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><X size={14}/></button>}
      </label>
      {tab==='library'&&<div className="library-shelves">{([['hardware','Hardware Devices'],['workstations','Workstations'],['personal','My Equipment'],['media','Cable & Media']] as const).map(([key,title])=>
        <button key={key} aria-pressed={shelf===key} onClick={()=>{setShelf(key);setMaker('');setCategory('');setQuery('');setCatalogView('all');}}>{title}</button>)}</div>}
      {tab==='library'&&(shelf==='hardware'||shelf==='personal')&&<div className="library-selects"><select aria-label="Manufacturer" value={maker} onChange={e=>setMaker(e.target.value)}><option value="">All manufacturers</option>{[...new Set(pool.map(profile=>profile.manufacturer).filter(Boolean))].map(name=><option key={name}>{name}</option>)}</select>
        <select aria-label="Hardware category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set(pool.map(profile=>profile.category))].map(name=><option key={name}>{name}</option>)}</select></div>}
      {tab==='library'&&(shelf==='hardware'||shelf==='personal')&&<div className="library-filters" aria-label="Catalog view">
        {([['all','All'],['favorites','Favorites'],['recent','Recently Used']] as const).map(([key,title])=><button key={key} aria-pressed={catalogView===key} onClick={()=>setCatalogView(key)}>{title}</button>)}</div>}
    </div>
    <div className="library-scroll" key={shelf + tab + catalogView + category + maker}>
      {tab==='library'&&shelf==='hardware'&&catalogView==='all'&&!maker&&!category&&<details className="legacy-equipment"><summary>Configurable & legacy <span>{templates.length}</span></summary>
      {templates.map(template => {
        const active = placing === template.id;
        return <div key={template.id} className={'library-item ' + (active ? 'placing' : '')} draggable
          onDragStart={event=>dragEquipment(event,template.id,template.name,template.category)}>
          <button className="library-item-main" aria-label={'Place ' + template.name} aria-pressed={active} onClick={() => pick(template)}>
            <span className={'tile-icon domain-' + template.domain}><EquipmentIcon category={template.category}/></span>
            <span className="library-item-copy"><strong>{template.name}</strong><small>{template.category} · {template.ports.length} {template.ports.length === 1 ? 'port' : 'ports'}</small></span>
          </button>
          <button className="library-add icon-button" aria-label={'Add ' + template.name + ' at center'} title="Add at canvas center" onClick={() => center(template)}>{active ? <Check size={15}/> : <Plus size={15}/>}</button>
        </div>;
      })}</details>}
      {!(tab==='library'&&shelf==='media')&&<div className="list-caption">{tab === 'library' ? shelf==='hardware'?'MANUFACTURER PROFILES':shelf==='personal'?'LOCAL PROFILES':'WORKSTATION PRESETS' : 'DEVICES ON THIS PAGE'} <span>{tab === 'library' ? profiles.length : placed.length}</span></div>}
      {tab==='library'&&shelf==='media'&&([
        ['Coaxial SDI','BNC · SD, HD, 3G, 6G or 12G as supported by the endpoints'],
        ['Optical SDI','LC · single-mode · simplex. The connected modules determine the optical standard. A planned length can be recorded.'],
        ['Duplex fiber','Two simplex paths can represent transmit and receive on a documented dual LC module.'],
        ['Additional media','SC, optical Ethernet and multimode combinations need verified endpoint profiles.'],
      ] as const).filter(item=>matchesName(item.join(' '))).map(([name,detail])=><div className="library-empty-card" key={name}><strong>{name}</strong><p>{detail}</p></div>)}
      {tab==='library'&&shelf==='media'&&<section className="media-accessories" aria-label="Adapters & Breakout Cables"><h3>Adapters &amp; Breakout Cables</h3>
        {[...passiveAdapters,...breakoutAssemblies].filter(item=>matchesName([item.name,item.connectorA,item.connectorB,item.protocol,item.medium,'passive adapter breakout','model'in item?item.model+' '+item.parent:''].join(' '))).map(item=><article className="library-empty-card" key={item.name}>
          <strong>{item.name}</strong>
          {'model'in item&&<p>Blackmagic Design · {item.model} · {item.parent}</p>}
          <p>{item.connectorA} ↔ {item.connectorB} · {item.medium} · {item.protocol} · Passive</p>
          <p>{item.limits}</p><a href={item.source} target="_blank" rel="noreferrer">Technical source</a>
        </article>)}
      </section>}
      {tab==='library'&&shelf==='workstations'&&<div className="library-empty-card" draggable onDragStart={event=>dragEquipment(event,workstationDrag,'Workstation Builder','Configure the actual PC')}><strong>Configure the actual PC</strong><p>Choose GPU outputs, individual DeckLink sockets, USB and audio interfaces.</p><button className="button primary" onClick={workstation}><Plus size={15}/> Workstation Builder</button>{importCustom&&<button className="button secondary" onClick={importCustom}>Import preset</button>}</div>}
      {tab==='library'&&shelf==='personal'&&newCustom&&<div className="builder-entry row"><button className="button primary" onClick={newCustom}><Plus size={15}/> Device Builder</button>
        {importCustom&&<button className="button secondary" onClick={importCustom}>Import profile</button>}</div>}
      {tab==='library'&&profiles.map(profile=>{
        const identity=equipmentPresentation(profile);
        return <div className="library-item hardware-item" data-profile-id={profile.id} key={profile.id} draggable onDragStart={event=>dragEquipment(event,profile.id,identity.title,identity.subtitle)}>
        <button className="library-item-main" aria-label={'Inspect profile '+profile.name} title={identity.subtitle} onClick={()=>{
          const next=[profile.id,...recent.filter(key=>key!==profile.id)].slice(0,24);setRecent(next);record('play-route.hardware-recent',next);inspectProfile(profile);
        }}><span className={'tile-icon domain-'+profile.domain}><EquipmentIcon category={identity.categoryIcon}/></span>
          <span className="library-item-copy"><strong>{identity.title}</strong><small>{identity.subtitle}</small><small className="library-profile-detail">{identity.detail}</small></span></button>
        {(profile.kind==='custom'||profile.kind==='workstation')&&manageCustom&&<button className="icon-button library-add" aria-label={'Manage '+profile.name} title="Manage profile" onClick={()=>manageCustom(profile)}>⋯</button>}
        <button className="icon-button library-add" aria-label={'Favorite '+profile.name} aria-pressed={favorites.includes(profile.id)} onClick={()=>{
          const next=favorites.includes(profile.id)?favorites.filter(key=>key!==profile.id):[...favorites,profile.id];setFavorites(next);record('play-route.favorites',next);
        }}><Star size={14} fill={favorites.includes(profile.id)?'currentColor':'none'}/></button>
      </div>;})}
      {tab==='placed'&&placed.map(device => <button className="placed-item" key={device.id} onClick={() => reveal(device)}>
        <span className="tile-icon"><EquipmentIcon category={device.category}/></span>
        <span className="library-item-copy"><strong>{device.name}</strong><small>{device.code} · {device.ports.length} ports</small></span><ChevronRight size={15}/>
      </button>)}
      {((tab === 'library' && shelf!=='workstations' && shelf!=='media' && !profiles.length) || (tab === 'placed' && !placed.length)) && <p className="side-empty">{q.length ? 'No matching equipment.' : tab === 'library' ? 'No matching profiles.' : 'No devices on this page yet.'}</p>}
    </div>
    <div className="panel-foot">Local catalog · reviewed sources</div>
  </div>;
}
