import { embedderId } from './broadcast-equipment';
import type { Device, Port } from './model';
import { isCopperSdi, opticalRate, signalCarries } from './signal-format';

export type Processing =
  | { kind:'pass-through'|'distribution'|'conversion'|'optical-transmit'|'optical-receive' }
  | { kind:'embedding'; contribution:'audio'; mode:'analog'|'aes3'; inputChannels:number[]; requiresVideo:true }
  | { kind:'embedding'|'conversion'; contribution:'video';
      selection:{group:string; priority:'primary'|'backup'} };
export type ProcessingPath = { from:Port; to:Port; processing:Processing };
export type ProcessingIssue = 'configuration-unknown'|'video-feed-missing'|'incompatible-processing';

const conditionalProfiles = new Set(['av-sc2030','av-sc2031','av-sc2020-12g','sd2080']);

export function deviceProcessing(device:Device, ports:Map<string,Port>) {
  const profile = device.hardware?.kind === 'manufacturer' ? device.hardware.profile : undefined;
  const paths:ProcessingPath[] = [];
  const unknown = new Set<Port>();
  const add = (fromKey:string,toKey:string,processing:Processing) => {
    const from=ports.get(fromKey),to=ports.get(toKey);
    if (from && to && from.role !== 'output' && to.role !== 'input') paths.push({from,to,processing});
  };
  if (!profile) return {paths,unknown};

  const redundantVideo = (kind:'embedding'|'conversion',output:string,backup:string) => {
    for (const [key,priority] of [['sdi-in','primary'],[backup,'backup']] as const)
      add(key,output,{kind,contribution:'video',selection:{group:profile.id,priority}});
  };
  if (profile.id === embedderId) {
    redundantVideo('embedding','sdi-out','sdi-alt');
    const mode=profile.variant === 'Balanced Analog' ? 'analog' : profile.variant === 'AES/EBU Digital' ? 'aes3' : undefined;
    for (let jack=1; jack<=4; jack++) {
      const key='audio-in-'+jack, port=ports.get(key);
      if (mode && port?.capabilities.includes(mode))
        add(key,'sdi-out',{kind:'embedding',contribution:'audio',mode,inputChannels:mode==='analog' ? [jack] : [jack*2-1,jack*2],requiresVideo:true});
      else if (port) unknown.add(port);
    }
    const output=ports.get('sdi-out');
    if (output && unknown.size) unknown.add(output);
    return {paths,unknown};
  }
  if (profile.id === 'av-sc1120') {
    redundantVideo('conversion','hdmi-out','alt-sdi');
    const output=ports.get('hdmi-out');
    if (output) unknown.add(output); // Actual scaling and audio settings are not stored.
  }

  const links=(profile.internalLinks ?? []).filter(link=>link.kind==='fixed');
  const fanOut=new Map<string,number>();
  for (const {fromKey} of links) fanOut.set(fromKey,(fanOut.get(fromKey) ?? 0)+1);
  for (const {fromKey,toKey} of links) {
    const from=ports.get(fromKey),to=ports.get(toKey);
    if (!from || !to) continue;
    // Existing planner links can describe a recommendation that requires device-side setup.
    if ((conditionalProfiles.has(profile.id) && !toKey.endsWith('-loop')) ||
        (profile.id === 'av-sc1120' && toKey === 'sdi-loop')) {
      unknown.add(from);unknown.add(to);continue;
    }
    if (profile.id === 'av-sc1120' && toKey === 'hdmi-out') continue;
    const kind = to.optical ? 'optical-transmit' : from.optical ? 'optical-receive' :
      from.connector !== to.connector ? 'conversion' :
      toKey.endsWith('-loop') ? 'pass-through' : (fanOut.get(fromKey) ?? 0)>1 ? 'distribution' : 'pass-through';
    add(fromKey,toKey,{kind});
  }
  if (profile.id === 'sd2080') {
    for (const [key,port] of ports) {
      if (key.startsWith('sdi-') || key.startsWith('hdmi-')) unknown.add(port);
    }
  }
  return {paths,unknown};
}

export function processingSignals(path:ProcessingPath, incoming?:string[], outgoing?:string[]) {
  const {from,to,processing}=path;
  const scaler=processing.kind==='conversion' && 'selection' in processing;
  const context=(port:Port, signals?:string[])=>port.capabilities.filter(signal=>
    signal!=='unknown' && (!signals || signals.includes(signal)) &&
    (!port.format || (signalCarries(signal,port.format) &&
      (!port.videoFormats || port.videoFormats.includes(port.format)))));
  const inputs=context(from,incoming), outputs=context(to,outgoing);
  if (from.format && to.format && from.format!==to.format && !scaler &&
      !(processing.kind==='embedding' && processing.contribution==='audio')) return [];
  return inputs.flatMap(inputSignal=>outputs.flatMap(outputSignal=>{
    let compatible:boolean;
    switch (processing.kind) {
      case 'embedding':
        compatible=processing.contribution==='audio' ? inputSignal===processing.mode && isCopperSdi(outputSignal) : inputSignal===outputSignal;
        break;
      case 'conversion':
        compatible=inputSignal==='hdmi' && isCopperSdi(outputSignal) || isCopperSdi(inputSignal) && outputSignal==='hdmi';
        if (compatible && !scaler) {
          const timing=from.format ?? to.format;
          if (timing) compatible=signalCarries(inputSignal,timing) && signalCarries(outputSignal,timing);
        }
        break;
      case 'optical-transmit': compatible=opticalRate(inputSignal)===outputSignal;break;
      case 'optical-receive': compatible=opticalRate(outputSignal)===inputSignal;break;
      default: compatible=inputSignal===outputSignal;
    }
    return compatible ? [{inputSignal,outputSignal}] : [];
  }));
}
