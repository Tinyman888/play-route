import { socket, sockets, type HardwareProfile, type Socket } from './hardware';
import type { OpticalInterface, VideoFormat } from './model';
import { copperSdi, opticalSdi, formats3g, formats12g } from './signal-format';

const opticalHost='mini-converter-optical-fiber-12g';
const blackmagic='https://www.blackmagicdesign.com/products/miniconverters/techspecs';
const manuals='https://www.avmatrixusa.com/wp-content/uploads/2026/07/';

export const opticalModules = [
  {id:'bmd-smpte-3g',name:'Blackmagic 3G-SDI SFP Optical Module',rates:3},
  {id:'bmd-smpte-6g',name:'Blackmagic 6G-SDI SFP Optical Module',rates:4},
  {id:'bmd-smpte-12g',name:'Blackmagic 12G-SDI SFP Optical Module',rates:5},
] as const;

export const supportsOpticalModules=(profile:HardwareProfile|undefined)=>profile?.kind==='manufacturer'&&profile.id===opticalHost;

const sdi=(key:string,label:string,role:'input'|'output',rates:number)=>socket(key,label,role,'BNC',copperSdi.slice(0,rates),'SDI');
const hdmi=(key:string,label:string,role:'input'|'output')=>socket(key,label,role,'HDMI',['hdmi'],'HDMI');
const usb=(connector='USB-C',configuration=false)=>socket('usb',configuration?'USB / POWER / CONFIG':'USB POWER',configuration?'bidirectional':'input',connector,configuration?['usb']:[],configuration?'Power and configuration':'Power',{informational:!configuration,side:'bottom'});
const dc=(label:string)=>socket('dc',label,'input','Locking DC',[],'Power',{informational:true,side:'bottom'});
const slot=()=>socket('sfp','SFP MODULE SLOT','bidirectional','SFP',[],'Optical module',{informational:true,function:'Requires a supported Optical SDI module'});
function opticalSocket(role:'input'|'output',rates:number,info:OpticalInterface) {
  return socket(role==='input'?'fiber-in':'fiber-out',role==='input'?'OPTICAL IN':'OPTICAL OUT',role,info.connector,opticalSdi.slice(0,rates),'Optical SDI',{optical:info});
}
function profile(id:string,name:string,manufacturer:string,source:string,sockets:Socket[],paths:[string,string][],notes:string):HardwareProfile {
  return {
    id,version:1,name,manufacturer,model:name,category:'Video Converters',domain:'video',code:manufacturer==='AVMATRIX'?'AVM':'MC',kind:'manufacturer',
    provenance:{url:source,publisher:manufacturer,reviewed:'2026-11-27',section:'Official connectors, formats and operating modes',scope:'reviewed-ports'},
    designNotes:notes,sockets:sockets.map((port,order)=>({...port,order,source})),
    internalLinks:paths.map(([fromKey,toKey])=>({fromKey,toKey,kind:'fixed'})),
  };
}
function fiberInfo(pair:string,maxMeters?:number):OpticalInterface{
  return {protocol:'SDI',fiber:'Single-mode',connector:'Fiber LC',topology:'Simplex',wavelength:1310,pair,maxMeters};
}

export function configureOptical(profile:HardwareProfile,moduleId?:string):HardwareProfile{
  if(!supportsOpticalModules(profile))throw new Error('This equipment has no supported optical module options.');
  const baseSockets=profile.sockets.filter(port=>!port.optical);
  if(!moduleId)return {...profile,opticalModule:undefined,sockets:baseSockets,internalLinks:[]};
  const module=opticalModules.find(module=>module.id===moduleId);
  if(!module)throw new Error('This optical module is unsupported by the host.');
  const info=fiberInfo(module.id,module.rates===5?6000:undefined);
  return {...profile,opticalModule:module.id,sockets:[...baseSockets,...(['input','output'] as const).map((role,index)=>({
    ...opticalSocket(role,module.rates,info),order:baseSockets.length+index,source:profile.provenance?.url,
  }))],internalLinks:[{fromKey:'sdi-in',toKey:'fiber-out',kind:'fixed'},{fromKey:'fiber-in',toKey:'sdi-out',kind:'fixed'}]};
}

