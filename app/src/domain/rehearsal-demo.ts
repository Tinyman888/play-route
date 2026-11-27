import { hardwareWorkshop } from './hardware-demo';
import { routingWorkshops } from './routing-demo';
import { spectrumWorkshop } from './spectrum-demo';
import { conversionWorkshop } from './conversion-demo';
import { esportsDemo } from './esports-demo';
import { catalog, newDevice } from './catalog';
import { applyCommand } from './commands';
import { newPage, type Device, type Point, type Project } from './model';

export function rehearsalDemo(){
  let project:Project={...esportsDemo(),title:'Arena Signal Rehearsal'};
  const production=project.pages[0]!;
  const examples=newPage('Routing Exercises');
  project={...project,pages:[{...production,title:'Main Production'},examples]};
  const put=(pageId:string,template:string,name:string,code:string,at:Point):Device=>{
    const device={...newDevice(catalog.find(entry=>entry.id===template)!,at,[]),name,code};
    project=applyCommand(project,{type:'add-device',pageId,device});
    return device;
  };
  const connect=(pageId:string,from:Device,to:Device,portFrom:number,portTo:number,signal:string)=>{
    project=applyCommand(project,{type:'connect',pageId,from:{deviceId:from.id,portId:from.ports[portFrom]!.id},
      to:{deviceId:to.id,portId:to.ports[portTo]!.id},signal});
  };
  const atem=production.devices.find(device=>device.code==='ATEM')!;
  const cuts=['Camera 01 · Wide','Camera 02 · Desk'];
  cuts.forEach((name,i)=>{
    const camera=put(production.id,'camera',name,'ARENA-CAM-'+(i+1),{x:84,y:1825+i*190});
    const input=atem.ports.findIndex(port=>port.key==='sdi-input-'+(17+i));
    connect(production.id,camera,atem,0,input,'sdi3g');
  });
  const reverse=put(examples.id,'camera','Return camera','TEST-R-SRC',{x:905,y:165});
  const returnScreen=put(examples.id,'monitor','Return monitor','TEST-R-DST',{x:120,y:150});
  const forward=put(examples.id,'camera','Stage camera','TEST-F-SRC',{x:120,y:495});
  const screening=put(examples.id,'monitor','Stage monitor','TEST-F-DST',{x:905,y:620});
  const movable=put(examples.id,'sync','Movable sync shelf','TEST-SYNC',{x:515,y:445});
  const blocked=put(examples.id,'camera','Blocked camera','TEST-B-SRC',{x:120,y:960});
  const preview=put(examples.id,'monitor','Utility monitor','TEST-B-DST',{x:905,y:960});
  const blocker=put(examples.id,'network','Move this panel to clear the port','TEST-BLOCK',{x:324,y:920});
  project=applyCommand(project,{type:'resize',pageId:examples.id,deviceId:movable.id,size:{width:258,height:260}});
  project=applyCommand(project,{type:'resize',pageId:examples.id,deviceId:blocker.id,size:{width:295,height:238}});
  connect(examples.id,reverse,returnScreen,0,0,'sdi3g');
  connect(examples.id,forward,screening,0,0,'sdi3g');
  connect(examples.id,blocked,preview,0,0,'sdi3g');
  const wires=project.pages[0]!.cables;
  const colored=project.pages[1]!.cables;
  const palette:[string,string,string[]][]=[['#8ce6bf',production.id,[wires[0]!.id,wires[1]!.id]],['#e5a0fb',production.id,[wires[10]!.id,wires[11]!.id]],
    ['#fab875',examples.id,[colored[0]!.id]],['#8bd5f4',examples.id,[colored[1]!.id]],['#ef8797',examples.id,[colored[2]!.id]]];
  palette.forEach(([color,pageId,cableIds])=>{
      project=applyCommand(project,{type:'color-cables',pageId,color,cableIds});
    });
  return {...spectrumWorkshop(routingWorkshops(hardwareWorkshop(conversionWorkshop(project)))),revision:0};
}
