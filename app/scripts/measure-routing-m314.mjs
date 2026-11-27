import { createServer } from 'vite';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const [baseline,projectFile,out='test-results/routing-m314']=process.argv.slice(2);
if(!baseline||!projectFile)throw Error('Pass the baseline app directory, rehearsal JSON, and output directory.');
const dir=resolve(out);
await mkdir(dir,{recursive:true});
const rehearsal=JSON.parse(await readFile(projectFile,'utf8'));
function device(id,x,y,input,ports=1,width=220,height){
  const side=input?'left':'right',role=input?'input':'output';
  return {id,at:{x,y},name:id,code:id,category:'Video',templateId:'routing-fixture',nodeSize:{width,height},defaultMode:'full',
    ports:Array.from({length:ports},(_,i)=>({id:'p'+i,label:'SDI '+role.toUpperCase()+' '+(i+1),side,role,order:i,capacity:1,connector:'BNC',capabilities:['sdi3g']}))};
}
const patch=(from,to,a=0,b=0)=>({id:from+':'+a+'-'+to+':'+b,
  from:{deviceId:from,portId:'p'+a},to:{deviceId:to,portId:'p'+b},signal:'sdi3g'});
const rack=device('Reference rack',505,235,true,0,180,190);
const pages=[
  {id:'parallel',title:'Independent lane pair',devices:[device('Camera A',0,0,false),device('Camera B',0,225,false),
    device('Display A',650,0,true),device('Display B',650,225,true)],
    cables:[patch('Camera A','Display B'),patch('Camera B','Display A')]},
  {id:'corridor',title:'Dense switcher breakout and shared rack corridor',
    devices:[device('Distribution bank',0,50,false,8,350),device('Switcher inputs',1070,195,true,8,410),rack],
    cables:Array.from({length:8},(_,index)=>patch('Distribution bank','Switcher inputs',index,index))},
  {id:'conflict',title:'Blocked port escape',
    devices:[device('Blocked output',0,50,false),device('Camera rack',216,40,true,0,210,260),device('Remote input',720,230,true)],
    cables:[patch('Blocked output','Remote input')]},
  rehearsal.pages.find(page=>page.title==='Professional Routing Workshop'),
];
const fixture={schemaVersion:4,id:'m314-routing-evidence',title:'M3.1.4 Routing comparison',revision:0,pages};
await writeFile(resolve(dir,'fixture.json'),JSON.stringify(fixture,null,2)+'\n');
const current=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
const previous=await createServer({root:resolve(baseline),configFile:false,server:{middlewareMode:true,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}});
const load=(server,name)=>server.ssrLoadModule('/src/domain/'+name+'.ts');
const pct=(values,p)=>Number(values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1].toFixed(2));
const endKey=end=>JSON.stringify([end.deviceId,end.portId]);
try{
  const {inspectLanePair}=await load(current,'lane-routing');
  const comparison=[];
  for(const [version,server] of [[process.env.PLAY_ROUTE_BENCH_BASELINE_RELEASE??'M3.1.3 post-hotfix',previous],[process.env.PLAY_ROUTE_BENCH_RELEASE??'M3.1.4',current]]){
    const [{getRouteScene,portAnchor},{deriveMapping},{projectPorts,defaultDisplayMode},{crossesBox}]=await Promise.all(
      ['geometry','mapping','port-view','router'].map(name=>load(server,name)));
    for(const page of pages){
      const map=deriveMapping(page);
      const devices=page.devices.map(device=>({...device,projection:projectPorts(device,defaultDisplayMode(device),map)}));
      const source=devices.find(item=>item.code==='PRO-REF')??devices[0];
      const moved=devices.map(item=>item.id===source.id?{...item,at:{x:item.at.x+12,y:item.at.y+18}}:item);
      const samples=[];
      let scene,edit;
      for(let i=0;i<16;i++){
        scene=getRouteScene(devices,page.cables);
        edit=getRouteScene(moved,page.cables,scene);
        if(i>=4)samples.push({initialMs:scene.elapsed,editMs:edit.elapsed});
      }
      const routed=scene.wires.filter(wire=>wire.route?.state==='routed');
      let overlap=0,pairs=0,clearance=Infinity,crossings=0,bends=0,intersections=0,endpointErrors=0;
      const affected=new Set();
      for(const [i,a] of routed.entries()){
        for(const b of routed.slice(i+1)){
          const pair=inspectLanePair(a.points,b.points,{from:endKey(a.cable.from),to:endKey(a.cable.to),other:{from:endKey(b.cable.from),to:endKey(b.cable.to)}});
          if(pair.overlap){overlap+=pair.overlap;pairs++;affected.add(a.cable.id);affected.add(b.cable.id);}
          clearance=Math.min(clearance,pair.clearance);crossings+=pair.crossings;
        }
        for(const [step,point] of a.points.entries()){
          if(!step)continue;
          const prev=a.points[step-1],after=a.points[step+1];
          if(after&&(prev.x===point.x)!==(after.x===point.x))bends++;
          for(const box of scene.boxes.values()){
            if(step===1&&box.id===a.cable.from.deviceId||step===a.points.length-1&&box.id===a.cable.to.deviceId)continue;
            if(crossesBox(prev,point,box))intersections++;
          }
        }
      }
      for(const wire of scene.wires){
        for(const [endpoint,point] of [[wire.cable.from,wire.points[0]],[wire.cable.to,wire.points.at(-1)]]){
          const device=devices.find(item=>item.id===endpoint.deviceId),port=device.ports.find(item=>item.id===endpoint.portId);
          const anchor=portAnchor(device,port);
          if(point.x!==anchor.x||point.y!==anchor.y)endpointErrors++;
        }
      }
      const preserved=edit.wires.filter(wire=>scene.byCable.get(wire.cable.id)?.wire===wire).length;
      comparison.push({version,title:page.title,devices:devices.length,cables:page.cables.length,routed:routed.length,
        separated:routed.length-affected.size,unresolved:scene.wires.length-routed.length,missing:page.cables.length-scene.wires.length,
        overlap:Math.round(overlap*100)/100,pairs,minimumClearance:Number.isFinite(clearance)?clearance:null,crossings,bends,intersections,endpointErrors,
        initialMs:{p50:pct(samples.map(item=>item.initialMs),.5),p95:pct(samples.map(item=>item.initialMs),.95)},
        editedDevice:source.code,editMs:{p50:pct(samples.map(item=>item.editMs),.5),p95:pct(samples.map(item=>item.editMs),.95)},
        recomputed:edit.computed,preserved,samples,blocked:scene.wires.filter(wire=>wire.route?.state!=='routed').map(wire=>({id:wire.cable.id,reason:wire.route?.reason}))});
    }
  }
  await writeFile(resolve(dir,'routing-quality.json'),JSON.stringify({method:'Same project JSON and positions, production projected layouts, 4 warmups plus 12 samples per fixture/build. Clearance and overlaps between routes reported as successful, excluding shared physical escapes.',comparison},null,2)+'\n');
  console.table(comparison.map(({samples,blocked,...record})=>record));
}finally{await previous.close();await current.close();}
