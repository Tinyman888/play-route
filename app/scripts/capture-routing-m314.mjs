import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { chromium } from 'playwright';

const [before,after,fixture,output='test-results/m314-visual']=process.argv.slice(2);
if(!before||!after||!fixture)throw Error('Pass both preview URLs, the routing fixture and output directory.');
const dir=resolve(output);
const pictures=join(dir,'screenshots'),recordings=join(dir,'recordings'),raw=join(dir,'.raw');
await Promise.all([pictures,recordings,raw].map(path=>mkdir(path,{recursive:true})));
const browser=await chromium.launch({channel:'chrome'});
const viewport={width:1760,height:1080};
const filter=process.env.PLAY_ROUTE_CAPTURE_MATCH;
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const stage=page=>page.locator('.canvas-stage');
const wire=page=>page.locator('[data-hit-wire]');
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const pause=(page,ms=500)=>page.waitForTimeout(ms);
const fit=async page=>{await b(page,'Fit diagram').click();await idle(page);};
const shot=async(page,name)=>page.screenshot({path:join(pictures,name+'.png')});
const diagramShot=async(page,name)=>stage(page).screenshot({path:join(pictures,name+'.png')});
const port=(page,name)=>b(page,name);
const node=page=>page.locator('.device-card').filter({has:b(page,'Inspect Interaction graphics LAB-CG')});
const imported=JSON.parse(await readFile(fixture,'utf8'));
const logs=[];
async function count(page,n){
  await page.waitForFunction(n=>document.querySelectorAll('[data-hit-wire]').length===n,n);
}
async function openFixture(page,url,title){
  await page.goto(url);
  await page.getByLabel('Import project file').setInputFiles(fixture);
  await stage(page).waitFor();
  if(title!==imported.pages[0].title)await b(page,title).click();
  await count(page,imported.pages.find(item=>item.title===title).cables.length);
  await fit(page);
  const toast=b(page,'Dismiss message');if(await toast.count())await toast.click();
}
async function lab(page){
  await b(page,'Open Arena Signal Rehearsal').click();
  await b(page,'Interaction Refinement').click();
  await count(page,2);await fit(page);
}
async function point(locator){
  const rect=await locator.boundingBox();
  assert(rect,'No bounds for '+locator);
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
}
async function drag(page,from,to,onHover){
  const a=await point(from);
  await page.mouse.move(a.x,a.y);await page.mouse.down();
  await page.mouse.move(a.x+8,a.y+2,{steps:3});
  const b=await point(to);
  await page.mouse.move((a.x+b.x)/2,(a.y+b.y)/2,{steps:9});
  if(onHover)await onHover('midway');
  await page.mouse.move(b.x,b.y,{steps:10});
  if(onHover)await onHover('target');
  await page.mouse.up();
}
async function record(name,run){
  if(filter&&!name.startsWith(filter))return;
  const context=await browser.newContext({viewport,recordVideo:{dir:raw,size:{width:1600,height:982}}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(10000);
  page.on('pageerror',error=>errors.push(error.message));
  try{await page.goto(after);await run(page);await pause(page,750);assert.deepEqual(errors,[]);}
  finally{await context.close();}
  await page.video().saveAs(join(recordings,name+'.webm'));
  logs.push({recording:name,errors});console.log('Recorded '+name);
}
const graph=page=>page.locator('[data-wire-id]').evaluateAll(elements=>elements.map(el=>({id:el.dataset.wireId,d:el.getAttribute('d'),
  hit:el.nextElementSibling.getAttribute('d'),status:el.closest('[data-route-state]').dataset.routeState})));
const targetSource='LAB-SRC HDMI OUT',targetInput='LAB-ALT HDMI IN';

try{
  await record('01-complex-topology-before-after',async page=>{
    for(const [label,url] of [['before',before],['after',after]]){
      await openFixture(page,url,'Professional Routing Workshop');
      await diagramShot(page,'01-complex-'+label);
      const routes=await graph(page);
      assert(routes.every(route=>route.d===route.hit));logs.push({visual:label,routes});
      await pause(page,1700);
    }
    assert.deepEqual(logs[0].routes.map(x=>x.id),logs[1].routes.map(x=>x.id));
  });

  if(!filter||filter==='screenshots'){
    const context=await browser.newContext({viewport});const page=await context.newPage();
    try{
      for(const [label,url] of [['before',before],['after',after]]){
        await openFixture(page,url,'Independent lane pair');await diagramShot(page,'02-parallel-'+label);
        await openFixture(page,url,'Dense switcher breakout and shared rack corridor');await diagramShot(page,'03-breakout-corridor-'+label);
        await openFixture(page,url,'Blocked port escape');await wire(page).first().press('Enter');await shot(page,'04-conflict-'+label);
      }
      await openFixture(page,after,'Independent lane pair');
      await wire(page).first().press('Enter');await shot(page,'05-perpendicular-crossing');
      await openFixture(page,after,'Professional Routing Workshop');
      await diagramShot(page,'06-professional-routing-workshop');
    }finally{await context.close();}
  }

  await record('02-adding-and-reconnecting',async page=>{
    await lab(page);
    await drag(page,port(page,targetSource),port(page,targetInput));
    await count(page,3);await pause(page,820);
    const stable=await graph(page);
    const selected=page.locator('.wire-selected [data-wire-id]');
    const selectedId=await selected.getAttribute('data-wire-id');
    const handle=page.getByRole('button',{name:/Drag.*destination/i});
    await drag(page,handle,port(page,'LAB-REPATCH HDMI IN'),async phase=>{if(phase==='target')await pause(page,500);});
    await count(page,3);
    const after=await graph(page);
    assert.equal(await selected.getAttribute('data-wire-id'),selectedId);
    assert.notEqual(after.at(-1).d,stable.at(-1).d);
    assert.deepEqual(after.slice(0,2),stable.slice(0,2));
    await shot(page,'07-reconnected-and-other-cables-stable');
  });

  await record('03-moving-devices',async page=>{
    await openFixture(page,after,'Independent lane pair');
    const start=await graph(page);
    const a=await point(b(page,'Inspect Camera A Camera A'));
    await page.mouse.move(a.x,a.y);await page.mouse.down();
    await page.mouse.move(a.x+36,a.y+49,{steps:24});await pause(page,530);await page.mouse.up();
    const end=await graph(page);
    assert.notEqual(start[0].d,end[0].d);assert.equal(start[1].d,end[1].d);
    await shot(page,'08-local-move-preserves-other-lane');
  });

  await record('04-drag-from-output-and-input',async page=>{
    await lab(page);
    await drag(page,port(page,targetSource),port(page,targetInput),async phase=>{
      if(phase==='midway'){await stage(page).locator('.draft-wire').waitFor();await shot(page,'09-cable-drag-preview');}
      else {
        assert.equal(await port(page,targetInput).locator('..').getAttribute('data-port-status'),'available');
        await shot(page,'10-compatible-target-highlight');
      }
      await pause(page,500);
    });
    await count(page,3);
    await b(page,'Undo').click();await count(page,2);await pause(page,600);
    await drag(page,port(page,targetInput),port(page,targetSource),async()=>pause(page,500));
    await count(page,3);
    const download=page.waitForEvent('download');
    await b(page,'Download project JSON').click();
    const project=JSON.parse(await readFile(await (await download).path(),'utf8'));
    const diagram=project.pages.find(item=>item.title==='Interaction Refinement'),cable=diagram.cables.at(-1);
    assert.equal(diagram.devices.find(item=>item.id===cable.from.deviceId).code,'LAB-SRC');
    assert.equal(diagram.devices.find(item=>item.id===cable.to.deviceId).code,'LAB-ALT');
  });

  await record('05-decklink-direction',async page=>{
    await lab(page);
    const out=page.getByRole('button',{name:/^Change direction for LAB-CG .*SDI 02 OUT$/});
    const input=page.getByRole('button',{name:/^Change direction for LAB-CG .*SDI 02 IN$/});
    await out.click();
    await input.waitFor();
    await pause(page,650);
    await input.click();await out.waitFor();await pause(page,290);
    await shot(page,'11-decklink-inline-controls');
  });

  await record('06-full-compact-connected',async page=>{
    await lab(page);await b(page,'Inspect Interaction graphics LAB-CG').press('Enter');
    const panel=page.getByRole('complementary',{name:'Inspector panel'});
    for(const display of ['Compact','Connected','Full']){
      await panel.getByRole('button',{name:display,exact:true}).click();
      assert.equal(await node(page).getAttribute('data-display-mode'),display.toLowerCase());
      await pause(page,590);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await panel.getByRole('button',{name:'Compact',exact:true}).click();
    assert.equal(await node(page).getAttribute('data-node-transition'),null);
  });

  await record('07-library-lift-and-placement',async page=>{
    await b(page,'New project').click();
    await page.getByLabel('Find equipment').fill('ATEM 2 M/E Constellation HD');
    const a=await point(b(page,'Inspect profile ATEM 2 M/E Constellation HD'));
    const bounds=await stage(page).boundingBox(),x=bounds.x+410,y=bounds.y+210;
    await page.mouse.move(a.x,a.y);await page.mouse.down();
    await page.mouse.move(x,y,{steps:22});await page.mouse.move(x,y);
    await page.locator('.library-drag-ghost').waitFor();await shot(page,'12-library-drag-ghost');
    await pause(page,600);await page.mouse.up();
    await page.locator('.device-card').waitFor();
    assert.equal(await page.locator('.library-drag-ghost').count(),0);
    await pause(page,520);await shot(page,'13-library-placed');
  });

  await record('08-safe-text-selection',async page=>{
    await lab(page);await b(page,'Inspect Interaction graphics LAB-CG').press('Enter');
    await b(page,'Edit identity').click();
    const dialog=page.getByRole('dialog',{name:'Edit device identity',exact:true});
    const field=dialog.getByLabel('Device name'),bounds=await field.boundingBox();
    await page.mouse.move(bounds.x+40,bounds.y+bounds.height/2);
    await page.mouse.down();await page.mouse.move(24,102,{steps:18});await page.mouse.up();
    await dialog.waitFor();await shot(page,'14-text-selection-outside-stays-open');
    await pause(page,600);
    await field.fill('Interaction graphics revised');await page.keyboard.press('Escape');
    await b(page,'Keep editing').click();assert.equal(await field.inputValue(),'Interaction graphics revised');
    await b(page,'Save changes').click();await dialog.waitFor({state:'hidden'});
  });

  await record('09-adaptive-and-manual-sizing',async page=>{
    await lab(page);
    await b(page,'Inspect Interaction graphics LAB-CG').press('Enter');
    const widthControl=node(page).getByRole('button',{name:'Resize width · LAB-CG',exact:true});
    await shot(page,'15-adaptive-source-and-destination-columns');
    const width=()=>node(page).evaluate(element=>parseFloat(element.style.width));
    async function resize(dx){
      const at=await point(widthControl);
      await page.mouse.move(at.x,at.y);await page.mouse.down();
      await page.mouse.move(at.x+dx,at.y,{steps:15});await page.mouse.up();await pause(page,330);
    }
    const original=await width();
    await resize(-108);assert(await width()<original);await shot(page,'16-narrow-node');
    await resize(160);assert(await width()>original);await shot(page,'17-wide-node');
    await b(page,'Settings').click();await page.getByLabel('Font size').selectOption('Large');
    await b(page,'Close dialog').click();await pause(page,380);await shot(page,'18-large-font-layout');
  });
  await writeFile(join(dir,'visual-checks'+(filter?'-'+filter:'')+'.json'),JSON.stringify({browser:browser.version(),logs},null,2)+'\n');
}finally{await browser.close();}
