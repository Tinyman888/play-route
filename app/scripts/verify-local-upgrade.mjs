import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const baseline=resolve(process.argv[2]);
const upgraded=resolve(process.argv[3]);
const output=resolve(process.argv[4]||'test-results/same-origin-migration.json');
const mode=process.argv[5]||'m1';
const fromM14=mode==='m141';
const port=4322;
const origin='http://127.0.0.1:'+port+'/';
async function start(script,marker){
  const proc=spawn('powershell.exe',['-NoLogo','-NoProfile','-ExecutionPolicy','Bypass','-File',script,'-Port',String(port),'-NoBrowser'],{windowsHide:true,stdio:'ignore'});
  for(let index=0;index<45;index++){
    try{const response=await fetch(origin+'__play-route-local');if(await response.text()===marker) return proc;}catch{}
    await setTimeout(100);
  }
  proc.kill();
  throw new Error('Local PowerShell preview failed to start on '+port);
}
async function stop(proc){
  if(proc.exitCode!==null)return;
  const finished=new Promise(resolve=>proc.once('exit',resolve));
  proc.kill();
  await finished;
}
const browser=await chromium.launch({channel:'chrome',headless:true});
let server;
try{
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage();
  const beforeRequests=[],afterRequests=[];
  let upgradedPhase=false;
  page.on('request',req=>(upgradedPhase?afterRequests:beforeRequests).push(new URL(req.url()).origin));
  server=await start(baseline,fromM14?'PLAY_ROUTE_M14':mode==='m14'?'PLAY_ROUTE_M1_UPGRADE':'PLAY_ROUTE_M1');
  await page.goto(origin);
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  if(mode==='m14'||fromM14) {
    await click('Open Control Room sample');
    await page.getByRole('button',{name:/Inspect PC CG Main/}).click();
    await click('Edit alias DeckLink 1 · SDI 01 OUT');
    await page.getByRole('textbox',{name:'Port alias',exact:true}).fill('Legacy KEY alias');
    await click('Save changes');
    if(fromM14) await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).uncheck();
    await click('My Equipment');await click('Device Builder');
    await page.getByRole('textbox',{name:'Equipment name',exact:true}).fill('Saved M1.3 Test Interface');
    await click('Add individual port');await click('Save to My Equipment');
    await page.getByRole('button',{name:'Inspect profile Saved M1.3 Test Interface',exact:true}).waitFor();
    await page.getByRole('button',{name:'Appearance'}).click();
    await page.getByRole('radio',{name:'Light',exact:true}).click();
  }else await page.getByRole('button',{name:/Open sample/}).click();
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const originalUrl=page.url();
  const snapshot=()=>page.evaluate(()=>({
    project:document.querySelector('[data-project-id]').getAttribute('data-project-id'),
    page:document.querySelector('[data-current-page]').getAttribute('data-current-page'),
    devices:[...document.querySelectorAll('[data-device-id]')].map(el=>[el.dataset.deviceId,el.dataset.worldX,el.dataset.worldY]),
    wires:[...document.querySelectorAll('[data-wire-id]')].map(el=>el.dataset.wireId),
    view:document.querySelector('.canvas-stage').getAttribute('data-zoom')+'@'+document.querySelector('.canvas-stage').getAttribute('data-view-x')+','+document.querySelector('.canvas-stage').getAttribute('data-view-y'),
  }));
  const before=await snapshot();
  await page.goto('about:blank');
  await stop(server);server=undefined;
  server=await start(upgraded,fromM14?'PLAY_ROUTE_M141':mode==='m14'?'PLAY_ROUTE_M14':'PLAY_ROUTE_M1_UPGRADE');
  upgradedPhase=true;
  await page.goto(originalUrl);
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const after=await snapshot();
  if(JSON.stringify(before)!==JSON.stringify(after)) throw new Error('The in-place project changed during migration.');
  let alias=false,personalProfile=false,theme='';
  if(mode==='m14'||fromM14){
    await click('My Equipment');
    await page.getByRole('button',{name:'Inspect profile Saved M1.3 Test Interface',exact:true}).waitFor();
    personalProfile=true;
    const mapping=page.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*Legacy KEY alias/});
    await mapping.waitFor();
    alias=true;
    theme=await page.evaluate(()=>document.documentElement.dataset.theme??'system');
    if(theme!=='light')throw new Error('Theme preference did not survive the upgrade.');
    if(fromM14&&await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).isChecked()) throw new Error('The cable caption visibility preference did not migrate.');
  }
  const remote=[...beforeRequests,...afterRequests].filter(url=>url!==new URL(origin).origin);
  if(remote.length) throw new Error('Preview contacted remote origin '+remote[0]);
  await mkdir(resolve(output,'..'),{recursive:true});
  await writeFile(output,JSON.stringify({accepted:true,method:(fromM14?'M1.4':mode==='m14'?'M1.3':'Original M1')+' launcher -> saved indexed browser project -> upgraded launcher on identical loopback origin -> exact ID/position comparison',devices:after.devices.length,cables:after.wires.length,viewPreserved:before.view===after.view,alias,personalProfile,theme,remoteOrigins:remote,browser:browser.version()},null,2));
}finally{if(server)await stop(server);await browser.close();}
