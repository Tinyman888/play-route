import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { chromium } from 'playwright';

const [before,after,fixture,out='test-results/m314-interaction-performance.json']=process.argv.slice(2);
if(!before||!after||!fixture)throw Error('Pass both preview URLs, the rehearsal JSON and output.');
const project=JSON.parse(await readFile(fixture,'utf8'));
const lab=project.pages.find(page=>page.title==='Interaction Refinement');
const workshop=project.pages.find(page=>page.title==='Professional Routing Workshop');
const browser=await chromium.launch({channel:'chrome'});
const cases=[['M3.1.3 post-hotfix',before],['M3.1.4',after]];
const rounds=6;
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const stage=page=>page.locator('.canvas-stage');
const ready=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const wireCount=(page,count)=>page.waitForFunction(count=>document.querySelectorAll('[data-wire-id]').length===count,count);
const measure=async run=>{const time=performance.now();await run();return performance.now()-time;};
const summarise=values=>{
  const ordered=values.slice().sort((a,b)=>a-b);
  const at=p=>Number(ordered[Math.ceil(p*ordered.length)-1].toFixed(2));
  return {n:ordered.length,p50Ms:at(.5),p95Ms:at(.95),worstMs:at(1)};
};
async function importPage(page,url,diagram){
  await page.goto(url);
  await page.getByLabel('Import project file').setInputFiles({name:'workshop.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...project,pages:[diagram]}))});
  await wireCount(page,diagram.cables.length);
  await b(page,'Fit diagram').click();await ready(page);
}
async function center(locator){
  const result=await locator.boundingBox();
  assert(result);
  return {x:result.x+result.width/2,y:result.y+result.height/2};
}
async function setFrames(page){
  await page.evaluate(()=>{
    window.benchFrames=[];let previous;
    function frame(now){
      if(previous!==undefined)window.benchFrames.push(now-previous);
      previous=now;window.benchFrame=requestAnimationFrame(frame);
    }
    window.benchFrame=requestAnimationFrame(frame);
  });
}
async function frames(page){
  return page.evaluate(()=>{cancelAnimationFrame(window.benchFrame);return window.benchFrames;});
}
const data=[];
try{
  for(const [version,url] of cases){
    const context=await browser.newContext({viewport:{width:1760,height:1080}});
    const page=await context.newPage(),updated=url===after;
    page.setDefaultTimeout(10000);
    const samples={openIdentity:[],editAndCommit:[],previewFrameIntervals:[],connectionCommit:[],directionCommit:[],directionVisualDuration:[],
      libraryFrameIntervals:[],libraryDropCommit:[],adapterIndicatorToggle:[]};
    await importPage(page,url,lab);
    for(let round=0;round<=rounds;round++){
      const add=(name,value)=>{if(round)samples[name].push(...(Array.isArray(value)?value:[value]));};
      const origin=b(page,'LAB-SRC HDMI OUT'),end=b(page,'LAB-ALT HDMI IN');
      const a=await center(origin),t=await center(end);
      if(updated){await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+12,a.y);}
      else {await origin.click();await page.mouse.move(a.x+12,a.y);}
      await stage(page).locator('.draft-wire').waitFor({state:'attached'});
      await setFrames(page);await page.mouse.move(t.x,t.y,{steps:18});add('previewFrameIntervals',await frames(page));
      add('connectionCommit',await measure(async()=>{
        if(updated)await page.mouse.up();
        else await end.click();
        await wireCount(page,3);
      }));
      await b(page,'Undo').click();await wireCount(page,2);
      await b(page,'Inspect Interaction graphics LAB-CG').press('Enter');
      const dialog=page.getByRole('dialog',{name:'Edit device identity',exact:true});
      add('openIdentity',await measure(async()=>{await b(page,'Edit identity').click();await dialog.waitFor();}));
      add('editAndCommit',await measure(async()=>{
        await dialog.getByLabel('Device name').fill('Interaction graphics rehearsal '+round);
        await b(page,'Save changes').click();await dialog.waitFor({state:'hidden'});
      }));
      await b(page,'Undo').click();

      const dir=role=>page.getByRole('button',{name:new RegExp('^Change direction for LAB-CG .*SDI 02 '+role+'$')});
      const from=round%2?'IN':'OUT',to=round%2?'OUT':'IN';
      if(updated)await page.waitForFunction(()=>!document.querySelector('[data-node-transition]'));
      if(updated)await page.evaluate(()=>{
        const node=[...document.querySelectorAll('.device-card')].find(item=>item.querySelector('button[aria-label$="LAB-CG"]'));
        window.benchTransition=[];
        const watcher=new MutationObserver(events=>events.filter(event=>event.attributeName==='data-node-transition').forEach(()=>window.benchTransition.push(performance.now())));
        watcher.observe(node,{attributes:true});
        window.benchTransitionWatcher=watcher;
      });
      add('directionCommit',await measure(async()=>{await dir(from).press('Enter');await dir(to).waitFor();}));
      if(updated){
        await page.waitForFunction(()=>window.benchTransition.length>=2);
        add('directionVisualDuration',await page.evaluate(()=>{
          window.benchTransitionWatcher.disconnect();
          return window.benchTransition.at(-1)-window.benchTransition[0];
        }));
      }
    }

    await page.goto(url);await b(page,'New project').click();
    await page.getByLabel('Find equipment').fill('ATEM 2 M/E Constellation HD');
    for(let round=0;round<=rounds;round++){
      const origin=await center(b(page,'Inspect profile ATEM 2 M/E Constellation HD'));
      const box=await stage(page).boundingBox(),x=box.x+390,y=box.y+220;
      await page.mouse.move(origin.x,origin.y);await page.mouse.down();await page.mouse.move(box.x+20,y,{steps:4});
      await setFrames(page);await page.mouse.move(x,y,{steps:15});
      const observed=await frames(page);
      const delay=await measure(async()=>{await page.mouse.up();await page.locator('.device-card').waitFor();});
      if(round){samples.libraryFrameIntervals.push(...observed);samples.libraryDropCommit.push(delay);}
      await b(page,'Undo').click();await page.locator('.device-card').waitFor({state:'detached'});
    }

    await importPage(page,url,workshop);
    await b(page,'Settings').click();await b(page,'Canvas & Interaction').click();
    const indicator=page.getByLabel('Show Adapter Indicators');
    for(let round=0;round<=rounds;round++){
      const checked=round%2===1;
      const delay=await measure(async()=>{
        await indicator.setChecked(checked);
        await page.waitForFunction(enabled=>document.querySelectorAll('[data-adapter-indicator]').length===(enabled?4:0),checked);
      });
      if(round)samples.adapterIndicatorToggle.push(delay);
    }
    const results=Object.fromEntries(Object.entries(samples).map(([name,values])=>[name,values.length?summarise(values):null]));
    console.log(JSON.stringify({version,results}));
    data.push({version,url,samples,results});
    await context.close();
  }
  await mkdir(dirname(resolve(out)),{recursive:true});
  await writeFile(out,JSON.stringify({browser:browser.version(),rounds,method:'One excluded warmup, six real browser gestures per action. Baseline click-to-connect compared with new pointer drag. rAF intervals collected while moving, action times include Playwright overhead. System motion allowed.',data},null,2)+'\n');
}finally{await browser.close();}
