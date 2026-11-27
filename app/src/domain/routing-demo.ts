import { catalog,newDevice } from './catalog';
import { applyCommand } from './commands';
import { instantiate } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { newPage,type Device,type Endpoint,type Point,type Project } from './model';
import { createWorkstation,newCapture,workstationProfile } from './workstation';

function workshop(project:Project,title:string){
  const page=newPage(title);
  let result={...project,pages:[...project.pages,page]};
  function put(device:Device){
    for(const port of device.ports){
      if(port.capabilities.some(signal=>signal==='hdmi'||signal==='sdi3g'))port.format='1080p60';
    }
    result=applyCommand(result,{type:'add-device',pageId:page.id,device});
    return device;
  }
  const patch=(template:string,code:string,name:string,at:Point)=>put({
    ...newDevice(catalog.find(item=>item.id===template)!,at,[]),code,name,defaultMode:'full',
  });
  const hardware=(profile:string,code:string,at:Point,width?:number)=>put({
    ...instantiate(manufacturerProfiles.find(item=>item.id===profile)!,at,[]),
    code,defaultMode:'connected',...(width?{nodeSize:{width}}:{}),
  });
  function workstation(name:string,code:string,at:Point,quad=false,full=false){
    const config=createWorkstation(name);
    config.code=code;config.name=name;
    const card={...newCapture(),profileId:quad?'decklink-quad-2':'decklink-duo-2',modes:{'sdi-1':'output','sdi-2':'output'} as const};
    config.cards=[card];
    const station=put({...instantiate(workstationProfile(config),at,[]),defaultMode:full?'full':'connected'});
    return {station,sdi:(index:number)=>card.id+':'+card.profileId+':sdi-'+index};
  }
  function endpoint(device:Device,key:string):Endpoint{
    const port=device.ports.find(port=>port.key===key||port.label===key);
    if(!port)throw Error(device.name+' is missing '+key+'.');
    return {deviceId:device.id,portId:port.id};
  }
  function connect(a:Device,from:string,b:Device,to:string,signal='sdi3g',style?:{color:string;label:string}){
    result=applyCommand(result,{type:'connect',pageId:page.id,from:endpoint(a,from),to:endpoint(b,to),signal});
    if(style){
      const id=result.pages.at(-1)!.cables.at(-1)!.id;
      result=applyCommand(result,{type:'color-cables',pageId:page.id,cableIds:[id],color:style.color});
      result=applyCommand(result,{type:'annotate-cable',pageId:page.id,cableId:id,label:style.label});
    }
  }
  return {patch,hardware,workstation,connect,result:()=>result};
}

export function routingWorkshops(project:Project){
  const board=workshop(project,'Professional Routing Workshop');
  const {patch,hardware,workstation,connect}=board;
  const router=hardware('blackmagic-videohub-20x20-12g','PRO-RTR',{x:850,y:130},388);
  const atem=hardware('atem-4me-constellation-hd','PRO-ATEM',{x:1630,y:190},418);
  for(let i=0;i<3;i++){
    const index=i+1,y=90+i*205;
    const observer=patch('hdmi-source','OBS-'+index,'Observer PC '+index,{x:35,y});
    const converter=hardware('micro-converter-hdmi-to-sdi-3g','OBS-MC-'+index,{x:385,y:y+12},320);
    connect(observer,'HDMI OUT',converter,'hdmi-in','hdmi');
    connect(converter,'sdi-output-1',router,'sdi-input-'+index);
  }
  const cg1=workstation('Clock & score graphics','PRO-CG-A',{x:35,y:730},true);
  const cg2=workstation('Sponsor graphics','PRO-CG-B',{x:35,y:985},true);
  const replay=workstation('Replay workstation','PRO-REPLAY',{x:35,y:1240});
  for(const [station,input] of [[cg1,4],[cg2,6],[replay,8]] as const){
    for(const index of [1,2])connect(station.station,station.sdi(index),router,'sdi-input-'+(input+index-1));
  }
  const order=[1,2,4,3,5,6,8,7,9];
  for(const [i,port] of order.entries())connect(router,'sdi-output-'+(i+1),atem,'sdi-input-'+port);
  patch('sync','PRO-REF','Reference shelf',{x:1330,y:395});

  for(let i=0;i<3;i++){
    const index=i+1,y=105+i*225;
    const converter=hardware('micro-converter-sdi-to-hdmi-3g','PRO-MON-MC-'+index,{x:2330,y},320);
    const monitor=patch('hdmi-monitor','PRO-MON-'+index,['Program monitor','Stage confidence','Replay preview'][i]!,{x:2730,y:y+19});
    connect(atem,'sdi-output-'+index,converter,'sdi-in','sdi3g',
      i===0?{color:'#83d8ff',label:'PROGRAM'}:undefined);
    connect(converter,'hdmi-out',monitor,'HDMI IN','hdmi');
  }
  const tx=hardware('fe1121-tx','PRO-TX',{x:2290,y:920},320);
  const rx=hardware('fe1121-rx','PRO-RX',{x:2690,y:990},320);
  const stageReturn=patch('monitor','PRO-STAGE','Remote stage SDI display',{x:3050,y:975});
  connect(atem,'sdi-output-4',tx,'sdi-in');
  connect(tx,'fiber-out',rx,'fiber-in','optical3g',{color:'#d6a5ff',label:'STAGE FIBER'});
  connect(rx,'sdi-out-1',stageReturn,'SDI IN');
  connect(atem,'sdi-output-5',replay.station,replay.sdi(3),'sdi3g',{color:'#f7a78a',label:'REPLAY RETURN'});

  const lab=workshop(board.result(),'Interaction Refinement');
  const host=lab.workstation('Interaction graphics','LAB-CG',{x:25,y:55},false,true);
  const display=lab.patch('hdmi-monitor','LAB-SCREEN','Reference display',{x:710,y:100});
  lab.patch('hdmi-monitor','LAB-ALT','Spare HDMI display',{x:710,y:265});
  lab.patch('hdmi-monitor','LAB-REPATCH','Alternate destination',{x:710,y:430});
  const desk=lab.hardware('atem-2me-constellation-hd','LAB-ATEM',{x:710,y:590},352);
  lab.patch('hdmi-source','LAB-SRC','Spare HDMI source',{x:25,y:825});
  const hdmi=host.station.ports.find(port=>port.connector==='HDMI'&&port.role==='output');
  if(hdmi)lab.connect(host.station,hdmi.key??hdmi.label,display,'HDMI IN','hdmi');
  lab.connect(host.station,host.sdi(1),desk,'sdi-input-1');
  return lab.result();
}
