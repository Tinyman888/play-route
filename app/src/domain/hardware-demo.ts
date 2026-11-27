import { applyCommand } from './commands';
import { instantiate } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { newPage, type Device, type Endpoint, type Point, type Project } from './model';
import { configureDeckDevice, createWorkstation, newCapture, workstationProfile } from './workstation';

export function hardwareWorkshop(project:Project):Project{
  const room=newPage('Hardware & Connector Workshop');
  let result={...project,pages:[...project.pages,room]};
  const put=(device:Device)=>{
    result=applyCommand(result,{type:'add-device',pageId:room.id,device});
    return device;
  };
  const hardware=(key:string,code:string,at:Point)=>{
    const profile=manufacturerProfiles.find(item=>item.id===key)!;
    return {...instantiate(profile,at,[]),code,defaultMode:'connected' as const};
  };
  const config=createWorkstation('CG Main');
  config.name='Workshop CG workstation';config.code='HW-CG';config.software='vMix';
  const duo={...newCapture(),label:'DeckLink 1 · Duo 2',modes:{'sdi-1':'output' as const}};
  const quad={...newCapture(2),label:'DeckLink 2 · Quad 2',profileId:'decklink-quad-2',modes:{'sdi-1':'output' as const,'sdi-2':'output' as const}};
  config.cards=[duo,quad];
  const host=instantiate(workstationProfile(config),{x:60,y:60},[]);
  host.defaultMode='full';
  for(const port of host.ports)if(port.role==='output'&&port.connector!=='HDMI'){
    port.format='1080p60';
    if(port.key===quad.id+':'+quad.profileId+':sdi-1')port.signalLabel='STAGE FILL';
  }
  put(host);
  const desk=put(hardware('atem-2me-constellation-hd','HW-ATEM',{x:875,y:130}));
  const destination=configureDeckDevice(hardware('decklink-quad-2','HW-DIN',{x:875,y:530}),'standalone','independent',{'sdi-1':'input'});
  destination.name='DIN return · DeckLink Quad 2';
  put(destination);
  const screen:Device={id:'hw-monitor-'+room.id,templateId:'workshop-monitor',name:'Workshop HDMI monitor',code:'HW-MON',category:'Displays',
    at:{x:875,y:345},ports:[{id:'hdmi-in',label:'HDMI IN',role:'input',side:'left',connector:'HDMI',capabilities:['hdmi'],format:'1080p60',capacity:1,order:0}]};
  put(screen);
  put(hardware('decklink-ip-hd-optical','HW-IP',{x:875,y:690}));
  put(hardware('fe1121-rx','HW-RX',{x:875,y:865}));
  const endpoint=(device:Device,key:string):Endpoint=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});
  for(const [card,input] of [[duo,'sdi-input-1'],[quad,'sdi-input-2']] as const){
    result=applyCommand(result,{type:'connect',pageId:room.id,from:endpoint(host,card.id+':'+card.profileId+':sdi-1'),to:endpoint(desk,input),signal:'sdi3g'});
  }
  const adapted=result.pages.at(-1)!.cables.at(-1)!;
  result=applyCommand(result,{type:'color-cables',pageId:room.id,cableIds:[adapted.id],color:'#ee9ddb'});
  return applyCommand(result,{type:'annotate-cable',pageId:room.id,cableId:adapted.id,label:'WORKSHOP FILL'});
}
