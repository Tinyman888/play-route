import { applyCommand, type Command } from './commands';
import { catalog, newDevice } from './catalog';
import { instantiate } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { newProject, type Device, type Point } from './model';
import { createWorkstation, newCapture, newGpu, workstationProfile } from './workstation';

type PortRef=[Device,string];
const reviewed=(id:string)=>manufacturerProfiles.find(profile=>profile.id===id)!;

export function esportsDemo(){
  let project={...newProject(),title:'Esports Lab / Patch Plan'};
  const pageId=project.pages[0]!.id;
  const apply=(action:Command)=>{project=applyCommand(project,action);};
  const add=(device:Device,name:string,code:string,color?:string)=>{
    const next={...device,name,code,headerColor:color};
    apply({type:'add-device',pageId,device:next});
    return next;
  };
  function pc(role:string,name:string,code:string,at:Point,color:string,outputs:number[],secondCard=false){
    const config={...createWorkstation(role),name,code};
    config.cards=[{...newCapture(),modes:Object.fromEntries(outputs.map(n=>['sdi-'+n,'output' as const]))}];
    if(secondCard){
      config.gpus.push(newGpu(2));
      config.cards.push({...newCapture(2),profileId:'decklink-quad-2'});
    }
    return add(instantiate(workstationProfile(config),at,[]),name,code,color);
  }
  function hardware(id:string,name:string,code:string,x:number,y:number,color?:string){
    return add(instantiate(reviewed(id),{x,y},[]),name,code,color);
  }
  function find([device,key]:PortRef){
    const p=device.ports.find(port=>port.key===key||port.label===key||port.key?.endsWith(key));
    if(!p)throw new Error('Missing sample socket '+device.code+' '+key);
    return {deviceId:device.id,portId:p.id};
  }
  function label(key:PortRef,value:string){apply({type:'annotate-port',pageId,endpoint:find(key),field:'signalLabel',value});}
  function wire(from:PortRef,to:PortRef,signal='sdihd'){apply({type:'connect',pageId,from:find(from),to:find(to),signal});}
  const deck=(n:number)=>':decklink-duo-2:sdi-'+n;
  const main=pc('CG Main','PC CG Main','CG-MAIN',{x:84,y:140},'#cba044',[1,2,3,4],true);
  const backup=pc('CG Backup','PC CG Backup','CG-BACK',{x:84,y:460},'#596774',[1,2]);
  const observer1=pc('Observer PC','Observer PC 01','OBS-A',{x:84,y:700},'#245580',[1]);
  const observer2=pc('Observer PC','Observer PC 02','OBS-B',{x:84,y:900},'#245580',[1]);
  const replay=pc('Replay PC','Replay PC','REPLAY',{x:84,y:1100},'#a8441f',[2]);
  const converter=hardware('micro-converter-hdmi-to-sdi-12g','Observer HDMI / SDI','MC-01',360,1380,'#236776');
  const audio=hardware('umc202hd','Audio Desk / UMC202HD','AUDIO',110,1580,'#9b3e47');
  const atem=hardware('atem-4me-constellation-hd','ATEM Main','ATEM',945,110,'#245580');
  const matrix=hardware('blackmagic-videohub-40x40-12g','Videohub 40x40','VH',1640,110,'#5b4285');
  const distributor=hardware('sd1141','Program Distribution','DA',2370,520,'#236776');
  const recording=hardware('hyperdeck-studio-hd-mini','Program Recording','REC',3010,560,'#287452');
  const streaming=pc('Streaming PC','Streaming PC','STREAM',{x:2370,y:910},'#287452',[],true);
  const led=pc('LED Output PC','LED Output Workstation','LED',{x:2370,y:1270},'#236776',[]);
  const monitor=(name:string,code:string,x:number,y:number)=>add(newDevice(catalog.find(item=>item.id==='monitor')!,{x,y},[]),name,code,'#596774');
  const director=monitor('Director Preview','DIR-MV',2370,135);
  const producer=monitor('Producer Preview','PROD-MV',3010,185);
  const program=monitor('Program Confidence','PGM-MON',3010,800);
  const sdiIn='SDI IN';
  for(const [index,tag] of ['KEY','FILL','BG LOOP','BACKUP'].entries()){
    const output:PortRef=[main,deck(index+1)];
    label(output,tag);
    wire(output,[atem,'sdi-input-'+(index+1)]);
  }
  apply({type:'annotate-port',pageId,endpoint:find([main,deck(1)]),field:'notes',value:'Primary graphics key for lower-thirds. Check alignment with FILL during rehearsal.'});
  for(const [from,to,tag] of [
    [[backup,deck(1)],[atem,'sdi-input-5'],'BACKUP KEY'],
    [[backup,deck(2)],[atem,'sdi-input-6'],'BACKUP FILL'],
    [[observer1,deck(1)],[atem,'sdi-input-9'],'GAME A'],
    [[observer2,deck(1)],[matrix,'sdi-input-1'],'GAME B'],
    [[replay,deck(2)],[atem,'sdi-input-11'],'REPLAY A'],
    [[converter,'sdi-output-1'],[atem,'sdi-input-12'],'OBSERVER DESK'],
    [[atem,'sdi-output-1'],[matrix,'sdi-input-8'],'PGM'],
    [[atem,'sdi-output-2'],[matrix,'sdi-input-9'],'CLEAN FEED'],
    [[matrix,'sdi-output-1'],[distributor,'sdi-in'],'PROGRAM TIE'],
    [[distributor,'sdi-output-1'],[recording,'sdi-input-1'],'RECORD'],
    [[matrix,'sdi-output-2'],[streaming,deck(1)],'STREAM MAIN'],
    [[matrix,'sdi-output-3'],[led,deck(1)],'LED MAIN'],
    [[matrix,'sdi-output-4'],[replay,deck(1)],'REPLAY ISO'],
  ] as [PortRef,PortRef,string][]){label(from,tag);wire(from,to);}
  for(const [from,to,tag] of [
    [[atem,'multiview-1'],[director,sdiIn],'DIR MV'],
    [[atem,'multiview-2'],[producer,sdiIn],'PRODUCER MV'],
    [[distributor,'sdi-output-2'],[program,sdiIn],'PGM MONITOR'],
  ] as [PortRef,PortRef,string][]){label(from,tag);wire(from,to,'sdi3g');}
  wire([audio,'line-l'],[atem,'audio-in-1'],'analog');
  label([audio,'line-l'],'DESK MIX');
  const gpu=observer2.ports.find(port=>port.label.includes('HDMI OUT'));
  if(gpu){label([observer2,gpu.label],'OBSERVER AUX');wire([observer2,gpu.label],[converter,'hdmi-in'],'hdmi');}
  return {...project,revision:0,presentation:{modes:{[atem.id]:'full' as const,[matrix.id]:'full' as const,[recording.id]:'compact' as const},cableLabels:true}};
}
