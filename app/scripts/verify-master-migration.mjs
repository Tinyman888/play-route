import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import assert from 'node:assert/strict';
const [old14,old141,updated,output='test-results/same-origin-master-migration.json',old31,old311,old312,old313,old314]=process.argv.slice(2);
const target=old314?'PLAY_ROUTE_M3141':old313?'PLAY_ROUTE_M314':old312?'PLAY_ROUTE_M313':old31?'PLAY_ROUTE_M312':'PLAY_ROUTE_MASTER';
const versions=[['M1.4',old14,'PLAY_ROUTE_M14'],['M1.4.1',old141,'PLAY_ROUTE_M141'],
  ...(old31?[['M3.1',old31,'PLAY_ROUTE_MASTER']]:[]),...(old311?[['M3.1.1',old311,'PLAY_ROUTE_MASTER']]:[]),
  ...(old312?[['M3.1.2',old312,'PLAY_ROUTE_M312']]:[]),...(old313?[['M3.1.3 post-hotfix',old313,'PLAY_ROUTE_M313']]:[]),...(old314?[['M3.1.4',old314,'PLAY_ROUTE_M314']]:[])];
const port=4322, origin='http://127.0.0.1:'+port+'/';
let server;
async function start(script,marker){
  server=spawn(process.env.PLAY_ROUTE_POWERSHELL??'powershell.exe',['-NoProfile','-File',script,'-Port',String(port),'-NoBrowser'],{windowsHide:true,stdio:'ignore'});
  for(let i=0;i<65;i++){
    try{const response=await fetch(origin+'__play-route-local');if(await response.text()===marker)return;}catch{}
    await setTimeout(120);
  }
  throw Error('Preview marker '+marker+' failed: '+script);
}
async function stop(){
  if(!server||server.exitCode!==null)return;
  const exited=new Promise(resolve=>server.once('exit',resolve));
  server.kill();await exited;
}
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const save=(page)=>page.getByText('Saved locally',{exact:true}).waitFor();
const snapshot=(page)=>page.evaluate(async()=>{
  const main=document.querySelector('main[data-project-id]');
  const canvas=document.querySelector('.canvas-stage');
  return {
    project:main.dataset.projectId,page:main.dataset.currentPage,revision:main.dataset.revision,
    devices:[...document.querySelectorAll('[data-device-id]')].map(el=>[el.dataset.deviceId,el.dataset.worldX,el.dataset.worldY]),
    wires:[...document.querySelectorAll('[data-wire-id]')].map(el=>el.dataset.wireId),
    physicalPorts:[...document.querySelectorAll('[data-patch-port]')].map(el=>el.dataset.patchPort),
    view:['zoom','viewX','viewY'].map(key=>canvas.dataset[key]), theme:document.documentElement.dataset.theme,
    database:(await indexedDB.databases()).map(db=>db.name).filter(name=>name.includes('play-route'))
  };
});
async function exportProject(page){
  const file=page.waitForEvent('download');
  await b(page,'Download project JSON').click();
  return JSON.parse(await readFile(await (await file).path(),'utf8'));
}
const storedProject=page=>page.evaluate(()=>new Promise((resolve,reject)=>{
  const id=document.querySelector('main[data-project-id]').dataset.projectId;
  const open=indexedDB.open('play-route.local.v1',1);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const database=open.result, read=database.transaction('projects').objectStore('projects').get(id);
    read.onerror=()=>{database.close();reject(read.error);};
    read.onsuccess=()=>{database.close();resolve(read.result);};
  };
}));
function includeStoredProfileMetadata(exported,stored){
  for(const diagram of exported.pages)for(const device of diagram.devices){
    const saved=stored.pages.find(page=>page.id===diagram.id)?.devices.find(candidate=>candidate.id===device.id);
    if(!device.hardware||!saved?.hardware)continue;
    device.hardware.profile.code=saved.hardware.profile.code;
    for(const key of [device.hardware,device.hardware.profile]){
      for(const component of key.components??[]){
        const reviewed=saved.hardware.profile.components?.find(item=>item.id===component.id&&item.profileId===component.profileId);
        if(reviewed?.version!==undefined)component.version=reviewed.version;
      }
    }
  }
}
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try {
  for(const [version,launcher,marker] of versions){
    const presets=['M3.1','M3.1.1','M3.1.2','M3.1.3 post-hotfix','M3.1.4'].includes(version);
    console.log('Checking '+version);
    const browserContext=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
    const page=await browserContext.newPage();
    page.setDefaultTimeout(12000);
    const requests=[],errors=[];
    page.on('request',request=>requests.push(new URL(request.url()).origin));page.on('pageerror',error=>errors.push(error.message));
    await start(launcher,marker);
    await page.goto(origin);
    await b(page,'Open Control Room sample').click();
    await page.getByRole('button',{name:/Inspect PC CG Main/}).click();
    if(await b(page,'Expand all').count())await b(page,'Expand all').click();
    await b(page,'Edit alias DeckLink 1 · SDI 01 OUT').click();
    await page.getByRole('textbox',{name:'Port alias',exact:true}).fill('Legacy test KEY');
    await b(page,'Save changes').click();
    await b(page,'My Equipment').click();await b(page,'Device Builder').click();
    await page.getByRole('textbox',{name:'Equipment name',exact:true}).fill('Legacy test interface');
    await b(page,'Add individual port').click();await b(page,'Save to My Equipment').click();
    await b(page,'Inspect profile Legacy test interface').waitFor();
    if(presets){
      await b(page,'Workstations').click();await b(page,'Workstation Builder').click();
      await page.getByLabel('Device name').fill('Legacy Revision Preset');await b(page,'Add DeckLink').click();
      await page.getByRole('dialog',{name:'Workstation Builder'}).getByRole('button',{name:'Save as preset',exact:true}).click();
      await page.getByRole('dialog',{name:'Save workstation preset'}).getByRole('button',{name:'Save preset',exact:true}).click();
      await b(page,'Inspect profile Legacy Revision Preset').waitFor();
      await b(page,'Settings').click();
    }
    await b(page,'Appearance').click();await page.getByRole('radio',{name:/^(Slate )?Light$/}).click();
    await b(page,'Motion & Visual Effects').click();await page.getByRole('radio',{name:'Reduced',exact:true}).check();await b(page,'Close dialog').click();
    const labelSetting=page.getByRole('checkbox',{name:'Cable Labels on Canvas'});
    if(version==='M1.4.1')await labelSetting.uncheck();
    await b(page,'Zoom in').click();await page.waitForTimeout(650);
    await save(page);
    if(presets){
      await page.evaluate(()=>new Promise((resolve,reject)=>{
        const id=document.querySelector('main[data-project-id]').dataset.projectId;
        const open=indexedDB.open('play-route.local.v1',1);
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const database=open.result,request=database.transaction('projects','readwrite');
          const store=request.objectStore('projects'),read=store.get(id);
          read.onsuccess=()=>{
            const project=read.result, page=project.pages[0],device=page.devices[0],port=device.ports[0];
            device.nodeSize={width:488,height:272};device.defaultMode='full';
            port.signalLabel='Legacy migration signal';port.notes='Legacy migration port notes';
            page.cables[0].color='#5dbbfa';page.cables[0].label='Legacy migration cable';
            store.put(project);
          };
          request.oncomplete=()=>{database.close();resolve();};
          request.onabort=()=>{database.close();reject(request.error);};
        };
      }));
      await page.reload();await save(page);
    }
    const before=await snapshot(page),raw=await storedProject(page),beforeJson=await exportProject(page),address=page.url();
    if(presets)includeStoredProfileMetadata(beforeJson,raw);
    let converted;
    if(version==='M3.1.2'||version==='M3.1.3 post-hotfix'||version==='M3.1.4'){
      await page.getByRole('link',{name:'Play Route home'}).click();
      await b(page,'Open Arena Signal Rehearsal').click();await b(page,'Converter & Fiber Workshop').click();
      await page.locator('.wire.wire-media').waitFor();await save(page);
      converted={address:page.url(),data:await storedProject(page),file:await exportProject(page)};
    }
    await page.goto('about:blank');await stop();
    await start(updated,target);
    await page.goto(address);await save(page);
    const after=await snapshot(page);
    assert.deepEqual({...after,physicalPorts:[...after.physicalPorts].sort()},{...before,physicalPorts:[...before.physicalPorts].sort()});
    assert.deepEqual(await exportProject(page),beforeJson);
    assert.deepEqual(await storedProject(page),raw);
    if(presets){
      await b(page,'Workstations').click();await b(page,'Inspect profile Legacy Revision Preset').waitFor();
    }
    assert(before.database.includes('play-route.local.v1'));
    await b(page,'My Equipment').click();await b(page,'Inspect profile Legacy test interface').waitFor();
    await page.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*Legacy test KEY/}).waitFor();
    await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();
    assert.equal(await page.getByRole('radio',{name:'Reduced',exact:true}).isChecked(),true);
    await b(page,'Close dialog').click();
    if(version==='M1.4.1')assert.equal(await labelSetting.isChecked(),false);
    if(converted){
      await page.goto(converted.address);await b(page,'Converter & Fiber Workshop').click();
      await page.locator('.wire.wire-media').waitFor();await save(page);
      assert.deepEqual(await storedProject(page),converted.data);
      assert.deepEqual(await exportProject(page),converted.file);
    }
    assert.equal(errors.length,0);
    console.log(version+' preserved its project export and active workspace.');
    assert.deepEqual([...new Set(requests)],[new URL(origin).origin]);
    results.push({version,devices:before.devices.length,cables:before.wires.length,physicalPorts:before.physicalPorts.length,view:before.view,
      stableProjectPagePortIds:true,stableNodePositions:true,exactExportPreserved:true,originalIndexedDbRecordUnchanged:true,workstationPreset:presets,opticalWorkshop:!!converted,theme:before.theme,reduced:true,localProfile:true,alias:true,remoteOrigins:[]});
    await browserContext.close();await stop();server=undefined;
  }
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify({method:'Separate isolated Chrome contexts, existing data and preferences retained when upgrading at the same loopback origin',chrome:browser.version(),results},null,2)+'\n');
  console.log(JSON.stringify(results));
}finally{
  await stop();await browser.close();
}
