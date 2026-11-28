import { type HardwareProfile, socket as p, sockets as many, type Socket, type Provenance } from './hardware';
import type { Domain } from './model';
import { converterProfiles } from './converter-profiles';
import { additionalDeckProfiles } from './decklink-catalog';
import { audioEmbedder,genericTelevision,studioCamera } from './broadcast-equipment';

const bmd='https://www.blackmagicdesign.com/products/';
const source=(path:string,caseName:string,panel?:string):Provenance=>({publisher:'Blackmagic Design',url:bmd+path+'/techspecs',section:caseName+' · Connections and physical panel',panel:panel?'https://images.blackmagicdesign.com/images/products/'+path+'/techspecs/connections/'+panel+'.png':undefined,reviewed:'2026-11-26',scope:'reviewed-ports'});
const regional=(model:string):Provenance=>({publisher:'AVMATRIX Japan / ADTECHNO',url:'https://avmatrixjp.net/product/distributor/'+model+'/',section:'Product specifications and connector diagram',reviewed:'2026-11-26',scope:'reviewed-ports'});
const ext=(publisher:string,url:string,section:string):Provenance=>({publisher,url,section,reviewed:'2026-11-26',scope:'reviewed-ports'});
const s3=['sdisd','sdihd','sdi3g'], s6=[...s3,'sdi6g'], s12=[...s6,'sdi12g'];
const hd=['sdihd','sdi3g'], atem4k=['sdihd','sdi3g','sdi6g','sdi12g'];
const recording=(rates:string[],count:number,direction:'input'|'output',group?:string)=>many(count,'sdi-'+direction,'SDI '+(direction==='input'?'IN':'OUT'),direction,'BNC',rates,group??(direction==='input'?'Video inputs':'Video outputs'));
const ac=(qty:number)=>many(qty,'ac','AC POWER','input','IEC C14',['mains'],'Power',{informational:true,side:'bottom'});
const usb=(key='usb',label='USB',connector='USB-C', detail='Data')=>p(key,label,'bidirectional',connector,['usb'],detail);
const power=(key:string,label:string,connector:string)=>p(key,label,'input',connector,[],'Power',{informational:true,side:'bottom'});
const reference=(direction:'input'|'output'='input',connector='BNC')=>p('ref-'+direction,direction==='input'?'REF IN':'REF OUT',direction,connector,['ref','trisync'],'Synchronization');
const net=()=>p('ethernet','ETHERNET','bidirectional','RJ45',['ethernet'],'Network');
const macro=(id:string,name:string,category:string,domain:Domain,code:string,sockets:Socket[],provenance:Provenance,details:Partial<HardwareProfile>={}):HardwareProfile=>({
  id,version:1,name,manufacturer:provenance.publisher.startsWith('AVMATRIX')?'AVMATRIX':provenance.publisher,model:name,category,domain,code,kind:'manufacturer',
  sockets:sockets.map((item,order)=>({...item,order,source:provenance.url})),provenance,...details,
});
function atem(banks:2|4,format:'HD'|'4K') {
  const tag='atem-'+banks+'me-constellation-'+format.toLowerCase();
  const name='ATEM '+banks+' M/E Constellation '+format;
  const rates=format==='HD'?hd:atem4k;
  const assigned=recording(rates,banks===2?12:24,'output').map(x=>({...x,function:'Assignable SDI output'}));
  return macro(tag,name,'Video Switchers','video','ATEM',[
    ...recording(rates,banks===2?20:40,'input'),...assigned,
    ...many(banks,'multiview','MULTIVIEW','output','BNC',rates,'Monitoring'),
    ...many(2,'audio-in','ANALOG IN','input','TRS 6.35mm',['analog'],'Audio inputs'),
    ...(banks===4 ? [
      ...many(2,'audio-out','ANALOG OUT','output','TRS 6.35mm',['analog'],'Audio outputs'),
      p('madi-in','MADI IN','input','BNC',['madi'],'Digital audio'),
      ...many(2,'madi-out','MADI OUT','output','BNC',['madi'],'Digital audio'),
      p('remote','REMOTE','bidirectional','RJ12',['rs422'],'Control'),
    ] : []),
    p('front-talk','HEADSET TALKBACK','bidirectional','XLR-5',['talkback'],'Communication'),
    p('rear-talk','RJ45 TALKBACK','bidirectional','RJ45',['talkback'],'Communication'),
    reference(),net(),usb('usb','USB-C / WEBCAM'),...ac(banks===4?2:1),
  ],source('atemconstellation',name,tag),{variant:format,designNotes:'Program, preview, downconverted program where documented, and AUX are functions on assignable outputs. Front XLR talkback input/output shares one socket. Webcam/setup share one USB-C. No separate tally or timecode socket.'});
}
function videohub(count:20|40) {
  const name='Blackmagic Videohub '+count+'x'+count+' 12G';
  const tag='blackmagic-videohub-'+count+'x'+count+'-12g';
  return macro(tag,name,'Video Routers','video','VH',[
    ...recording([...s12,'asi'],count,'input'),...recording([...s12,'asi'],count,'output'),
    reference(),reference('output'),net(),usb('usb','USB-C SERVICE'),...ac(count===40?2:1),
  ],source('blackmagicvideohub',name,tag),{variant:'12G',designNotes:'Uses a reference terminating loop output. Each numbered SDI output can select an input independently.'});
}
function deck(id:string,name:string,count:number,connector:string,host:string) {
  return macro(id,name,'Capture and Playback','video','DL',[
    ...many(count,'sdi','SDI','bidirectional',connector,s3,'Configurable SDI',{modes:['input','output'],function:'Configurable SDI capture/playback'}),
    reference('input',connector),
  ],source('decklink',name,id),{host,designNotes:'Per-socket input or output. Optional paired driver presets are outside this reviewed simple mode. PCIe host edge is internal and is not a patchable external socket.'});
}
const converter=(kind:'hdmi-sdi'|'sdi-hdmi'|'both',rate:'3G'|'12G'):HardwareProfile=>{
  const heading=kind==='hdmi-sdi'?'HDMI to SDI':kind==='sdi-hdmi'?'SDI to HDMI':'BiDirectional SDI/HDMI';
  const name='Micro Converter '+heading+' '+rate;
  const tag='micro-converter-'+(kind==='hdmi-sdi'?'hdmi-to-sdi':kind==='sdi-hdmi'?'sdi-to-hdmi':'bidirectional-sdi-hdmi')+'-'+rate.toLowerCase();
  const rates=rate==='12G'?s12:s3;
  const items:Socket[]=[];
  if(kind!=='hdmi-sdi') items.push(p('sdi-in','SDI IN','input','BNC',rates,'Video inputs'));
  if(kind!=='sdi-hdmi') items.push(p('hdmi-in','HDMI IN','input','HDMI',['hdmi'],'Video inputs'));
  if(kind==='hdmi-sdi') items.push(...recording(rates,2,'output'));
  if(kind==='sdi-hdmi') items.push(p('sdi-loop','SDI LOOP OUT','output','BNC',rates,'Video outputs'));
  if(kind==='both') items.push(p('sdi-out','SDI OUT','output','BNC',rates,'Video outputs'));
  if(kind!=='hdmi-sdi') items.push(p('hdmi-out','HDMI OUT','output','HDMI',['hdmi'],'Video outputs'));
  items.push(usb('usb','USB-C CONFIG / POWER','USB-C','Data / power'));
  const internalLinks=items.filter(item=>item.role==='output').map(item=>({fromKey:item.key==='hdmi-out'||item.key==='sdi-loop'?'sdi-in':'hdmi-in',toKey:item.key,kind:'fixed' as const}));
  return macro(tag,name,'Video Converters','video','MC',items,source('microconverters',name,tag),{variant:rate,internalLinks,designNotes:'Power-supply bundles have the same chassis connector inventory. HDMI compatibility is modeled at the transport level.'});
};
const bmdDa=(uhd:boolean)=>{
  const name='Mini Converter SDI Distribution'+(uhd?' 4K':'');
  const tag='mini-converter-sdi-distribution'+(uhd?'-4k':'');
  const rates=[...(uhd?s6:s3),'asi'];
  const ports=[p('sdi-in','SDI IN','input','BNC',rates,'Video inputs'),...recording(rates,8,'output')];
  return macro(tag,name,'Distribution Amplifiers','video','DA',[...ports,power('dc','DC IN','DC barrel')],source('miniconverters',name,tag),{internalLinks:ports.filter(item=>item.role==='output').map(item=>({fromKey:'sdi-in',toKey:item.key,kind:'fixed'}))});
};
const avDa=(model:string,count:number,higher=false)=>{
  const rates=[...(higher?s12:s3),'asi'], tag=model.toLowerCase();
  const ports=[p('sdi-in','SDI IN','input','BNC',rates,'Video inputs'),...recording(rates,count,'output').map((out,i)=>model==='SD1141' && i%2===0 ? {...out,capabilities:s3}:out)];
  return macro(tag,model,'Distribution Amplifiers','video','AVM',[
    ...ports,...(higher?[p('sfp-tx','SFP TX SLOT','output','SFP',[],'Fiber',{informational:true,function:'Requires optional optical transmitter module'}),power('dc-2','DC IN 2','Locking DC')]:[]),
    power('dc-1','DC IN 1','Locking DC'),...(model==='SD1191'?[]:[power('micro-usb','MICRO USB 5V','Micro USB-B')]),
  ],regional(tag),{variant:'Japan regional specification',internalLinks:ports.filter(item=>item.role==='output').map(item=>({fromKey:'sdi-in',toKey:item.key,kind:'fixed'}))});
};
const avCross=macro('sd2080','SD2080','Video Converters','video','AVM',[
  p('sdi-in','SDI IN','input','BNC',['sdisd','sdihd','sdi3ga'],'Video inputs'),p('hdmi-in','HDMI IN','input','HDMI',['hdmi'],'Video inputs'),
  ...recording(['sdisd','sdihd','sdi3ga'],4,'output'),...many(4,'hdmi-out','HDMI OUT','output','HDMI',['hdmi'],'Video outputs'),power('dc','DC IN','Locking DC'),
],regional('sd2080'),{designNotes:'Front selector chooses SDI or HDMI for all eight output sockets. No automatic cross-device trace.'});
const lineOut=()=>[
  p('line-l','LINE OUT L','output','TRS 6.35mm',['analog'],'Audio outputs'),
  p('line-r','LINE OUT R','output','TRS 6.35mm',['analog'],'Audio outputs'),
  p('headphones','PHONES','output','TRS 6.35mm',['phones'],'Monitoring'),
];
const combo=(i:number)=>p('combo-'+i,'INPUT '+i,'input','XLR/TRS combo',['analog','mic','instrument'],'Audio inputs');
const focus3=macro('scarlett-2i2-gen3','Scarlett 2i2 3rd Gen','Audio Interfaces','audio','2I2',[
  combo(1),combo(2),...lineOut(),usb(),
],ext('Focusrite','https://userguides.focusrite.com/hc/en-gb/articles/23031369212306-2i2-hardware-features','Third-generation front and rear connectors'),{variant:'3rd Gen',designNotes:'Combo sockets count once each. Kensington security slot is mechanical.'});
const focus4=macro('scarlett-2i2-gen4','Scarlett 2i2 4th Gen','Audio Interfaces','audio','2I2',[
  ...[1,2].flatMap(i=>[
    p('xlr-'+i,'MIC '+i,'input','XLR',['mic'],'Audio inputs',{exclusive:'channel-'+i}),
    p('jack-'+i,'LINE / INST '+i,'input','TRS 6.35mm',['analog','instrument'],'Audio inputs',{exclusive:'channel-'+i}),
  ]),...lineOut(),usb(),power('usb-power','5V DC USB-C','USB-C'),
],ext('Focusrite','https://userguides.focusrite.com/hc/en-gb/articles/19640363197458-Scarlett-2i2-4th-Gen-hardware-features','Fourth-generation front and rear connectors and shared input restrictions'),{variant:'4th Gen'});
const umc=macro('umc202hd','U-PHORIA UMC202HD','Audio Interfaces','audio','UMC',[
  combo(1),combo(2),...lineOut(),usb('usb','USB-B / BUS POWER','USB-B','Data / power'),
],ext('Behringer','https://mediadl.musictribe.com/media/PLM/data/docs/UMC/QSG_BE_0805-AAR_U-PHORIA-Series_WW.pdf','UMC202HD panel callouts and specifications'));
const hyperdeck=macro('hyperdeck-studio-hd-mini','HyperDeck Studio HD Mini','Recorders','video','HYP',[
  ...recording(s3,1,'input'),...recording(s3,1,'output'),
  p('hdmi','HDMI OUT','output','HDMI',['hdmi'],'Monitoring'),reference(),reference('output'),
  p('tc-in','TIMECODE IN','input','BNC',['ltc'],'Synchronization'),p('tc-out','TIMECODE OUT','output','BNC',['ltc'],'Synchronization'),
  p('remote','RS-422 IN','input','DE-9',['rs422'],'Control'),net(),usb('usb','USB-C EXT DISK / WEBCAM'),...ac(1),
  power('dc','DC 12V','Locking 5.5mm DC'),...many(2,'sd','SD CARD','input','SD card',[],'Removable media',{informational:true,side:'bottom'}),
],source('hyperdeckstudio','HyperDeck Studio HD Mini','hyperdeck-studio-hd-mini'));

