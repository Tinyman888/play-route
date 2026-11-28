import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const [baseline,release,output,mode]=process.argv.slice(2);
const spectrumOnly=mode==='--spectrum-only';
const versions=spectrumOnly?['M3.1.5','M3.1.5.1']:['M3.1.4','M3.1.4.1'];
const browser=await chromium.launch({channel:'chrome'});
const timings=[];
const b=(page,name)=>page.getByRole('button',{name,exact:true});
function stats(values){
  values.sort((a,b)=>a-b);
  const at=p=>+(values[Math.ceil(values.length*p)-1]??0).toFixed(2);
  return {samples:values.length,p50:at(.5),p95:at(.95),worst:at(1)};
}
const paint=page=>page.evaluate(()=>new Promise(resolve=>{
  const intervals=[];
  let previous;
  function sample(now){
    if(previous!==undefined)intervals.push(now-previous);
    previous=now;
    if(intervals.length>=48)resolve(intervals);else requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}));
try{
  for(const [version,url] of [[versions[0],baseline],[versions[1],release]]){
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await context.newPage();await page.goto(url);
    await b(page,'Open Arena Signal Rehearsal').click();await b(page,'Routing Exercises').click();
    for(const route of ['routed','blocked']){
      await page.locator('[data-route-state='+route+'] [data-hit-wire]').first().press('Enter');
      await b(page,'Fit Connection').click();
      await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
      for(const style of spectrumOnly?['spectrum']:version==='M3.1.4'?['original']:['spectrum','original','aurora']){
        if(version!=='M3.1.4'){
          await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();
          await page.getByLabel('Pulse style').selectOption(style);await b(page,'Close dialog').click();
        }
        if(spectrumOnly||version==='M3.1.4.1'){
          const layer=await page.locator('.wire-motion-layer').boundingBox();
          const stage=await page.locator('.canvas-stage').boundingBox();
          assert.equal(layer?.width,stage?.width);
          assert.equal(layer?.height,stage?.height);
        }
        await paint(page);
        const rounds=[];
        for(let i=0;i<3;i++)rounds.push(...await paint(page));
        const active=await page.locator('.canvas-stage [data-wire-flow-path][data-paused=false]').count();
        if(spectrumOnly)assert.equal(active,1);
        timings.push({version,route,style,active,frames:stats(rounds)});
      }
    }
    if(spectrumOnly){await context.close();continue;}
    await b(page,'Interaction Refinement').click();
    await b(page,'Inspect Interaction graphics LAB-CG').press('Enter');
    const input=[];
    for(const display of ['Compact','Full','Connected','Full','Compact','Full']){
      const before=performance.now();
      await b(page,display).click();
      await page.locator('.device-selected[data-display-mode='+display.toLowerCase()+']').waitFor();
      input.push(performance.now()-before);
      await page.waitForTimeout(280);
    }
    timings.push({version,interaction:'Node display-mode change input-to-DOM',result:stats(input)});
    await context.close();
  }
  await writeFile(output,JSON.stringify({browser:browser.version(),method:'Equivalent workshop exercise. One excluded warmup and three 48-frame samples per route and style, at a fitted viewport. Node input times include Playwright overhead.',timings},null,2)+'\n');
  console.log(JSON.stringify(timings));
}finally{await browser.close();}
