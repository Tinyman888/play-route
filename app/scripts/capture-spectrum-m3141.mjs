import assert from 'node:assert/strict';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
import { chromium } from 'playwright';

const [url='http://127.0.0.1:4382/',output='test-results/m3141-visual',fixture]=process.argv.slice(2);
const dir=resolve(output),pictures=join(dir,'screenshots'),videos=join(dir,'recordings'),raw=join(dir,'.raw');
await Promise.all([pictures,videos,raw].map(path=>mkdir(path,{recursive:true})));
const project=JSON.parse(await readFile(fixture,'utf8'));
const workshop=project.pages.find(page=>page.title==='Camera, Audio & Spectrum Workshop');
const filter=process.env.PLAY_ROUTE_CAPTURE_MATCH;
const browser=await chromium.launch({channel:'chrome'});
const viewport={width:1760,height:1080};
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const s=page=>page.locator('.canvas-stage');
const anyWire=page=>page.locator('[data-wire-id]');
const snap=(page,name)=>page.screenshot({path:join(pictures,name+'.png')});
const wait=(page,ms=600)=>page.waitForTimeout(ms);
const graphCount=(page,n)=>page.waitForFunction(n=>document.querySelectorAll('[data-wire-id]').length===n,n);
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const fit=async(page)=>{await b(page,'Fit diagram').click();await idle(page);};
const library=(page,word)=>page.getByLabel('Find equipment').fill(word);
const selector=(page,id)=>page.locator('[data-device-id="'+id+'"]');
const cableId=(page,id)=>page.locator('[data-hit-wire="'+id+'"]');
const reports=[];
async function openBoard(page){
  await b(page,'Open Arena Signal Rehearsal').click();await b(page,'Camera, Audio & Spectrum Workshop').click();
  await graphCount(page,8);await fit(page);
}
async function loadBoard(page,diagram){
  await page.getByLabel('Import project file').setInputFiles({name:'m3141.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...project,pages:[diagram]}))});
  await graphCount(page,diagram.cables.length);await fit(page);
  const toast=b(page,'Dismiss message');if(await toast.count())await toast.click();
}
async function record(name,run){
  if(filter&&!name.startsWith(filter))return;
  const context=await browser.newContext({viewport,recordVideo:{dir:raw,size:{width:1584,height:972}}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(8000);page.on('pageerror',error=>errors.push(error.message));
  try{await page.goto(url);await run(page);await wait(page,800);assert.deepEqual(errors,[]);}
  finally{await context.close();}
  await page.video().saveAs(join(videos,name+'.webm'));reports.push({name,errors});console.log('Recorded '+name);
}
const motion=async page=>{await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();};
const flow=page=>s(page).locator('[data-wire-flow-path]');
async function selectWire(page,kind){
  await page.locator('[data-route-state='+kind+'] .wire-hit').first().press('Enter');
  await b(page,'Fit Connection').click();await idle(page);
  const selected=page.locator('.wire-primary .wire-line');
  assert.equal(await flow(page).getAttribute('data-wire-flow-path'),await selected.getAttribute('d'));
}
async function mouseCenter(locator){
  const box=await locator.boundingBox();
  assert(box);
  return {x:box.x+box.width/2,y:box.y+box.height/2};
}
async function pairing(page,from,to,srcKey,dstKey){
  const copy=structuredClone(workshop);
  copy.devices=copy.devices.filter(device=>[from,to].includes(device.code));
  copy.cables=[];
  for(const device of copy.devices){
    device.at={x:device.code===from?75:770,y:90};
    if(device.code===from)device.defaultMode='full';
  }
  await loadBoard(page,copy);
  const get=(code,key)=>copy.devices.find(device=>device.code===code).ports.find(port=>port.key===key).id;
  const port=(code,key)=>page.locator('button[data-port-id="'+get(code,key)+'"]');
  await port(from,srcKey).press('Enter');await wait(page,550);await port(to,dstKey).press('Enter');
}

try{
  await record('01-continuous-resize',async page=>{
    const lab=structuredClone(project.pages.find(item=>item.title==='Interaction Refinement'));
    const host=lab.devices.find(item=>item.code==='LAB-CG');
    host.name='CG EN';host.code='PC-CG-EN';host.headerColor='#ffe400';host.nodeSize={width:304};host.defaultMode='full';
    const screen=lab.devices.find(item=>item.code==='LAB-SCREEN');
    screen.name='ATEM 2 M/E Constellation 4K';
    await loadBoard(page,lab);
    const node=selector(page,host.id);
    await node.locator('.device-head').press('Enter');await snap(page,'01-cg-en-narrow');
    const grip=node.locator('.node-resize-width'),at=await mouseCenter(grip);
    await page.mouse.move(at.x,at.y);await page.mouse.down();
    for(const [index,dx] of [87,149,225].entries()){
      await page.mouse.move(at.x+dx,at.y,{steps:18});await wait(page,350);await snap(page,'02-cg-en-resize-'+(index+1));
    }
    await page.mouse.up();
    await b(page,'Settings').click();await page.getByLabel('Font size').selectOption('Large');await b(page,'Close dialog').click();
    await wait(page,420);await snap(page,'03-cg-en-large-font');
  });

  await record('02-spectrum-solid',async page=>{
    await openBoard(page);await snap(page,'04-camera-audio-spectrum-workshop');
    await selectWire(page,'routed');await expectStyle(page,'spectrum');await wait(page,1850);
  });
  await record('03-spectrum-dashed',async page=>{
    await openBoard(page);await selectWire(page,'blocked');await expectStyle(page,'spectrum');
    assert.equal(await flow(page).getAttribute('data-unresolved'),'true');
    await flow(page).evaluate(element=>{
      for(const animation of element.getAnimations({subtree:true})){
        animation.pause();
        animation.currentTime=Number(animation.effect.getTiming().duration)*.68;
      }
    });
    await snap(page,'05-spectrum-blocked-dashed');
    await flow(page).evaluate(element=>{
      for(const animation of element.getAnimations({subtree:true}))animation.play();
    });
    await wait(page,1850);
  });
  await record('04-original-and-aurora',async page=>{
    await openBoard(page);await selectWire(page,'routed');
    for(const style of ['original','aurora']){
      await motion(page);await page.getByLabel('Pulse style').selectOption(style);await wait(page,570);
      await snap(page,'06-setting-'+style);
      await b(page,'Close dialog').click();await expectStyle(page,style);await wait(page,900);
    }
  });
  await record('05-corners',async page=>{
    await openBoard(page);
    const path=await anyWire(page).evaluateAll(els=>els.find(el=>el.closest('[data-route-state=routed]')&&el.getAttribute('d')?.includes('Q'))?.dataset.wireId);
    assert(path);await cableId(page,path).press('Enter');
    await b(page,'Fit Connection').click();await idle(page);await expectStyle(page,'spectrum');await wait(page,2250);
    await snap(page,'07-rounded-tracking');
  });

  await record('06-camera-to-atem',async page=>{
    await pairing(page,'WORK-CAM','WORK-ATEM','sdi-out','sdi-input-1');await graphCount(page,1);
    await anyWire(page).first().waitFor();await b(page,'Fit Connection').click();await idle(page);
    await snap(page,'08-camera-to-atem');
  });
  await record('07-atem-program-return',async page=>{
    await pairing(page,'WORK-ATEM','WORK-CAM','sdi-output-2','sdi-return');await graphCount(page,1);
    await b(page,'Fit Connection').click();await idle(page);await snap(page,'09-atem-program-return');
  });
  await record('08-converter-to-tv',async page=>{
    await pairing(page,'WORK-ATEM','WORK-TV','sdi-output-1','hdmi-in-1');
    const dialog=page.getByRole('dialog',{name:'Converter Required'});
    await dialog.getByRole('radio',{name:/Blackmagic Design.*SDI to HDMI 3G/}).check();
    await wait(page,700);await snap(page,'10-sdi-to-tv-converter-choice');
    await b(page,'Insert converter').click();await graphCount(page,2);await fit(page);
    await snap(page,'11-sdi-to-tv-converter-inserted');
  });
  await record('09-audio-embedder-configuration',async page=>{
    await openBoard(page);
    await b(page,'Inspect Mini Converter Audio to SDI 4K WORK-EMB').press('Enter');
    await b(page,'Configure hardware').click();await snap(page,'12-embedder-analog');
    await page.getByLabel('Audio operating mode').selectOption('AES/EBU Digital');
    await snap(page,'13-embedder-aes-ebu');await wait(page,620);
    await b(page,'Review changes').click();
    await page.getByRole('checkbox',{name:'Disconnect 1 affected cable'}).check();
    await b(page,'Apply hardware changes').click();await graphCount(page,7);
    await b(page,'Undo').click();await graphCount(page,8);
  });
  await record('10-reduced-motion',async page=>{
    await openBoard(page);await selectWire(page,'blocked');await motion(page);
    await page.getByRole('radio',{name:'Reduced',exact:true}).check();
    await b(page,'Close dialog').click();
    assert.equal(await flow(page).count(),0);
    assert.equal(await page.locator('.wire-primary').getAttribute('data-route-state'),'blocked');
    await snap(page,'14-reduced-motion');
  });
  if(!filter||filter==='library'){
    const context=await browser.newContext({viewport});
    const page=await context.newPage();
    try{
      await page.goto(url);await openBoard(page);
      for(const [value,label] of [['Studio Camera 4K Pro G2','camera'],['Caster TV','tv'],['Audio to SDI 4K','embedder']]){
        await library(page,value);await snap(page,'15-library-'+label);
      }
      await b(page,'Inspect Studio Camera 4K Pro G2 WORK-CAM').press('Enter');await b(page,'Full').click();await fit(page);
      await page.locator('.device-selected').screenshot({path:join(pictures,'16-camera-physical-interfaces.png')});
      await b(page,'Inspect Television (TV) WORK-TV').press('Enter');await b(page,'Configure hardware').click();
      await page.getByLabel('HDMI inputs').selectOption('4');await snap(page,'17-tv-configurable-hdmi');
    }finally{await context.close();}
  }
  await writeFile(join(dir,'capture-checks'+(filter?'-'+filter:'')+'.json'),JSON.stringify({chrome:browser.version(),reports},null,2)+'\n');
}finally{await browser.close();}

async function expectStyle(page,style){
  assert.equal(await flow(page).getAttribute('data-pulse-style'),style);
}
