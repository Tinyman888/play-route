import { signals, videoFormats, type OpticalInterface, type Port, type VideoFormat } from './model';

export const copperSdi = ['sdisd','sdihd','sdi3g','sdi6g','sdi12g'] as const;
export const opticalSdi = ['opticalSd','opticalHd','optical3g','optical6g','optical12g'] as const;
export const formats3g = videoFormats.filter(format=>!format.startsWith('2160'));
export const formats12g = [...videoFormats];

export const isVideoFormat = (value:unknown):value is VideoFormat => videoFormats.some(format=>format===value);
export const isCopperSdi = (signal:string) => copperSdi.some(rate=>rate===signal)||signal==='sdi3ga';
export const isOpticalSdi = (signal:string) => opticalSdi.some(rate=>rate===signal);
export const isVideoPort = (port:Port) => port.capabilities.some(signal=>signal==='hdmi'||isCopperSdi(signal)||isOpticalSdi(signal));
export const opticalRate = (copper:string) => opticalSdi[copper==='sdi3ga'?2:copperSdi.findIndex(rate=>rate===copper)];

function formatRate(format:VideoFormat) {
  if(format.startsWith('2160'))return Number(format.slice(5))>30?4:3;
  if(format.startsWith('1080p')&&Number(format.slice(5))>30)return 2;
  if(format.startsWith('480')||format.startsWith('576'))return 0;
  return 1;
}
export function signalCarries(signal:string, format:VideoFormat) {
  if(signal==='hdmi')return true;
  const rate=formatRate(format);
  return signal===copperSdi[rate]||signal===opticalSdi[rate]||rate===2&&signal==='sdi3ga';
}
export function portAcceptsFormat(port:Pick<Port,'capabilities'|'videoFormats'>,format:VideoFormat){
  return (!port.videoFormats||port.videoFormats.includes(format))&&port.capabilities.some(signal=>signalCarries(signal,format));
}
export function opticalMismatch(source:Port,target:Port) {
  if(!source.optical&&!target.optical&&!source.capabilities.some(isOpticalSdi)&&!target.capabilities.some(isOpticalSdi))return;
  const a=source.optical,b=target.optical;
  if(!a||!b)return 'Both ports need verified optical modules for this link.';
  if(a.protocol!==b.protocol)return 'Optical SDI and optical Ethernet use different protocols.';
  if(a.connector!==b.connector)return 'The verified optical connectors differ.';
  if(a.fiber!==b.fiber||a.topology!==b.topology)return 'The fiber types or strand configurations differ.';
  if(a.wavelength&&b.wavelength&&a.wavelength!==b.wavelength)return 'The optical wavelengths differ.';
  if(a.pair!==b.pair)return 'The manufacturer pairing has not been verified for these modules.';
}
export function validatePlannedLength(length:number|undefined,source?:OpticalInterface,target?:OpticalInterface) {
  if(length===undefined)return;
  if(!source||!target||!Number.isFinite(length)||length<=0||length>1_000_000)throw new Error('Enter a positive optical cable length in metres.');
  const limit=Math.min(source.maxMeters??Infinity,target.maxMeters??Infinity);
  if(length>limit)throw new Error('The planned cable exceeds the documented limit of '+limit.toLocaleString('en-US')+' m.');
}
export const isFiberMedium = (signal:string) => signals[signal]?.medium==='Optical fiber';
