import { chromium } from '@playwright/test';
import { mkdir,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';

const url=process.env.PLAY_ROUTE_LAB_URL || 'http://127.0.0.1:4341/';
const out=resolve(process.env.PLAY_ROUTE_LAB_CAPTURE || 'test-results/capture');
const shots=join(out,'screenshots');
const raw=join(out,'raw');
await mkdir(shots,{recursive:true});
await mkdir(raw,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const scenes=[];
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const choose=(page,preset)=>page.getByRole('group',{name:'Motion preset'}).getByRole('button',{name:new RegExp(preset)}).click();
const sleep=(page,ms)=>page.waitForTimeout(ms);
const snap=(page,name)=>page.screenshot({path:join(shots,name+'.png')});
const idle=page=>page.waitForFunction(()=>document.querySelector('.diagram')?.dataset.navigating==='false');
async function scene(name,run) {
 const context=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:raw,size:{width:1440,height:900}}});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const video=page.video();
 try {
  await page.goto(url);
  await page.getByRole('heading',{name:'Motion Design Lab'}).waitFor();
  await run(page);
  if(errors.length) throw new Error(errors.join('\n'));
 } finally { await context.close(); }
 await video.saveAs(join(raw,name+'.webm'));
 scenes.push(name);
}
try {
 await scene('01-premium-selection',async page=>{
  await sleep(page,740);
  await snap(page,'01-premium-dark');
  await button(page,'Replay Feed').click();
  await sleep(page,1500);
  await snap(page,'02-premium-replay');
  await button(page,'Clear selection').click();
  await sleep(page,650);
  await button(page,'Graphics Fill').click();
  await sleep(page,1650);
 });
 await scene('02-viewport-and-engines',async page=>{
  await button(page,'Locate destination').click();
  await idle(page);
  await sleep(page,620);
  await snap(page,'03-locate-destination');
  await button(page,'Fit diagram').click();
  await idle(page);
  await page.getByLabel('UI transitions').selectOption('Motion for React');
  await button(page,'Replay Feed').click();
  await sleep(page,650);
  await button(page,'Locate source').click();
  await idle(page);
  await sleep(page,500);
  await button(page,'Fit diagram').click();
  await idle(page);
  await sleep(page,450);
  await page.getByLabel('Navigation easing').selectOption('Quick');
  await button(page,'Locate destination').click();
  await idle(page);
  await sleep(page,650);
 });
 await scene('03-presets-and-light',async page=>{
  await choose(page,'Technical');
  await sleep(page,850);
  await snap(page,'04-technical-dark');
  await button(page,'Replay Feed').click();
  await choose(page,'Cinematic');
  await sleep(page,1240);
  await snap(page,'05-cinematic-dark');
  await button(page,'Light').click();
  await sleep(page,740);
  await snap(page,'06-cinematic-light');
  await choose(page,'Reduced');
  await sleep(page,850);
  await snap(page,'07-reduced-light');
  await button(page,'Locate source').click();
  await sleep(page,800);
  await button(page,'Fit diagram').click();
  await sleep(page,500);
 });
 await writeFile(join(out,'visual-check.json'),JSON.stringify({browser:browser.version(),url,recordings:scenes},null,2)+'\n');
} finally { await browser.close(); }