const blackmagicFiber=profile(opticalHost,'Mini Converter Optical Fiber 12G','Blackmagic Design',blackmagic,[
  sdi('sdi-in','SDI IN','input',5),sdi('sdi-out','SDI OUT','output',5),slot(),dc('DC IN · 6–36 V'),
],[],'Requires an optional Optical SDI SFP. Transmit and receive independently. LC TX and RX are separate simplex legs of the installed module.');

const fiberExtenders=[false,true].flatMap(higher=>{
  const id=higher?'fe1121-12g':'fe1121';
  const name=higher?'FE1121-12G':'FE1121';
  const rates=higher?5:3;
  const info=fiberInfo(id,higher?10000:20000);
  const source=higher?manuals+'FE1121-12G-1310nm-User-Manual-250523.pdf':manuals+'FE1121-3G-1310nm-User-Manual-250523.pdf';
  const outputs=sockets(2,'sdi-out','SDI OUT','output','BNC',copperSdi.slice(0,rates),'SDI');
  const note='Supplied 1310 nm detachable directional module. The verified design uses LC single-mode simplex fiber. Published distance is a planning limit.';
  return [
    profile(id+'-tx',name+' TX','AVMATRIX',source,[
      sdi('sdi-in','SDI IN','input',rates),sdi('sdi-loop','SDI LOOP OUT','output',rates),opticalSocket('output',rates,info),usb('USB-C',true),
    ],[['sdi-in','sdi-loop'],['sdi-in','fiber-out']],note),
    profile(id+'-rx',name+' RX','AVMATRIX',source,[opticalSocket('input',rates,info),...outputs,usb('USB-C',true)],[
      ...outputs.map((out):[string,string]=>['fiber-in',out.key]),
    ],note),
  ];
});

const avFixed=(name:string,kind:'hdmi-sdi'|'sdi-hdmi',rates:number,source:string,usbConnector='USB-C')=>{
  const intoSdi=kind==='hdmi-sdi';
  const outputs=sockets(2,'sdi-out','SDI OUT','output','BNC',copperSdi.slice(rates===5?1:0,rates),'SDI');
  const hdmiLoop=intoSdi&&rates===5;
  const ports=intoSdi?[hdmi('hdmi-in','HDMI IN','input'),...outputs,...(hdmiLoop?[hdmi('hdmi-loop','HDMI LOOP OUT','output')]:[])]:
    [sdi('sdi-in','SDI IN','input',rates),sdi('sdi-loop','SDI LOOP OUT','output',rates),hdmi('hdmi-out','HDMI OUT','output')];
  if(rates===5&&!intoSdi)ports.filter(p=>p.connector==='BNC').forEach(p=>{p.capabilities=p.capabilities.filter(rate=>rate!=='sdisd');});
  const from=intoSdi?'hdmi-in':'sdi-in';
  return profile('av-'+name.toLowerCase().replaceAll(' ','-'),name,'AVMATRIX',source,[...ports,usb(usbConnector,rates===5)],
    ports.filter(port=>port.role==='output').map(port=>[from,port.key]),
    rates===5?'Verified UHD timings use the documented input/output timing tables.':
      'USB power connector refers to the manufacturer revision shown in the linked documentation.');
};

