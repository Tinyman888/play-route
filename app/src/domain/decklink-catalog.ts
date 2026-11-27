import { socket, sockets, type HardwareProfile, type Socket } from './hardware';
import { copperSdi, formats3g } from './signal-format';

type Series='Standard'|'Mini / Micro'|'Multichannel'|'4K / 8K'|'IP';
type Ability='Capture'|'Playback'|'Capture & Playback';
export type DeckInfo={series:Series;ability:Ability;status:'Current'|'Legacy';channels:string;layout?:string[]};
const product='https://www.blackmagicdesign.com/products/';
const images='https://images.blackmagicdesign.com/images/products/';
export const desktopVideo='https://documents.blackmagicdesign.com/UserManuals/DesktopVideoManual.pdf';
export const deckSdk='https://documents.blackmagicdesign.com/UserManuals/DeckLinkSDKManual.pdf';
export const desktopVideo2012='https://www.dve-x.com/fileadmin/user_upload/produkte/Blackmagic/PDFs/Decklink/Desktop_Video_Manual_October_2012.pdf';
const existing:Record<string,DeckInfo>={
  'decklink-duo-2':{series:'Multichannel',ability:'Capture & Playback',status:'Current',channels:'4 independent 3G-SDI connections, or paired driver channels',layout:['ref-input','sdi-1','sdi-2','sdi-3','sdi-4']},
  'decklink-duo-2-mini':{series:'Mini / Micro',ability:'Capture & Playback',status:'Current',channels:'4 independently configurable 3G-SDI connections',layout:['ref-input','sdi-1','sdi-2','sdi-3','sdi-4']},
  'decklink-quad-2':{series:'Multichannel',ability:'Capture & Playback',status:'Current',channels:'8 independent 3G-SDI connections, or paired driver channels',layout:['ref-input',...Array.from({length:8},(_,i)=>'sdi-'+(i+1))]},
  'decklink-quad-hdmi-recorder':{series:'Multichannel',ability:'Capture',status:'Current',channels:'4 independent HDMI 2.0b inputs'},
  'decklink-mini-recorder-4k':{series:'Mini / Micro',ability:'Capture',status:'Current',channels:'1 capture channel with selectable input'},
  'decklink-mini-monitor-4k':{series:'Mini / Micro',ability:'Playback',status:'Current',channels:'1 monitoring source presented on SDI and HDMI'},
};

const info=(series:Series,ability:Ability,channels:string,layout?:string[],status:DeckInfo['status']='Current'):DeckInfo=>({series,ability,channels,layout,status});
const sdi=(key:string,label:string,role:'input'|'output',cap=3,connector='BNC')=>socket(key,label,role,connector,copperSdi.slice(0,cap),'SDI');
const configSdi=(count:number,cap:number,connector='BNC')=>sockets(count,'sdi','SDI','bidirectional',connector,copperSdi.slice(0,cap),'Configurable SDI',{modes:['input','output']});
const hdmi=(role:'input'|'output',details:Partial<Socket>={})=>socket('hdmi-'+role,'HDMI '+(role==='input'?'IN':'OUT'),role,'HDMI',['hdmi'],'HDMI',details);
const reference=(role:'input'|'output'='input',connector='BNC')=>socket('ref-'+role,role==='input'?'REF IN':'REF OUT',role,connector,['ref','trisync'],'Synchronization');
const remote=(role:'output'|'bidirectional'='bidirectional')=>socket('remote','RS-422',role,'DE-9',['rs422'],'Control');
const service=(key:string,label:string,connector:string,group:string,description:string)=>socket(key,label,'bidirectional',connector,[],group,{informational:true,function:description});
const ip=(key='ethernet')=>socket(key,'10G ETHERNET','bidirectional','RJ45',['st2110','ethernet10g'],'ST 2110 network',{technical:'10GBASE-T. IP sender and receiver flows share one physical connector.'});
const maxHd=formats3g;

