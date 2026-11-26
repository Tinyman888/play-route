import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import assert from 'node:assert/strict';
const [old14,old141,updated,output='test-results/same-origin-master-migration.json']=process.argv.slice(2);
const port=4322, origin='http://127.0.0.1:'+port+'/';
let server;
async function start(script,marker){
  server=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-Port',String(port),'-NoBrowser'],{windowsHide:true,stdio:'ignore'});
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
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
try {
  for(const [version,launcher,marker] of [['M1.4',old14,'PLAY_ROUTE_M14'],['M1.4.1',old141,'PLAY_ROUTE_M141']]){
    const browserContext=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
    const page=await browserContext.newPage();
    page.setDefaultTimeout(12000);
    const requests=[],errors=[];
    page.on('request',request=>requests.push(new URL(request.url()).origin));page.on('pageerror',error=>errors.push(error.message));
    await start(launcher,marker);
    await page.goto(origin);
    await b(page,'Open Control Room sample').click();
    await page.getByRole('button',{name:/Inspect PC CG Main/}).click();
    await b(page,'Edit alias DeckLink 1 · SDI 01 OUT').click();
    await page.getByRole('textbox',{name:'Port alias',exact:true}).fill('Legacy test KEY');
    await b(page,'Save changes').click();
    await b(page,'My Equipment').click();await b(page,'Device Builder').click();
    await page.getByRole('textbox',{name:'Equipment name',exact:true}).fill('Legacy test interface');
    await b(page,'Add individual port').click();await b(page,'Save to My Equipment').click();
    await b(page,'Inspect profile Legacy test interface').waitFor();
    await b(page,'Appearance').click();await page.getByRole('radio',{name:'Light',exact:true}).click();
    await b(page,'Motion & Visual Effects').click();await page.getByRole('radio',{name:'Reduced',exact:true}).check();await b(page,'Close dialog').click();
    const labelSetting=page.getByRole('checkbox',{name:'Cable Labels on Canvas'});
    if(version==='M1.4.1')await labelSetting.uncheck();
    await b(page,'Zoom in').click();await page.waitForTimeout(650);
    await save(page);
    const before=await snapshot(page),address=page.url();
    await page.goto('about:blank');await stop();
    await start(updated,'PLAY_ROUTE_MASTER');
    await page.goto(address);await save(page);
    const after=await snapshot(page);
    assert.deepEqual(after,before);
    assert(before.database.includes('play-route.local.v1'));
    await b(page,'My Equipment').click();await b(page,'Inspect profile Legacy test interface').waitFor();
    await page.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*Legacy test KEY/}).waitFor();
    await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();
    assert.equal(await page.getByRole('radio',{name:'Reduced',exact:true}).isChecked(),true);
    await b(page,'Close dialog').click();
    if(version==='M1.4.1')assert.equal(await labelSetting.isChecked(),false);
    assert.equal(errors.length,0);
    assert.deepEqual([...new Set(requests)],[new URL(origin).origin]);
    results.push({version,devices:before.devices.length,cables:before.wires.length,physicalPorts:before.physicalPorts.length,view:before.view,
      stableProjectPagePortIds:true,stableNodePositions:true,theme:before.theme,reduced:true,localProfile:true,alias:true,remoteOrigins:[]});
    await browserContext.close();await stop();server=undefined;
  }
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify({method:'Separate isolated Chrome contexts, existing data and preferences retained when upgrading at the same loopback origin',chrome:browser.version(),results},null,2)+'\n');
  console.log(JSON.stringify(results));
}finally{
  await stop();await browser.close();
}