export const atemRoutingProfiles = ([2,4] as const).flatMap(meCount => (['HD','4K'] as const)
  .map(format => ({profile:atem(meCount,format),meCount})));
export const videohubProfiles=[videohub(20),videohub(40)];

export const manufacturerProfiles:HardwareProfile[]=[
  ...converterProfiles,audioEmbedder,studioCamera,
  ...atemRoutingProfiles.map(({profile})=>profile),...videohubProfiles,
  deck('decklink-duo-2','DeckLink Duo 2',4,'BNC','PCIe Gen 2 x4'),
  deck('decklink-duo-2-mini','DeckLink Duo 2 Mini',4,'Mini-DIN SDI','PCIe Gen 2 x4'),
  deck('decklink-quad-2','DeckLink Quad 2',8,'Mini-DIN SDI','PCIe Gen 2 x8'),
  macro('decklink-quad-hdmi-recorder','DeckLink Quad HDMI Recorder','Capture and Playback','video','DL',many(4,'hdmi-in','HDMI IN','input','HDMI',['hdmi'],'Video inputs'),source('decklink','DeckLink Quad HDMI Recorder','decklink-quad-hdmi-recorder'),{host:'PCIe Gen 3 x8'}),
  ...(['input','output'] as const).map(role=>{
    const name=role==='input'?'DeckLink Mini Recorder 4K':'DeckLink Mini Monitor 4K';
    const tag=name.toLowerCase().replaceAll(' ','-');
    return macro(tag,name,'Capture and Playback','video','DL',[...recording(s6,1,role),p('hdmi','HDMI '+(role==='input'?'IN':'OUT'),role,'HDMI',['hdmi'],role==='input'?'Video inputs':'Video outputs')],source('decklink',name,tag),{host:'PCIe Gen 2 x4'});
  }),
  ...additionalDeckProfiles,
  ...(['3G','12G'] as const).flatMap(rate=>(['hdmi-sdi','sdi-hdmi','both'] as const).map(kind=>converter(kind,rate))),
  bmdDa(false),bmdDa(true),avDa('SD1141',4),avDa('SD1191',9),avDa('SD1151-12G',5,true),avCross,umc,focus3,focus4,hyperdeck,
];
export const equipmentProfiles=[...manufacturerProfiles,genericTelevision];
export const deckProfiles=manufacturerProfiles.filter(profile=>profile.category==='Capture and Playback');
export const audioProfiles=manufacturerProfiles.filter(profile=>profile.category==='Audio Interfaces');
export const softwareProfiles:HardwareProfile[]=['vMix','OBS Studio'].map(name=>({ id:'software-'+name.toLowerCase().replaceAll(' ','-'),name,version:1,manufacturer:'',model:name,category:'Software Systems',domain:'video',code:'SW',kind:'software',sockets:[],designNotes:'Software assignment only. Add a configured workstation for physical interfaces.' }));
