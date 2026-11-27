import { create } from 'zustand';
import { laneSpacings, type LaneSpacing } from './domain/lane-routing';

export const fonts = ['Plus Jakarta Sans','Inter','Manrope'] as const;
export const fontSizes = ['Small','Default','Large'] as const;
export const densities = ['Compact','Default','Comfortable'] as const;
export const placementModes = ['full','connected','compact'] as const;
export const fontScale = { Small:.9, Default:1, Large:1.16 } as const;
export type Preferences = {
  font:typeof fonts[number]; fontSize:typeof fontSizes[number]; density:typeof densities[number];
  placement:typeof placementModes[number]; autoSelect:boolean; showAdapters:boolean; laneSpacing:LaneSpacing;
};
export const defaultAppearance = {font:fonts[0],fontSize:fontSizes[1],density:densities[1]};
export const defaultPreferences:Preferences = {...defaultAppearance,placement:'full',autoSelect:true,showAdapters:true,laneSpacing:'Balanced'};
const key='play-route.preferences';
function restore():Preferences {
  const values={...defaultPreferences};
  try{
    const saved=JSON.parse(localStorage.getItem(key)??'{}');
    if(fonts.includes(saved.font))values.font=saved.font;
    if(fontSizes.includes(saved.fontSize))values.fontSize=saved.fontSize;
    if(densities.includes(saved.density))values.density=saved.density;
    if(placementModes.includes(saved.placement))values.placement=saved.placement;
    if(typeof saved.laneSpacing==='string'&&Object.hasOwn(laneSpacings,saved.laneSpacing))values.laneSpacing=saved.laneSpacing;
    if(typeof saved.showAdapters==='boolean')values.showAdapters=saved.showAdapters;
    if(typeof saved.autoSelect==='boolean')values.autoSelect=saved.autoSelect;
  }catch{}
  return values;
}
export const usePreferences=create<{values:Preferences; update:(patch:Partial<Preferences>)=>void}>(set=>({
  values:restore(),
  update:patch=>set(state=>{
    const values={...state.values,...patch};
    try{localStorage.setItem(key,JSON.stringify(values));}catch{}
    return {values};
  }),
}));
