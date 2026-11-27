import { deckInfo } from './decklink-catalog';
import type { HardwareProfile, Socket } from './hardware';
import type { Device, Port, Role } from './model';

export type DeckMode='independent'|'paired';
export type DeckPort={port:Port;key:string;position:number;logical?:number};
export type DeckGroup={id:string;profileId:string;model:string;label:string;mode:DeckMode;ports:DeckPort[];ordered:boolean};
const pairMaps:Record<string,number[]> = {
  'decklink-duo-2':[1,3,2,4],
  'decklink-quad-2':[1,5,2,6,3,7,4,8],
  'decklink-8k-pro':[1,3,2,4],
};
const socketNumber=(key:string)=>Number(/^sdi-([1-9]\d*)$/.exec(key)?.[1]);
export const canPairDeck=(id:string)=>Object.hasOwn(pairMaps,id);
export function deckLogicalChannel(profileId:string,key:string,mode:DeckMode){
  const n=socketNumber(key),positions=pairMaps[profileId];
  if(!n||!positions?.[n-1])return;
  return mode==='paired'?Math.ceil(n/2):positions[n-1];
}
export const pairedRole=(key:string):'input'|'output'=>socketNumber(key)%2===1?'input':'output';

export function operatingDeckSockets(profile:HardwareProfile,mode:DeckMode,modes:Record<string,Role>,fallback:'input'|'original'='input'):Socket[]{
  if(mode==='paired'&&!canPairDeck(profile.id))throw new Error('This card has no verified paired profile.');
  const configurable=new Set(profile.sockets.filter(port=>port.modes?.length).map(port=>port.key));
  for(const [key,role] of Object.entries(modes)){
    const port=profile.sockets.find(port=>port.key===key);
    if(!configurable.has(key)||!port?.modes?.includes(role)||mode==='paired'&&role!==pairedRole(key)){
      throw new Error(profile.name+' does not support that connector direction in this profile.');
    }
  }
  return profile.sockets.map(port=>{
    if(!configurable.has(port.key))return port;
    const role=mode==='paired'?pairedRole(port.key):(modes[port.key]??(fallback==='input'?'input':port.role));
    return {...port,role,side:role==='output'?'right':'left'};
  });
}

const groupCache=new WeakMap<Device['ports'],DeckGroup[]>();
const noGroups:DeckGroup[]=[];

export function deckGroups(device:Device):DeckGroup[]{
  const profile=device.hardware?.profile;
  if(!profile?.workstation&&!(profile?.kind==='manufacturer'&&profile.id.startsWith('decklink-')))return noGroups;
  const cached=groupCache.get(device.ports);
  if(cached)return cached;
  const groups:DeckGroup[]=[];
  function add(id:string,profileId:string,label:string,mode:DeckMode){
    const meta=deckInfo(profileId);
    if(!meta)return;
    const prefix=id==='standalone'?'':id+':'+profileId+':';
    const physical=device.ports.flatMap(port=>{
      if(!port.key||!port.key.startsWith(prefix))return [];
      return [{port,key:port.key.slice(prefix.length)}];
    });
    const order=new Map(meta.layout?.map((key,index)=>[key,index]));
    physical.sort((a,b)=>(order.get(a.key)??1000+a.port.order)-(order.get(b.key)??1000+b.port.order));
    groups.push({id,profileId,model:device.hardware?.components?.find(item=>item.id===id)?.model??profile?.model??profileId,
      label,mode,ordered:!!meta.layout,ports:physical.map((entry,index)=>({...entry,position:index+1,logical:deckLogicalChannel(profileId,entry.key,mode)}))});
  }
  if(profile?.kind==='manufacturer')add('standalone',profile.id,profile.name,profile.deckMode??'independent');
  if(profile?.workstation)for(const card of profile.workstation.cards)add(card.id,card.profileId,card.label,card.deckMode??'independent');
  groupCache.set(device.ports,groups);
  return groups;
}