const audio=(kind:'aes3'|'analog',role:'input'|'output')=>socket(
  kind+'-'+role,(kind==='aes3'?'AES/EBU':'ANALOG AUDIO')+' '+(role==='input'?'IN':'OUT'),role,
  kind==='aes3'?'TRS 6.35mm':'TRS 3.5mm',[kind],'Audio',
);
const configurationPort=(connector:string)=>socket('usb','USB CONFIG','bidirectional',connector,['usb'],'Configuration');
const auxAudio=(kind:'input'|'output')=>[audio('aes3',kind),audio('analog',kind)];
const avConnector=(role:'input'|'output')=>socket('av-'+role,role==='input'?'AV IN':'AV OUT',role,'TRS 3.5mm',['composite'],'Composite AV',{technical:'Use the manufacturer’s AV breakout and wiring.'});
const scalingOutputs:VideoFormat[]=['576i50','720p50','720p60','1080i50','1080i60','1080p24','1080p25','1080p30','1080p50','1080p60'];
const sdiToHdmiScaler=profile('av-sc1120','SC1120','AVMATRIX',manuals+'SC1120-User-Manual-2017.1.15.pdf',[
  {...sdi('sdi-in','SDI IN','input',3),videoFormats:formats3g},
  {...sdi('alt-sdi','ALT SDI IN','input',3),function:'Automatic fallback when primary SDI is lost',videoFormats:formats3g},
  sdi('sdi-loop','SDI LOOP OUT','output',3),{...hdmi('hdmi-out','HDMI OUT','output'),videoFormats:formats3g},
  avConnector('output'),...auxAudio('input'),...auxAudio('output'),configurationPort('Micro USB-B'),dc('DC IN · 6–24 V'),
],[['sdi-in','hdmi-out'],['sdi-in','sdi-loop']],'Automatic backup input is a separate physical port. The recommendation models the primary input and selected HDMI output.');
const hdmiToSdiScaler=profile('av-sc2031','SC2031','AVMATRIX',manuals+'SC2031-User-Manual-2019.2.19.pdf',[
  {...hdmi('hdmi-in','HDMI IN','input'),exclusive:'video-source',videoFormats:formats3g},
  {...avConnector('input'),exclusive:'video-source'},
  ...sockets(3,'sdi-out','SDI OUT','output','BNC',copperSdi.slice(0,3),'SDI',{videoFormats:scalingOutputs}),
  ...auxAudio('input'),...auxAudio('output'),configurationPort('Micro USB-B'),dc('DC IN · 6–24 V'),
],[['hdmi-in','sdi-out-1'],['hdmi-in','sdi-out-2'],['hdmi-in','sdi-out-3']],
'Select one active video source. The verified HDMI path supports scaling, deinterlacing and frame-rate conversion to the listed SDI timings.');
const crossScaler=profile('av-sc2030','SC2030','AVMATRIX','https://avmatrixjp.net/product/signal-converter/sc2030/',[
  {...sdi('sdi-in','SDI IN','input',3),exclusive:'video-source',videoFormats:formats3g},
  {...hdmi('hdmi-in','HDMI IN','input'),exclusive:'video-source',videoFormats:formats3g},audio('analog','input'),
  ...sockets(2,'sdi-out','SDI OUT','output','BNC',copperSdi.slice(0,3),'SDI',{videoFormats:formats3g}),
  {...hdmi('hdmi-out','HDMI OUT','output'),videoFormats:formats3g},usb('Micro USB-B',true),
  {...dc('DC IN 1 · 6–23 V'),key:'dc-1'},{...dc('DC IN 2 · 6–23 V'),key:'dc-2'},
],[['hdmi-in','sdi-out-1'],['hdmi-in','sdi-out-2'],['sdi-in','hdmi-out']],
'Select one active input. Both converted SDI outputs and the HDMI output follow the selected source configuration.');
const bidirectional=profile('av-sc2020-12g','SC2020-12G','AVMATRIX',manuals+'SC2020-12G-User-manual-2602.pdf',[
  sdi('sdi-in','SDI IN','input',5),sdi('sdi-loop','SDI LOOP OUT','output',5),
  ...sockets(2,'sdi-out','SDI OUT','output','BNC',[...copperSdi],'SDI'),
  hdmi('hdmi-in','HDMI IN','input'),hdmi('hdmi-loop','HDMI LOOP OUT','output'),
  ...sockets(2,'hdmi-out','HDMI OUT','output','HDMI',['hdmi'],'HDMI'),slot(),configurationPort('USB-C'),dc('DC IN · 12 V'),
],[['hdmi-in','hdmi-loop'],['sdi-in','sdi-loop'],['hdmi-in','sdi-out-1'],['hdmi-in','sdi-out-2'],['sdi-in','hdmi-out-1'],['sdi-in','hdmi-out-2']],
'Electrical cross-conversion uses the manufacturer DIP mode with SDI input selected. The optional SFP interface is reference-only because the pairing is unverified.');
export const converterProfiles=[
  blackmagicFiber,...fiberExtenders,sdiToHdmiScaler,hdmiToSdiScaler,crossScaler,bidirectional,
  avFixed('Mini SC1221','hdmi-sdi',3,manuals+'Mini-SC1221-User-Manual-250523.pdf'),
  avFixed('Mini SC1112','sdi-hdmi',3,'https://avmatrixjp.net/product/signal-converter/sc1112/'),
  avFixed('SC1221-12G','hdmi-sdi',5,manuals+'SC1221-12G-User-Manual-240906-.pdf'),
  avFixed('SC1112-12G','sdi-hdmi',5,manuals+'SC1112-12G-User-Manual-240906.pdf'),
];
