import type { Page, Port, VideoFormat } from './model';
import { isCopperSdi } from './signal-format';

const amphenol='https://www.amphenolrf.com/en-us/assets/file/4065861615/';
const hdmi='https://www.hdmi.org/spec/passive';
type AdapterSpec={compact:string;name:string;connectorA:string;connectorB:string;protocol:'SDI'|'HDMI';medium:string;impedance?:number;source:string;limits:string};
export const passiveAdapters:readonly AdapterSpec[]=[
  {compact:'DIN',name:'75 Ω DIN to BNC SDI assembly',connectorA:'DIN 1.0/2.3',connectorB:'BNC',protocol:'SDI',medium:'Coaxial',impedance:75,source:amphenol,
    limits:'Use a 75 Ω assembly rated for the selected SDI standard. Automatic planning covers SD, HD and 3G.'},
  {compact:'Mini BNC',name:'75 Ω Mini BNC to BNC SDI assembly',connectorA:'Mini BNC',connectorB:'BNC',protocol:'SDI',medium:'Coaxial',impedance:75,source:amphenol,
    limits:'Use 75 Ω Mini BNC hardware rated for SD, HD or 3G-SDI. Mini BNC is a separate connector family from DIN 1.0/2.3 and Micro BNC.'},
  {compact:'Mini HDMI',name:'HDMI to Mini HDMI assembly',connectorA:'Mini HDMI',connectorB:'HDMI',protocol:'HDMI',medium:'Copper',source:hdmi,
    limits:'Use a Type C to Type A HDMI assembly verified for the endpoints and timing. Automatic planning is limited to HD.'},
  {compact:'Micro HDMI',name:'HDMI to Micro HDMI assembly',connectorA:'Micro HDMI',connectorB:'HDMI',protocol:'HDMI',medium:'Copper',source:hdmi,
    limits:'Use a Type D to Type A HDMI assembly verified for the endpoints and timing. Automatic planning is limited to HD.'},
];
const aliases:Record<string,string>={'Mini-DIN SDI':'DIN 1.0/2.3','Mini DIN 1.0/2.3':'DIN 1.0/2.3','HDMI Type A':'HDMI','HDMI Type C':'Mini HDMI','HDMI Type D':'Micro HDMI'};
export function connectorName(name:string){return Object.hasOwn(aliases,name)?aliases[name]!:name;}
export const hdmiForm=(connector:string)=>['HDMI','Mini HDMI','Micro HDMI'].includes(connectorName(connector));
export const coaxSdiForm=(connector:string)=>['BNC','DIN 1.0/2.3','Mini BNC'].includes(connectorName(connector));
const adapterConnectors=new Set(passiveAdapters.map(adapter=>adapter.connectorA));
const mayNeedPassiveAdapter=(connector:string)=>adapterConnectors.has(connectorName(connector));

export const breakoutAssemblies=[
  {name:'DeckLink HDMI input breakout',model:'CABLE-BDLKMIR/HDMI',parent:'DeckLink Micro Recorder',connectorA:'Board HDMI header',connectorB:'HDMI input',medium:'Copper',protocol:'HDMI',source:'https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-29',limits:'One selected input up to 1080p30. Select the assembly in the hardware profile.'},
  {name:'DeckLink SDI breakout',model:'CABLE-BDLKMIR/SDI',parent:'DeckLink Micro Recorder · DeckLink SDI Micro',connectorA:'Board coax header',connectorB:'BNC',medium:'Coaxial',protocol:'SDI',source:'https://www.blackmagicdesign.com/products/decklink/techspecs/W-DLK-35',limits:'Direction follows the parent socket. SDI Micro uses separate pigtails for input and output.'},
] as const;

export type PassiveAdaptation={spec:AdapterSpec;from:string;to:string;label:string};
type PhysicalPort=Pick<Port,'connector'|'capabilities'|'informational'|'logical'|'optical'>;
export function passiveBetween(source:PhysicalPort,target:PhysicalPort):PassiveAdaptation|undefined{
  if(source.informational||target.informational||source.logical||target.logical||source.optical||target.optical)return;
  const from=connectorName(source.connector),to=connectorName(target.connector);
  if(from===to)return;
  const ports=[source,target];
  const spec=passiveAdapters.find(def=>
    (def.connectorA===from&&def.connectorB===to||def.connectorA===to&&def.connectorB===from)&&
    ports.every(port=>def.protocol==='SDI'?port.capabilities.some(isCopperSdi):port.capabilities.includes('hdmi')));
  if(!spec)return;
  const compact=(name:string)=>name===spec.connectorA?spec.compact:name;
  return {spec,from,to,label:compact(from)+' → '+compact(to)};
}
export function adapterSupports(adapter:PassiveAdaptation,signal:string,format?:VideoFormat){
  return adapter.spec.protocol==='SDI'?['sdisd','sdihd','sdi3g','sdi3ga'].includes(signal):
    signal==='hdmi'&&(!format||!format.startsWith('2160'));
}
export function plannedAdaptation(source:PhysicalPort|undefined,target:PhysicalPort|undefined,signal:string,format?:VideoFormat){
  if(!source||!target||source.connector===target.connector)return;
  const adapter=passiveBetween(source,target);
  return adapter&&adapterSupports(adapter,signal,format)?adapter:undefined;
}

export function connectionAdaptations(devices:Page['devices'],cables:Page['cables']){
  const result=new Map<string,string>();
  if(!cables.length||!devices.some(device=>device.ports.some(port=>mayNeedPassiveAdapter(port.connector))))return result;
  const byId=new Map(devices.map(device=>[device.id,device]));
  for(const {id,from,to,signal} of cables){
    const a=byId.get(from.deviceId)?.ports.find(port=>port.id===from.portId);
    const b=byId.get(to.deviceId)?.ports.find(port=>port.id===to.portId);
    const adapter=plannedAdaptation(a,b,signal,a?.format??b?.format);
    if(adapter)result.set(id,adapter.label);
  }
  return result;
}
