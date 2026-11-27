import { socket,sockets,type HardwareProfile,type Socket } from './hardware';
import { sameEndpoint,videoFormats,type Cable,type Page } from './model';

export const embedderId='mini-converter-audio-to-sdi-4k';
export const cameraId='studio-camera-4k-pro-g2';
export const televisionId='generic-television';
export const audioModes=['Balanced Analog','AES/EBU Digital'] as const;
export type AudioMode=typeof audioModes[number];
export type TelevisionMetadata={screenSize?:string;resolution?:string;intendedUse?:string};
const embedderUrl='https://www.blackmagicdesign.com/products/miniconverters/techspecs/W-CONM-05';
const cameraUrl='https://www.blackmagicdesign.com/products/blackmagicstudiocamera/techspecs/W-CST-12';
const studioFormats=videoFormats.filter(format=>format.startsWith('1080')||format.startsWith('2160'));
const embedderFormats=videoFormats.filter(format=>!/^2160p(50|59\.94|60)$/.test(format));
const rates=['sdihd','sdi3g','sdi6g','sdi12g'];
function inputPower(key:string,label:string,connector:string){
  return socket(key,label,'input',connector,[],'Power',{side:'bottom',informational:true});
}
function blackmagic(id:string,name:string,category:string,code:string,icon:string,url:string,section:string,inventory:Socket[],designNotes:string):HardwareProfile{
  return {id,name,category,code,icon,domain:'video',kind:'manufacturer',version:1,manufacturer:'Blackmagic Design',model:name,
    sockets:inventory.map((port,order)=>({...port,order,source:url})),
    provenance:{publisher:'Blackmagic Design',url,section,reviewed:'2026-11-28',scope:'reviewed-ports'},designNotes};
}
const video=(key:string,label:string,role:'input'|'output',description:string)=>socket(key,label,role,'BNC',rates,'SDI video',{videoFormats:studioFormats,function:description});
export const studioCamera=blackmagic(cameraId,'Studio Camera 4K Pro G2','Cameras','STUDIO-CAM','camera',cameraUrl,
  'Studio Camera 4K Pro G2 connections and standards · manual March 2025 pp. 15–17',[
    socket('usb-a','USB-C PORT A','bidirectional','USB-C',['usb'],'USB',{function:'External media, supported controls, and software update'}),
    socket('usb-b','USB-C PORT B','bidirectional','USB-C',['usb'],'USB',{function:'External media and supported controls'}),
    socket('stereo','STEREO MIC / LTC IN','input','TRS 3.5mm',['analog','mic','ltc'],'Audio',{function:'Mic or line stereo input. Alternate SMPTE LTC on left channel.'}),
    socket('headset','HEADSET','bidirectional','TRRS 3.5mm',['talkback','phones'],'Talkback',{function:'Stereo headphones and headset microphone'}),
    ...sockets(2,'xlr-in','XLR AUDIO IN','input','XLR',['analog','mic'],'Audio',{function:'Balanced mic or line input with available 48 V phantom power'}),
    socket('talkback','XLR TALKBACK HEADSET','bidirectional','XLR-5',['talkback'],'Talkback',{function:'Pinout-specific broadcast headset microphone and headphones'}),
    socket('hdmi-out','HDMI OUT','output','HDMI',['hdmi'],'Monitoring',{videoFormats:studioFormats,function:'HDMI 2.0 monitor output'}),
    video('sdi-out','SDI OUT','output','Camera-generated video and embedded audio'),
    video('sdi-return','SDI PROGRAM RETURN','input','Incoming program, with supported control, tally and talkback'),
    socket('ethernet','10G ETHERNET / POE','bidirectional','RJ45',['ethernet10g'],'Network',{informational:true,function:'Camera transport, network and Type 4 PoE on one socket'}),
    inputPower('dc','LOCKING DC IN','Locking DC'),
    inputPower('xlr-power','XLR DC IN','XLR-4'),
  ],'Select actual signal format per video port. Ethernet camera transport and Type 4 PoE are documented for planning. The return is separate from camera-generated video.');

