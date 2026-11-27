import { socket, type HardwareProfile } from './hardware';
import { copperSdi, formats3g } from './signal-format';

export type DeckBreakout='hdmi'|'sdi';
export function deckBreakoutAllowed(profileId:string,value:unknown):value is DeckBreakout {
  return (profileId==='decklink-micro-recorder'&&(value==='hdmi'||value==='sdi'))||
    (profileId==='decklink-sdi-micro'&&value==='sdi');
}
export function deckBreakoutProfile(profile:HardwareProfile,breakout?:DeckBreakout):HardwareProfile{
  const group='External breakout';
  const main=profile.sockets.filter(port=>port.group!==group);
  if(!breakout)return profile.deckBreakout?{...profile,deckBreakout:undefined,sockets:main}:profile;
  if(!deckBreakoutAllowed(profile.id,breakout))throw new Error('This DeckLink card does not support the selected breakout assembly.');
  const recorder=profile.id==='decklink-micro-recorder';
  const videoFormats=recorder?formats3g.filter(format=>!/^1080p(50|59\.94|60)$/.test(format)):formats3g;
  const source=profile.provenance?.url;
  const connectors=breakout==='hdmi'?[socket('breakout-hdmi-in','HDMI IN','input','HDMI',['hdmi'],group,{videoFormats,source})]:
    [socket('breakout-sdi-in','SDI IN','input','BNC',copperSdi.slice(0,recorder?2:3),group,{videoFormats,source}),
      ...(!recorder?[socket('breakout-sdi-out','SDI OUT','output','BNC',copperSdi.slice(0,3),group,{videoFormats,source})]:[])];
  return {...profile,deckBreakout:breakout,sockets:[...main,...connectors.map((port,index)=>({...port,order:main.length+index}))]};
}
