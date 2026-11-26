import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';

const url=process.env.PLAY_ROUTE_TEST_URL || 'http://127.0.0.1:4317';
const out=resolve(process.env.PLAY_ROUTE_SCREENSHOT_DIR || 'test-results/m141-visual');
const raw=resolve(process.env.PLAY_ROUTE_VIDEO_DIR || join(out,'raw'));
const viewport={width:1700,height:1050};
await mkdir(out,{recursive:true});
await mkdir(raw,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const results=[];
const button=(where,name)=>where.getByRole('button',{name,exact:true});
const click=(where,name)=>button(where,name).click();
const inspector=page=>page.getByRole('complementary',{name:'Inspector panel'});
const card=(page,code)=>page.locator('.device-card').filter({has:page.getByRole('button',{name:new RegExp('^Inspect .+ '+code+'$')})});
const canvas=page=>page.getByRole('region',{name:'Diagram canvas'});
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const saved=page=>page.getByText('Saved locally',{exact:true}).waitFor();
const snap=(page,name)=>page.screenshot({path:join(out,name+'.png')});
const wait=(page,ms=300)=>page.waitForTimeout(ms);
const worldWidth=node=>node.evaluate(el=>parseFloat(el.style.width));
const mapKey=(page,pattern=/Source: PC CG Main.*SDI 01 OUT/)=>card(page,'ATEM').locator('.node-mapping').getByRole('button',{name:pattern});

async function scene(name,run,options={}) {
  const context=await browser.newContext({viewport:options.viewport||viewport,colorScheme:options.light?'light':'dark',
    recordVideo:options.video ? {dir:raw,size:{width:1440,height:890}} : undefined});
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const video=page.video();
  let detail;
  try {
    await page.goto(url);
    detail=await run(page);
    if (errors.length) throw new Error(errors.join('\n'));
  } finally {
    await context.close();
  }
  if (video) await video.saveAs(join(raw,name+'.webm'));
  results.push({scene:name,...detail});
}

async function widthDrag(page,node,delta,axis='width') {
  const handle=node.locator('[data-resize-axis="'+axis+'"]');
  await handle.scrollIntoViewIfNeeded();
  const hit=await handle.boundingBox();
  const x=hit.x+hit.width/2,y=hit.y+hit.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  for (let step=1;step<=20;step++) {
    await page.mouse.move(x+delta*step/20,y);
    await wait(page,28);
  }
  await page.mouse.up();
  await saved(page);
}

function stressProject() {
  const devices=Array.from({length:200},(_,index)=>({
    id:'bench-'+index,templateId:'measure-local',name:'Production Station '+String(index+1).padStart(3,'0'),category:'Computer',code:'BENCH-'+index,
    at:{x:(index%16)*420,y:Math.floor(index/16)*300},
    ports:Array.from({length:8},(_,port)=>({id:'port-'+index+'-'+port,label:(port<4?'IN ':'OUT ')+(port%4+1),
      role:port<4?'input':'output',side:port<4?'left':'right',order:port%4,connector:'HDMI',capabilities:['hdmi'],capacity:1})),
  }));
  const cables=devices.flatMap((device,index)=>index%2?[]:Array.from({length:4},(_,port)=>({
    id:'bench-cable-'+index+'-'+port,from:{deviceId:device.id,portId:device.ports[port+4].id},
    to:{deviceId:devices[index+1].id,portId:devices[index+1].ports[port].id},signal:'hdmi',
  })));
  return {schemaVersion:2,id:'m141-visual-stress',title:'Production Plan · 200 devices',revision:0,pages:[{id:'page',title:'Production',devices,cables}]};
}

try {
  await scene('01-resize-while-connected',async page=>{
    await click(page,'Open Esports Lab sample');
    const node=card(page,'CG-MAIN'), setting=inspector(page);
    await button(node,'Inspect PC CG Main CG-MAIN').press('Enter');
    await click(setting,'Edit identity');
    const name='Main Graphics Workstation for International Broadcast and Replay Distribution';
    await page.getByRole('textbox',{name:'Device name'}).fill(name);
    await click(page,'Save changes');
    await button(node,'Edit Signal Label · CG-MAIN · DeckLink 1 · SDI 01 OUT').press('Enter');
    const field=page.getByRole('textbox',{name:'Signal Label',exact:true});
    await field.fill('PRIMARY FILL FOR INTERNATIONAL PROGRAM AND REMOTE BROADCAST OPERATIONS');
    await field.press('Enter');
    await mapKey(page,/Source: Main Graphics Workstation.*SDI 01 OUT/).click();
    await idle(page);
    await wait(page,420);
    const initial=await worldWidth(node);
    await snap(page,'02-sebelum-resize');
    await widthDrag(page,node,105);
    const resized=await worldWidth(node);
    if (resized<=initial+40) throw new Error('Resize did not grow the selected node.');
    const pulse=page.locator('.wire-motion-layer [data-wire-flow-path]');
    if (await pulse.count()!==1) throw new Error('Cable selection was not preserved.');
    await snap(page,'03-sesudah-resize');
    await wait(page,850);
    return {initialWorldWidth:initial,resizedWorldWidth:resized,cableSelectionPreserved:true};
  },{video:true});

  await scene('02-selection-and-flow',async page=>{
    await click(page,'Open Esports Lab sample');
    await click(page,'Motion & Visual Effects');
    await page.getByRole('radio',{name:'Enhanced',exact:true}).check();
    await page.getByRole('checkbox',{name:'Focus Mode',exact:true}).check();
    await click(page,'Close dialog');
    await mapKey(page).click();
    await idle(page);
    const dot=page.locator('[data-wire-flow-path]');
    await dot.waitFor({state:'attached'});
    await wait(page,680);
    await dot.evaluate(el=>{
      for (const layer of el.parentElement.children) {
        const flight=layer.getAnimations()[0];
        flight.pause();
        flight.currentTime=Number(flight.effect.getTiming().duration)*.43;
      }
    });
    await snap(page,'04-sinyal-terpilih');
    await dot.evaluate(el=>{for(const layer of el.parentElement.children)layer.getAnimations()[0].play();});
    await wait(page,2400);
    await click(page,'Motion & Visual Effects');
    await page.getByRole('radio',{name:'Reduced',exact:true}).check();
    await click(page,'Close dialog');
    if(await dot.count() || await page.locator('.endpoint-lit').count()!==2) throw new Error('Reduced Motion state is incorrect.');
    await snap(page,'05-reduced-motion');
    await wait(page,1000);
    return {reducedRetainsEndpointHighlight:true};
  },{video:true});

  await scene('03-pan-zoom-locate',async page=>{
    await click(page,'Open Esports Lab sample');
    await wait(page,400);
    const box=await canvas(page).boundingBox();
    await page.mouse.move(box.x+24,box.y+25);
    await page.mouse.down({button:'middle'});
    await page.mouse.move(box.x+205,box.y+105,{steps:25});
    await page.mouse.up({button:'middle'});
    await wait(page,380);
    await page.mouse.move(box.x+box.width*.5,box.y+box.height*.46);
    await page.mouse.wheel(0,-360);
    await wait(page,440);
    await click(page,'Fit diagram');
    await idle(page);
    await mapKey(page).click();
    await idle(page);
    await snap(page,'06-click-to-locate');
    await wait(page,1100);
    return {actions:['middle-button pan','wheel zoom','Fit diagram','Click to Locate']};
  },{video:true,light:true});

  await scene('full-hardware',async page=>{
    const verified=[];
    for(const [model,code,count,image] of [
      ['ATEM 2 M/E Constellation HD','ATEM',42,'07-atem-2me-full'],
      ['ATEM 4 M/E Constellation 4K','ATEM',83,'08-atem-4me-full'],
      ['Blackmagic Videohub 40x40 12G','VH',86,'09-videohub-40-full'],
    ]) {
      await page.goto(url);
      await click(page,'New project');
      await page.getByLabel('Find equipment').fill(model);
      await click(page,'Inspect profile '+model);
      await click(page,'Place on canvas');
      await canvas(page).click({position:{x:360,y:165}});
      await click(inspector(page),'Full');
      await click(page,'Fit diagram');
      await idle(page);
      const node=card(page,code);
      await button(node,'Resize width · '+code).press('Shift+ArrowRight');
      await button(node,'Resize width · '+code).press('Shift+ArrowRight');
      await click(page,'Fit diagram');
      await idle(page);
      if(await node.locator('[data-patch-port]').count()!==count) throw new Error(model+' lost sockets');
      await snap(page,image);
      verified.push({model,ports:count,width:await worldWidth(node)});
    }
    return {verified};
  },{viewport:{width:1760,height:1250}});

  await scene('04-stress-interaction',async page=>{
    const fixture=stressProject();
    await page.getByLabel('Import project file').setInputFiles({name:'synthetic-stress.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
    await page.locator('.canvas-count').filter({hasText:/200 devices.*400 cables/s}).waitFor();
    await click(page,'Fit diagram');
    await idle(page);
    await snap(page,'10-diagram-200-perangkat');
    await wait(page,440);
    const bounds=await canvas(page).boundingBox();
    await page.mouse.move(bounds.x+bounds.width*.2,bounds.y+100);
    await page.mouse.wheel(0,-780);
    await wait(page,500);
    await page.mouse.move(bounds.x+28,bounds.y+28);
    await page.mouse.down({button:'middle'});
    await page.mouse.move(bounds.x+180,bounds.y+101,{steps:24});
    await page.mouse.up({button:'middle'});
    await page.locator('[data-hit-wire="bench-cable-0-0"]').press('Enter');
    await wait(page,1500);
    return {devices:200,cables:400};
  },{video:true});
  await writeFile(join(out,'visual-check.json'),JSON.stringify({url,browser:browser.version(),results},null,2)+'\n');
} finally { await browser.close(); }
