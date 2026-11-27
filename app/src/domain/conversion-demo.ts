import { applyCommand } from './commands';
import { instantiate } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { id, newPage, type Device, type Endpoint, type Point, type Port, type Project, type VideoFormat } from './model';

export function conversionWorkshop(project:Project):Project{
  const room=newPage('Converter & Fiber Workshop');
  let result={...project,pages:[...project.pages,room]};
  const put=(device:Device)=>{
    result=applyCommand(result,{type:'add-device',pageId:room.id,device});
    return device;
  };
  const hardware=(profileId:string,name:string,code:string,at:Point)=>{
    const profile=manufacturerProfiles.find(profile=>profile.id===profileId)!;
    return put({...instantiate(profile,at,[]),defaultMode:'full',name,code});
  };
  const patch=(name:string,code:string,at:Point,specs:[string,Port['role'],string,VideoFormat?][])=>
    put({id:id(),templateId:'workshop-fixture',name,code,at,category:'Workshop equipment',ports:specs.map(([label,role,signal,format],order)=>({
      id:id(),label,role,order,capacity:1,side:role==='input'?'left':'right',connector:signal==='hdmi'?'HDMI':'BNC',capabilities:[signal],format,
      signalLabel:label==='HDMI OUT'&&name==='Observer PC'?'GAME FEED':undefined,
    }))});
  const end=(device:Device,key:string):Endpoint=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key||port.label===key)!.id});
  const connect=(from:Endpoint,to:Endpoint,signal:string)=>{result=applyCommand(result,{type:'connect',pageId:room.id,from,to,signal});};
  patch('Observer PC','CFS-PC',{x:85,y:125},[['HDMI OUT','output','hdmi','1080p60']]);
  const desk=patch('HD production switcher','CFS-SW',{x:740,y:120},[
    ['SDI IN 01','input','sdi3g','1080p60'],['SDI IN 02','input','sdi3g','1080p60'],['SDI IN 03','input','sdi3g','1080p60'],
    ['SDI KEY','input','sdi3g','1080p60'],['SDI FILL','input','sdi3g','1080p60'],['SDI PROGRAM','output','sdi3g','1080p60'],
    ['SDI STAGE','output','sdi3g','1080p60'],
  ]);
  patch('Production HDMI monitor','CFS-MON',{x:1320,y:90},[['HDMI IN','input','hdmi','1080p60']]);
  patch('UHD graphics workstation','CFS-UHD',{x:85,y:325},[['HDMI OUT','output','hdmi','2160p60']]);
  const graphics=patch('DeckLink test bench','CFS-GFX',{x:85,y:550},[
    ['DECKLINK OUT 01','output','sdi3g','1080p60'],['KEY','output','sdi3g','1080p60'],['FILL','output','sdi3g','1080p60'],
  ]);
  connect(end(graphics,'DECKLINK OUT 01'),end(desk,'SDI IN 01'),'sdi3g');
  connect(end(graphics,'KEY'),end(desk,'SDI FILL'),'sdi3g');
  connect(end(graphics,'FILL'),end(desk,'SDI KEY'),'sdi3g');
  const remote=patch('Remote LED processor','CFS-LED',{x:1320,y:410},[['SDI IN','input','sdi3g','1080p60']]);
  connect(end(desk,'SDI STAGE'),end(remote,'SDI IN'),'sdi3g');
  const fixture=patch('Fiber test signal','CFS-TX-SRC',{x:85,y:900},[['SDI OUT','output','sdi3g','1080p60']]);
  const tx=hardware('fe1121-tx','FE1121 TX','CFS-TX',{x:460,y:865});
  const rx=hardware('fe1121-rx','FE1121 RX','CFS-RX',{x:920,y:865});
  const monitor=patch('Fiber return monitor','CFS-RX-DST',{x:1320,y:915},[['SDI IN','input','sdi3g','1080p60']]);
  hardware('fe1121-12g-rx','FE1121-12G RX · mismatch exercise','CFS-WRONG',{x:920,y:1210});
  hardware('mini-converter-optical-fiber-12g','Optical Fiber 12G · empty slot','CFS-SFP',{x:460,y:1210});
  connect(end(fixture,'SDI OUT'),end(tx,'sdi-in'),'sdi3g');
  connect(end(tx,'fiber-out'),end(rx,'fiber-in'),'optical3g');
  connect(end(rx,'sdi-out-1'),end(monitor,'SDI IN'),'sdi3g');
  return result;
}
