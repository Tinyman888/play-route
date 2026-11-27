import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { chromium } from 'playwright';

const [url='http://127.0.0.1:4317/',output='test-results/m314-smoke.json']=process.argv.slice(2);
assert.equal(await (await fetch(new URL('__play-route-local',url))).text(),'PLAY_ROUTE_M314');
const browser=await chromium.launch({channel:'chrome'});
const context=await browser.newContext({viewport:{width:1760,height:1080}});
const page=await context.newPage(),errors=[],origins=new Set();
page.setDefaultTimeout(10000);
page.on('pageerror',error=>errors.push(error.message));
page.on('request',request=>origins.add(new URL(request.url()).origin));
const button=name=>page.getByRole('button',{name,exact:true});
const count=(selector,n)=>page.waitForFunction(({selector,n})=>document.querySelectorAll(selector).length===n,{selector,n});
const roleButton=role=>page.getByRole('button',{name:new RegExp('^Change direction for LAB-CG .*SDI 02 '+role+'$')});
async function center(locator){
  const b=await locator.boundingBox();
  assert(b);
  return {x:b.x+b.width/2,y:b.y+b.height/2};
}
try{
  await page.goto(url);
  await button('Open Arena Signal Rehearsal').click();
  await button('Professional Routing Workshop').click();
  await count('[data-route-state=routed]',31);
  await count('[data-route-state=blocked]',0);
  await button('Fit diagram').click();
  await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
  await count('[data-adapter-indicator]',4);
  assert(await page.locator('[data-wire-id]').evaluateAll(paths=>paths.every(path=>path.getAttribute('d')===path.nextElementSibling.getAttribute('d'))));
  await button('Interaction Refinement').click();
  await count('[data-wire-id]',2);
  await button('Fit diagram').click();
  await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
  const a=await center(button('LAB-ALT HDMI IN')),b=await center(button('LAB-SRC HDMI OUT'));
  await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:16});await page.mouse.up();
  await count('[data-wire-id]',3);
  await roleButton('OUT').click();await roleButton('IN').waitFor();
  await button('Undo').click();await roleButton('OUT').waitFor();await count('[data-wire-id]',3);
  await button('Undo').click();await count('[data-wire-id]',2);
  const database=await page.evaluate(async()=>await indexedDB.databases());
  assert(database.some(item=>item.name==='play-route.local.v1'));
  assert.deepEqual([...origins],[new URL(url).origin]);
  assert.deepEqual(errors,[]);
  const report={marker:'PLAY_ROUTE_M314',origin:new URL(url).origin,chrome:browser.version(),isolatedContext:true,
    professionalWorkshop:{devices:21,routed:31,blocked:0,adapters:4,matchingVisualAndHitPaths:true},
    reverseDrag:true,inlinePortDirection:true,undoDirection:true,undoCable:true,storageName:'play-route.local.v1',pageErrors:errors};
  await mkdir(dirname(resolve(output)),{recursive:true});
  await writeFile(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}finally{await browser.close();}