function make(name:string,id:string,sourceCode:string,host:string,meta:DeckInfo,sockets:Socket[],notes:string,sourceOverride?:string) {
  const family=meta.series==='IP'?'decklinkip':'decklink';
  const url=sourceOverride??product+family+'/techspecs/'+sourceCode;
  const panel=(id==='decklink-sdi-micro'||id==='decklink-micro-recorder')?
    images+'decklink/techspecs/accessories/'+id+'-imperial.png':
    meta.status==='Current'?images+family+'/techspecs/connections/'+id+'.png':undefined;
  const profile:HardwareProfile={name,id,model:name,version:1,manufacturer:'Blackmagic Design',category:'Capture and Playback',
    code:'DL',domain:meta.series==='IP'&&id!=='decklink-ip-sdi-hd'?'network':'video',kind:'manufacturer',host,
    designNotes:notes,sockets:sockets.map((port,order)=>({...port,order,source:url})),
    provenance:{publisher:'Blackmagic Design',url,panel,section:sourceOverride?.includes('#page=')?'Connection Reference Guide · page '+sourceOverride.split('#page=')[1]:'Connections, standards, and manufacturer diagram',reviewed:'2026-11-27',scope:'reviewed-ports'}};
  return {profile,meta};
}

const mini=(direction:'input'|'output')=>{
  const record=direction==='input';
  const ports=[hdmi(direction,{videoFormats:maxHd,exclusive:record?'video-source':undefined}),
    {...sdi('sdi-'+direction+'-1','SDI '+(record?'IN':'OUT'),direction),videoFormats:maxHd,exclusive:record?'video-source':undefined}];
  return make('DeckLink Mini '+(record?'Recorder':'Monitor')+' HD','decklink-mini-'+(record?'recorder':'monitor')+'-hd',record?'W-DLK-39':'W-DLK-38','PCIe Gen 2 x1',
    info('Mini / Micro',record?'Capture':'Playback',record?'1 capture channel with selectable SDI or HDMI':'1 monitoring source on both outputs',ports.map(port=>port.key)),ports,
    'The documented HD timing subset is selectable in the editor. The card also lists 2K DCI, which this timing picker does not model.');
};
const highRate='Single-link capabilities up to 12G-SDI. Driver-dependent multistream, 8K, and multi-link constraints require separate planning.';
const levels='Externally patchable BNC and HDMI are modeled separately from the proprietary breakout and optional accessory interfaces.';
const fixedChannels=(count:number,connector='BNC')=>Array.from({length:count},(_,i)=>[
  sdi('sdi-in-'+(i+1),'SDI IN '+String(i+1).padStart(2,'0'),'input',2,connector),
  sdi('sdi-out-'+(i+1),'SDI OUT '+String(i+1).padStart(2,'0'),'output',2,connector),
]).flat();
const archived=(name:string,id:string,series:Series,description:string,ports:Socket[],page:number,layout?:string[],notes=description)=>
  make(name,id,'','PCI Express',info(series,'Capture & Playback',description,layout,'Legacy'),ports,notes,desktopVideo2012+'#page='+page);
