import { audioEmbedder,configureTelevision,genericTelevision,studioCamera } from './broadcast-equipment';
import { catalog,newDevice } from './catalog';
import { applyCommand } from './commands';
import { instantiate,type HardwareProfile } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { newPage,type Device,type Point,type Project } from './model';
import { createWorkstation,newCapture,workstationProfile } from './workstation';

export function spectrumWorkshop(project:Project):Project{
  const board=newPage('Camera, Audio & Spectrum Workshop');
  let result={...project,pages:[...project.pages,board]};
  function add(device:Device){
    for(const port of device.ports){
      if(port.capabilities.some(signal=>signal==='sdi3g'||signal==='hdmi'))port.format='1080p60';
    }
    result=applyCommand(result,{type:'add-device',pageId:board.id,device});
    return device;
  }
  const manufacturer=(id:string)=>manufacturerProfiles.find(profile=>profile.id===id)!;
  const hardware=(profile:HardwareProfile,code:string,at:Point,width:number)=>add({
    ...instantiate(profile,at,[]),code,defaultMode:'connected',nodeSize:{width},
  });
  const generic=(template:string,code:string,at:Point,width:number,name?:string)=>add({
    ...newDevice(catalog.find(item=>item.id===template)!,at,[]),...(name?{name}:{}),code,defaultMode:'full',nodeSize:{width},
  });
  const endpoint=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key||port.label===key)!.id});
  function wire(a:Device,out:string,b:Device,input:string,signal:string,label:string){
    result=applyCommand(result,{type:'connect',pageId:board.id,from:endpoint(a,out),to:endpoint(b,input),signal});
    const cableId=result.pages.at(-1)!.cables.at(-1)!.id;
    result=applyCommand(result,{type:'annotate-cable',pageId:board.id,cableId,label});
  }

  const camera=hardware(studioCamera,'WORK-CAM',{x:45,y:105},372);
  const embedder=hardware(audioEmbedder,'WORK-EMB',{x:640,y:155},368);
  const desk=hardware(manufacturer('atem-2me-constellation-4k'),'WORK-ATEM',{x:1220,y:175},384);
  const line=hardware(manufacturer('scarlett-2i2-gen3'),'WORK-AUDIO',{x:45,y:400},300);
  const converter=hardware(manufacturer('micro-converter-sdi-to-hdmi-3g'),'WORK-CONV',{x:1810,y:220},330);
  const tv=hardware(configureTelevision(genericTelevision,2,{screenSize:'55-inch',intendedUse:'Confidence'}),'WORK-TV',{x:2280,y:215},275);
  const workstation=createWorkstation('Workshop graphics');
  const card={...newCapture(),modes:{'sdi-1':'output' as const}};
  workstation.cards=[card];
  const graphics=hardware(workstationProfile(workstation),'WORK-CG',{x:45,y:720},385);

  wire(camera,'sdi-out',embedder,'sdi-in','sdi3g','CAMERA FEED');
  wire(line,'line-l',embedder,'audio-in-1','analog','MIXER LINE');
  wire(embedder,'sdi-out',desk,'sdi-input-1','sdi3g','EMBEDDED CAMERA');
  wire(desk,'sdi-output-1',converter,'sdi-in','sdi3g','PGM MONITOR');
  wire(converter,'hdmi-out',tv,'hdmi-in-1','hdmi','HDMI CONFIDENCE');
  wire(desk,'sdi-output-2',camera,'sdi-return','sdi3g','CAMERA RETURN');
  wire(graphics,card.id+':'+card.profileId+':sdi-1',desk,'sdi-input-2','sdi3g','GRAPHICS');

  const blocked=generic('camera','BLOCK-SRC',{x:775,y:920},208);
  generic('network','BLOCK-RACK',{x:978,y:918},218,'Move this rack to clear the test cable');
  const display=generic('monitor','BLOCK-DST',{x:1460,y:985},224);
  wire(blocked,'SDI OUT',display,'SDI IN','sdi3g','BLOCKED ROUTE EXERCISE');
  return result;
}
