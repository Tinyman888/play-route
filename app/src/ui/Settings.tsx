import { useState } from 'react';
import { laneSpacings, type LaneSpacing } from '../domain/lane-routing';
import { motion } from 'motion/react';
import { MotionControls, standardMotion, useMotion, useMotionContext } from '../motion';
import { defaultAppearance, defaultPreferences, densities, fonts, fontSizes, placementModes, usePreferences, type Preferences } from '../preferences';
import { usePlayRoute } from '../store';
import type { Theme } from '../domain/model';

const sections=['Appearance','Motion & Visual Effects','Canvas & Interaction','Routing','Keyboard Shortcuts','Preferences'] as const;
const themes:Record<Theme,string>={dark:'Midnight Grid',light:'Slate Light',graphite:'Graphite Blue',olive:'Olive Tech',system:'System'};

export function Settings({cableLabels,setCableLabels}:{cableLabels?:boolean;setCableLabels?:(value:boolean)=>void}){
  const [section,setSection]=useState<typeof sections[number]>('Appearance');
  const preferences=usePreferences(state=>state.values), update=usePreferences(state=>state.update);
  const theme=usePlayRoute(state=>state.theme), setTheme=usePlayRoute(state=>state.setTheme);
  const settings=useMotion(state=>state.settings);
  const {reduced}=useMotionContext(settings.intensity,settings.preset);
  const resetAppearance=()=>{update(defaultAppearance);setTheme('dark');};
  return <div className="settings">
    <nav aria-label="Settings sections">{sections.map(value=><button type="button" key={value} aria-pressed={section===value} onClick={()=>setSection(value)}>{value}</button>)}</nav>
    <motion.section key={section} className="settings-content" aria-label={section} initial={reduced?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.22,ease:[.2,.7,.2,1]}}>
      {section==='Appearance'&&<>
        <div role="radiogroup" aria-label="Color theme" className="theme-previews">{(Object.entries(themes) as [Theme,string][]).map(([key,label])=>
          <button type="button" key={key} role="radio" aria-checked={theme===key} onClick={()=>setTheme(key)}><i aria-hidden data-swatch={key}/>{label}</button>)}</div>
        <label className="field">Font family<select value={preferences.font} onChange={event=>update({font:event.target.value as Preferences['font']})}>{fonts.map(font=><option key={font}>{font}</option>)}</select></label>
        <label className="field">Font size<select value={preferences.fontSize} onChange={event=>update({fontSize:event.target.value as Preferences['fontSize']})}>{fontSizes.map(size=><option key={size}>{size}</option>)}</select></label>
        <label className="field">UI density<select value={preferences.density} onChange={event=>update({density:event.target.value as Preferences['density']})}>{densities.map(value=><option key={value}>{value}</option>)}</select></label>
        <button className="button secondary" onClick={resetAppearance}>Reset Appearance</button>
      </>}
      {section==='Motion & Visual Effects'&&<MotionControls/>}
      {section==='Canvas & Interaction'&&<>
        {setCableLabels&& <label className="motion-toggle">Show cable labels<input type="checkbox" checked={cableLabels} onChange={event=>setCableLabels(event.target.checked)}/></label>}
        <label className="motion-toggle">Show Adapter Indicators<input type="checkbox" checked={preferences.showAdapters} onChange={event=>update({showAdapters:event.target.checked})}/></label>
        <label className="field">Default placement mode<select value={preferences.placement} onChange={event=>update({placement:event.target.value as Preferences['placement']})}>{placementModes.map(value=><option key={value} value={value}>{value[0]!.toUpperCase()+value.slice(1)}</option>)}</select></label>
        <label className="motion-toggle">Auto-select newly placed equipment<input type="checkbox" checked={preferences.autoSelect} onChange={event=>update({autoSelect:event.target.checked})}/></label>
      </>}
      {section==='Routing'&&<label className="field">Lane spacing<select value={preferences.laneSpacing}
        onChange={event=>update({laneSpacing:event.target.value as LaneSpacing})}>
        {Object.keys(laneSpacings).map(label=><option key={label}>{label}</option>)}
      </select></label>}
      {section==='Keyboard Shortcuts'&&<dl className="shortcut-list">
        {[
          ['Ctrl+C','Copy Node'],['Ctrl+V','Paste Node Only'],['Ctrl+Shift+V','Paste with Attributes'],
          ['Ctrl+D','Duplicate with Attributes'],['Alt+drag','Duplicate at the pointer'],['Delete','Confirm removal'],
          ['Ctrl+Z','Undo'],['Ctrl+Shift+Z','Redo'],['Escape','Cancel the active action or clear cable selection'],
          ['F2','Rename focused page tab or selected device'],['Shift+F10','Open context actions'],
          ['F','Fit Diagram'],['H / hold Space','Pan the canvas'],
        ].map(([key,label])=><div key={key}><dt><kbd>{key}</kbd></dt><dd>{label}</dd></div>)}
      </dl>}
      {section==='Preferences'&&<>
        <p>Restore appearance, motion and canvas defaults. Saved projects and reusable equipment stay available.</p>
        <button className="button secondary" onClick={()=>{update(defaultPreferences);setTheme('dark');useMotion.getState().update(standardMotion);}}>Reset All Preferences</button>
      </>}
    </motion.section>
  </div>;
}