const legacyQuad=fixedChannels(4,'DIN 1.0/2.3');
const legacyDuo=fixedChannels(2);
const newModels=[
  mini('input'),mini('output'),
  make('DeckLink SDI 4K','decklink-sdi-4k','W-DLK-11','PCIe Gen 2 x4',info('Standard','Capture & Playback','Fixed 6G-SDI input and output',['ref-input','sdi-in','sdi-out','remote']),
    [reference(),sdi('sdi-in','SDI IN','input',4),sdi('sdi-out','SDI OUT','output',4),remote()],'One SDI input and one SDI output, with deck control and external reference.'),
  make('DeckLink Studio 4K','decklink-studio-4k','W-DLK-12','PCIe Gen 2 x4',info('Standard','Capture & Playback','Fixed 6G-SDI and HDMI plus the model-specific analog breakout'),
    [sdi('sdi-in','SDI IN','input',4),sdi('sdi-out','SDI OUT','output',4),hdmi('input'),hdmi('output'),
      service('breakout','STUDIO BREAKOUT','DeckLink Studio breakout','Accessories','Component, composite, S-Video, analog audio, AES/EBU, reference and deck-control harness')],
    levels+' Shared analog and AES output modes remain reference-only.'),
  make('DeckLink 4K Extreme 12G','decklink-4k-extreme-12g','W-DLK-25','PCIe Gen 2 x8',info('4K / 8K','Capture & Playback','Dual-link SDI pairs, HDMI and optional optical daughterboard'),
    [sdi('sdi-in-a','SDI IN A','input',5),sdi('sdi-in-b','SDI IN B','input',5),
      sdi('sdi-out-a','SDI OUT A','output',5),sdi('sdi-out-b','SDI OUT B','output',5),hdmi('input'),hdmi('output'),
      service('breakout','ANALOG BREAKOUT','DeckLink Extreme breakout','Accessories','Requires the model-specific analog, reference and deck-control harness'),
      service('fiber-a','OPTIONAL OPTICAL A','Optical module position','Accessories','Optional optical hardware required'),
      service('fiber-b','OPTIONAL OPTICAL B','Optical module position','Accessories','Optional optical hardware required')],
    levels+' A/B connectors are link positions. They are not independent capture channels in dual-link modes.'),
  make('DeckLink 8K Pro G2','decklink-8k-pro-g2','W-DLK-45','PCIe Gen 3 x8',info('4K / 8K','Capture & Playback','Up to 4 SDI streams with the documented SDK setup'),
    [...configSdi(4,5),reference(),hdmi('input'),hdmi('output'),remote('output')],highRate+' HDMI and remote control are on the included HDMI mezzanine.'),
  make('DeckLink 8K Pro Mini','decklink-8k-pro-mini','W-DLK-44','PCIe Gen 3 x8',info('4K / 8K','Capture & Playback','4 12G-SDI Micro BNC connectors'),
    [...configSdi(4,5,'Micro BNC'),reference('input','Micro BNC')],highRate+' Blackmagic names this connector Micro BNC.'),
  make('DeckLink Micro Recorder','decklink-micro-recorder','W-DLK-29','Mini PCIe Gen 1 x1',info('Mini / Micro','Capture','1 HD channel with a selected breakout input'),
    [service('hdmi-board','HDMI BREAKOUT SOCKET','Board HDMI header','Accessories','Use CABLE-BDLKMIR/HDMI for the HDMI input'),
      service('sdi-board','SDI BREAKOUT SOCKET','Board coax','Accessories','Use CABLE-BDLKMIR/SDI for the SDI input')],
    'One selected HDMI or SDI capture input up to 1080p30. The two board connectors need the matching breakout cable.'),
  make('DeckLink SDI Micro','decklink-sdi-micro','W-DLK-35','M.2 PCIe Gen 3 x1, B/M key 2260 or 2280',info('Mini / Micro','Capture & Playback','Simultaneous HD capture and playback'),
    [service('sdi-in-board','SDI IN LEAD','Board coax','Accessories','Use CABLE-BDLKMIR/SDI to expose external BNC'),
      service('sdi-out-board','SDI OUT LEAD','Board coax','Accessories','Use CABLE-BDLKMIR/SDI to expose external BNC'),
      service('ref-board','REF IN LEAD','Board coax','Accessories','Use a suitable cable to expose external reference')],
    'Separate SDI input and output up to 1080p60 and a reference input. Board cable connections require pigtails.'),
  make('DeckLink IP HD','decklink-ip-hd','W-DLK-42','PCIe Gen 2 x4',info('IP','Capture & Playback','One 10GBASE-T port, 2 TX and 2 RX ST 2110 flows up to HD'),[ip()],
    'One 10G Ethernet interface shares the documented logical channels.'),
  make('DeckLink IP HD Optical','decklink-ip-hd-optical','W-DLK-43','PCIe Gen 2 x4',info('IP','Capture & Playback','One 10GBASE-LR SFP+ port, 2 TX and 2 RX ST 2110 flows up to HD'),
    [service('sfp-plus','10G OPTICAL ETHERNET','SFP+','ST 2110 network','10GBASE-LR network interface. Use a matching Ethernet module and link.')],
    'Optical Ethernet. The SFP+ cage is shown as an interface reference while the exact transceiver pairing remains unmodeled.'),
  make('DeckLink IP/SDI HD','decklink-ip-sdi-hd','W-DLK-41','PCIe Gen 2 x4',info('IP','Capture & Playback','2 configurable 3G-SDI connections and shared ST 2110 flows',['ref-output','ethernet','sdi-1','sdi-2']),
    [...configSdi(2,3),ip(),reference('output')],'The SDI and IP physical interfaces are distinct. Internal IP cross-programming is outside this planning model.'),
  make('DeckLink IP 100G','decklink-ip-100g','W-DLK-46','PCIe Gen 4 x8',info('IP','Capture & Playback','Up to 8 UHD ST 2110 channels with redundant network links'),
    [...[1,2].map(i=>service('qsfp-'+i,'QSFP28 SLOT '+i,'QSFP28','ST 2110 network','Optional 100G optical Ethernet module. The two ports can provide network redundancy.')),
      service('aux-power','AUX POWER','6-pin 2×3','Power','Auxiliary board power')],
    'Two QSFP28 Ethernet interfaces. Logical channels and redundant links do not create extra physical ports.'),
  archived('DeckLink Duo','decklink-duo','Multichannel','2 fixed SD/HD-SDI input/output pairs',
    [reference(),...legacyDuo],53,['ref-input',...legacyDuo.map(port=>port.key)]),
  archived('DeckLink Quad','decklink-quad','Multichannel','4 fixed SD/HD-SDI input/output pairs',
    [reference('input','DIN 1.0/2.3'),...legacyQuad],57,['ref-input',...legacyQuad.map(port=>port.key)]),
  archived('DeckLink SDI','decklink-sdi','Standard','1 fixed HD-SDI input/output pair',
    [reference(),sdi('sdi-in','SDI IN','input',2),sdi('sdi-out','SDI OUT','output',2),remote()],58,['ref-input','sdi-in','sdi-out','remote']),
  archived('DeckLink Optical Fiber','decklink-optical-fiber','Standard','Fixed coaxial HD-SDI and a removable Optical SDI module',
    [reference(),sdi('sdi-in','SDI IN','input',2),sdi('sdi-out','SDI OUT','output',2),remote(),
      service('optical','OPTICAL SDI MODULE','Optical module position','Accessories','Original removable optical module. Connector pairing is unverified.')],
    56,['ref-input','sdi-in','sdi-out','remote','optical']),
  archived('DeckLink Studio 2','decklink-studio-2','Standard','Fixed HD-SDI and HDMI with a separate Studio breakout',
    [sdi('sdi-in','SDI IN','input',2),sdi('sdi-out','SDI OUT','output',2),hdmi('input',{videoFormats:maxHd}),hdmi('output',{videoFormats:maxHd}),
      service('breakout','STUDIO BREAKOUT','DeckLink Studio breakout','Accessories','Reference, deck control, and analog and digital AV harness')],
    59,undefined,'The diagram verifies two BNCs on the card, two HDMI connectors on the HDMI bracket and the separate breakout harness.'),
  archived('DeckLink HD Extreme 3D+','decklink-hd-extreme-3d-plus','4K / 8K','3G-SDI in/out A and B, HDMI and analog breakout',
    [sdi('sdi-in-a','SDI IN A','input'),sdi('sdi-in-b','SDI IN B','input'),sdi('sdi-out-a','SDI OUT A','output'),sdi('sdi-out-b','SDI OUT B','output'),hdmi('input'),hdmi('output'),
      service('breakout','ANALOG BREAKOUT','DeckLink Extreme 3 breakout','Accessories','Uses the DeckLink HD Extreme 3 cable shown with the 3D+ card')],
    54,undefined,'Channel B can be a second link, downconverted output or external key output as documented. No independent extra channel is inferred.'),
  make('DeckLink 8K Pro','decklink-8k-pro','', 'PCIe Gen 3 x8',info('4K / 8K','Capture & Playback','4 12G-SDI BNC connectors, four sub-device mode documented',['ref-input','sdi-1','sdi-2','sdi-3','sdi-4'],'Legacy'),
    [...configSdi(4,5),reference()],highRate+' Original revision. Original four-BNC chassis.',deckSdk),
];
export const additionalDeckProfiles=newModels.map(item=>item.profile);
const catalog=new Map([...Object.entries(existing),...newModels.map(item=>[item.profile.id,item.meta] as const)]);
export const deckInfo=(profileId:string)=>catalog.get(profileId);