const embeddedVideo=(key:string,label:string,role:'input'|'output',description:string)=>socket(key,label,role,'BNC',['sdisd','sdihd','sdi3g','sdi6g'],'SDI video',
  {videoFormats:embedderFormats,function:description});
const analogEmbedder=blackmagic(embedderId,'Mini Converter Audio to SDI 4K','Audio Embedders','EMB','audio',embedderUrl,
  'Audio to SDI 4K connections and standards · Converters manual July 2024 pp. 67–70',[
    ...sockets(4,'audio-in','AUDIO IN','input','TRS 6.35mm',['analog'],'Audio inputs'),
    socket('usb','MINI-B USB CONFIG','bidirectional','Mini USB-B',['usb'],'Setup',{informational:true,function:'USB configuration and firmware updates'}),
    embeddedVideo('sdi-out','SDI OUT','output','Embedded output requires a compatible incoming SDI feed'),
    embeddedVideo('sdi-alt','ALT SDI IN','input','Backup input if the primary SDI feed fails'),
    embeddedVideo('sdi-in','SDI IN','input','Primary SDI video input'),
    inputPower('dc','12 V DC IN','DC barrel'),
  ],'The four audio jacks share one operating mode. The alternate SDI input is a backup. The output depends on an incoming SDI video feed.');

export function configureEmbedder(profile:HardwareProfile,mode:AudioMode):HardwareProfile{
  const digital=mode==='AES/EBU Digital';
  return {...profile,variant:mode,sockets:profile.sockets.map(port=>{
    if(!port.key.startsWith('audio-in-'))return port;
    const channel=Number(port.key.slice('audio-in-'.length));
    return {...port,capabilities:[digital?'aes3':'analog'],
      function:digital?'AES/EBU channels '+(channel*2-1)+' and '+channel*2:'Balanced analog channel '+channel};
  })};
}
export const audioEmbedder=configureEmbedder(analogEmbedder,'Balanced Analog');

export function configureTelevision(profile:HardwareProfile,count:number,metadata:TelevisionMetadata):HardwareProfile{
  const inputs=sockets(Math.max(1,Math.min(4,Math.round(count))),'hdmi-in','HDMI IN','input','HDMI',['hdmi'],'Video inputs');
  return {...profile,television:metadata,sockets:[...inputs,inputPower('power','POWER · REFERENCE','Power reference')].map((port,order)=>({...port,order}))};
}
export const genericTelevision=configureTelevision({id:televisionId,version:1,name:'Television (TV)',manufacturer:'Generic',model:'Configurable Display',
  category:'Displays',domain:'video',code:'TV',icon:'television',kind:'custom',sockets:[],
  designNotes:'Planning profile for selectable HDMI inputs. Enter confirmed display details when available.'},1,{});

export const configurableBroadcastProfile=(profile:HardwareProfile|undefined)=>profile?.id===embedderId||profile?.id===televisionId;

export function embedderOutputStatus(page:Page,cable:Cable):string|undefined{
  const hardware=page.devices.find(device=>device.id===cable.from.deviceId);
  if(hardware?.hardware?.profileId!==embedderId||hardware.ports.find(port=>port.id===cable.from.portId)?.key!=='sdi-out')return;
  const feed=['sdi-in','sdi-alt'].map(key=>hardware.ports.find(port=>port.key===key)).flatMap(port=>port?
    page.cables.filter(link=>!sameEndpoint(link.from,cable.from)&&sameEndpoint(link.to,{deviceId:hardware.id,portId:port.id})):[]);
  if(!feed.length)return 'Embedded video is pending a primary or alternate SDI input.';
  if(feed[0]!.signal!==cable.signal)return 'Check the embedded output profile against the planned SDI input.';
}
