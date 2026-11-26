import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';

const baseline=resolve(process.argv[2]);
const upgraded=resolve(process.argv[3]);
const output=resolve(process.argv[4]||'test-results/same-origin-migration.json');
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
  server=await start(baseline,'PLAY_ROUTE_M1');
  await page.goto(origin);
  await page.getByRole('button',{name:/Open sample/}).click();
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const originalUrl=page.url();
  const snapshot=()=>page.evaluate(()=>({
    project:document.querySelector('[data-project-id]').getAttribute('data-project-id'),
    page:document.querySelector('[data-current-page]').getAttribute('data-current-page'),
    devices:[...document.querySelectorAll('[data-device-id]')].map(el=>[el.dataset.deviceId,el.dataset.worldX,el.dataset.worldY]),
    wires:[...document.querySelectorAll('[data-wire-id]')].map(el=>el.dataset.wireId),
  }));
  const before=await snapshot();
  await page.goto('about:blank');
  await stop(server);server=undefined;
  server=await start(upgraded,'PLAY_ROUTE_M1_UPGRADE');
  upgradedPhase=true;
  await page.goto(originalUrl);
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const after=await snapshot();
  if(JSON.stringify(before)!==JSON.stringify(after)) throw new Error('The in-place v2 project changed during migration.');
  const remote=[...beforeRequests,...afterRequests].filter(url=>url!==new URL(origin).origin);
  if(remote.length) throw new Error('Preview contacted remote origin '+remote[0]);
  await mkdir(resolve(output,'..'),{recursive:true});
  await writeFile(output,JSON.stringify({accepted:true,method:'Original M1 launcher -> saved indexed browser project -> upgraded launcher on identical loopback origin -> exact ID/position comparison',devices:after.devices.length,cables:after.wires.length,remoteOrigins:remote,browser:browser.version()},null,2));
}finally{if(server)await stop(server);await browser.close();}
