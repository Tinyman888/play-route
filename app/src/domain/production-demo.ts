import { catalog, newDevice } from './catalog';
import { applyCommand } from './commands';
import { instantiate, type HardwareProfile } from './hardware';
import { manufacturerProfiles } from './manufacturers';
import { newProject } from './model';
import { createWorkstation, newCapture, newGpu, workstationProfile } from './workstation';

export function productionDemo() {
  let project={...newProject(),title:'Control Room / Signal Plan'};
  const page=project.pages[0]!;
  const add=(action:Parameters<typeof applyCommand>[1])=>{project=applyCommand(project,action);};
  const model=(key:string)=>manufacturerProfiles.find(item=>item.id===key)!;
  const pc=(name:string,code:string,x:number,y:number,mode:'input'|'output',multi=false)=>{
    const config={...createWorkstation(name.startsWith('vMix')?'vMix Main':name.startsWith('Observer')?'Observer PC':'CG Main'),name,code};
    config.cards=[{...newCapture(),modes:{'sdi-1':mode}}];
    if(multi) {
      config.gpus.push(newGpu(2));
      config.cards.push({...newCapture(2),modes:{'sdi-1':'input','sdi-2':'output'}});
    }
    if(code==='CG-MAIN'||code==='VMIX-M') config.audio={id:'interface-'+code,profileId:code==='CG-MAIN'?'umc202hd':'scarlett-2i2-gen4',style:'integrated'};
    const device=instantiate(workstationProfile(config),{x,y},[]);
    add({type:'add-device',pageId:page.id,device});
    return device;
  };
  const hardware=(profile:HardwareProfile,code:string,x:number,y:number)=>{
    const device=instantiate({...profile,code},{x,y},[]);
    add({type:'add-device',pageId:page.id,device});
    return device;
  };
  const cg=pc('PC CG Main','CG-MAIN',28,30,'output',true);
  const backup=pc('PC CG Backup','CG-BACK',28,236,'output',true);
  const observer1=pc('Observer PC 01','OBS-01',28,411,'output');
  const observer2=pc('Observer PC 02','OBS-02',28,586,'output');
  const atem=hardware(model('atem-2me-constellation-hd'),'ATEM',660,30);
  const router=hardware(model('blackmagic-videohub-40x40-12g'),'VH-40',660,293);
  const da=hardware(model('sd1141'),'DA-01',660,595);
  const vmix=pc('vMix Main','VMIX-M',1310,30,'input',true);
  const vmixBackup=pc('vMix Backup','VMIX-B',1310,231,'input',true);
  const recorder=hardware(model('hyperdeck-studio-hd-mini'),'REC-01',1310,431);
  const monitor={...newDevice(catalog.find(item=>item.id==='monitor')!,{x:1340,y:625},[]),name:'Production Monitor',code:'MON-01'};
  add({type:'add-device',pageId:page.id,device:monitor});
  const port=(device:typeof cg,key:string)=>device.ports.find(item=>item.key===key||item.key?.endsWith(key)||item.label===key)!;
  const connect=(from:typeof cg,fromKey:string,to:typeof cg,toKey:string,signal='sdihd')=>add({type:'connect',pageId:page.id,
    from:{deviceId:from.id,portId:port(from,fromKey).id},to:{deviceId:to.id,portId:port(to,toKey).id},signal});
  const card=':decklink-duo-2:sdi-1';
  connect(cg,card,atem,'sdi-input-1');
  connect(backup,card,router,'sdi-input-1');
  connect(observer1,card,router,'sdi-input-2');
  connect(observer2,card,router,'sdi-input-3');
  connect(atem,'sdi-output-4',vmix,card);
  connect(atem,'sdi-output-5',vmixBackup,card);
  connect(atem,'sdi-output-6',recorder,'sdi-input-1');
  connect(atem,'sdi-output-8',router,'sdi-input-8');
  connect(router,'sdi-output-8',da,'sdi-in');
  connect(da,'sdi-output-1',monitor,'SDI IN','sdi3g');
  return {...project,revision:0};
}
