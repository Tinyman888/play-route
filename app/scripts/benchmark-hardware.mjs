import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const before=process.env.PLAY_ROUTE_BASELINE??'http://127.0.0.1:4317';
const after=process.env.PLAY_ROUTE_TEST_URL??'http://127.0.0.1:4362';
const out=resolve(process.env.PLAY_ROUTE_HARDWARE_BENCH??'test-results/hardware-performance.json');
const viewport={width:1440,height:900},samples=5;
const browser=await chromium.launch({channel:'chrome'});
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const canvas=page=>page.locator('.canvas-stage');
const markers=page=>page.locator('[data-adapter-indicator]');
const press=(page,name)=>b(page,name).press('Enter');
const dialog=(page,name)=>page.getByRole('dialog',{name,exact:true});
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const frame=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
const records=[];
function fixture(size,mixed){
  const devices=Array.from({length:size},(_,i)=>{
    const lane=Math.floor(i/2),col=(lane%8)*2+i%2,row=Math.floor(lane/8);
    return {id:'dev'+i,templateId:'bench',code:'PERF-'+i,name:'Station '+i,at:{x:col*850,y:row*310},category:'Benchmark',
      ports:Array.from({length:8},(_,j)=>({id:'p-'+i+'-'+j,label:(j<4?'IN ':'OUT ')+(j%4+1),
        role:j<4?'input':'output',side:j<4?'left':'right',order:j%4,capacity:1,capabilities:['sdi3g'],format:'1080p60',
        connector:mixed&&i%2===0&&j===4?'Mini-DIN SDI':'BNC'}))};
  });
  const cables=[];
  for(let i=0;i<size;i+=2)for(let j=0;j<(size===10?2:4);j++)cables.push({id:'test-'+i+'-'+j,signal:'sdi3g',
    from:{deviceId:'dev'+i,portId:'p-'+i+'-'+(j+4)},to:{deviceId:'dev'+(i+1),portId:'p-'+(i+1)+'-'+j}});
  return {schemaVersion:4,id:'hardware-perf-'+size,title:'Hardware workload '+size,revision:0,pages:[{id:'bench',title:'Performance',devices,cables}]};
}
const measure=async(operation,page)=>{const start=performance.now();await operation();await frame(page);return performance.now()-start;};
function stats(values){
  const sorted=[...values].sort((a,b)=>a-b), round=value=>Math.round(value*10)/10;
  return {n:values.length,medianMs:round(sorted[Math.floor(values.length/2)]),p95Ms:round(sorted[Math.ceil(values.length*.95)-1]),samplesMs:values.map(round)};
}
async function one(size,version,url){
  const latest=version==='M3.1.3';
  const context=await browser.newContext({viewport,colorScheme:'dark',reducedMotion:'reduce'}),page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(11000);
  try{
    const data=fixture(size,latest),payload={name:'hardware-benchmark.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))};
    await page.goto(url);
    await page.getByLabel('Import project file').setInputFiles(payload);
    await canvas(page).waitFor();await idle(page);
    const input=page.getByLabel('Find equipment');
    const library=[],search=[],builder=[],choice=[],visibility=[],indicators=[],drawer=[];
    await b(page,'Settings').waitFor();
    if(size===10){
      await page.setViewportSize({width:950,height:900});
      for(let i=0;i<samples+1;i++){
        drawer.push(await measure(async()=>{await b(page,'Equipment').click();await page.locator('.library-side.is-open').waitFor();},page));
        await b(page,'Close equipment').click();
      }
      await page.setViewportSize(viewport);
    }
    for(let i=0;i<samples+1;i++){
      await press(page,'Workstations');await input.waitFor();
      library.push(await measure(async()=>{await press(page,'Hardware Devices');await b(page,'Inspect profile DeckLink Duo 2').waitFor();},page));
      await input.fill('');
      search.push(await measure(async()=>{await input.fill('DeckLink Duo 2');await b(page,'Inspect profile DeckLink Duo 2').waitFor();},page));
      await input.fill('');
      await press(page,'Workstations');
      builder.push(await measure(async()=>{await b(page,'Workstation Builder').click();await dialog(page,'Workstation Builder').waitFor();},page));
      await b(page,'Add DeckLink').click();
      const select=page.locator('select').filter({has:page.locator('option[value="decklink-quad-2"]')});
      choice.push(await measure(async()=>{await select.selectOption('decklink-quad-2');await page.getByText('DeckLink 1 · SDI 08',{exact:false}).first().waitFor();},page));
      await dialog(page,'Workstation Builder').getByRole('button',{name:'Close dialog'}).click();
      await page.locator('.device-head').first().press('Enter');
      const modes=page.getByRole('complementary',{name:'Inspector panel'}).getByRole('button',{name:'Compact',exact:true});
      if(await modes.count()){
        visibility.push(await measure(()=>modes.click(),page));
        await page.getByRole('complementary',{name:'Inspector panel'}).getByRole('button',{name:'Connected',exact:true}).click();
      }
    }
    let maximumMarkers=0;
    if(latest){
      await page.locator('[data-hit-wire="test-0-0"]').press('Enter');
      await b(page,'Fit Connection').click();await idle(page);
      for(let i=0;i<samples+1;i++){
        await b(page,'Settings').click();await b(page,'Canvas & Interaction').click();
        const toggle=page.getByLabel('Show Adapter Indicators');
        await toggle.uncheck();assert.equal(await markers(page).count(),0);
        indicators.push(await measure(()=>toggle.check(),page));
        maximumMarkers=Math.max(maximumMarkers,await markers(page).count());
        await b(page,'Close dialog').click();
      }
    }
    const heap=await context.newCDPSession(page); await heap.send('HeapProfiler.collectGarbage');
    const memory=await heap.send('Runtime.getHeapUsage');
    assert.deepEqual(errors,[]);
    return {version,devices:size,cables:data.pages[0].cables.length,adapted:latest?size/2:0,markers:maximumMarkers,
      libraryDrawer:drawer.length?stats(drawer.slice(1)):null,libraryShelf:stats(library.slice(1)),deckSearch:stats(search.slice(1)),builder:stats(builder.slice(1)),model:stats(choice.slice(1)),
      visibility:visibility.length?stats(visibility.slice(1)):null,indicatorUpdate:indicators.length?stats(indicators.slice(1)):null,
      activeHeapMiB:Math.round(memory.usedSize/104857.6)/10};
  }finally{await context.close();}
}
async function workshop(){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage();
  const values={map:[],quick:[],direction:[],converter:[],fiber:[]};
  try{
    await page.goto(after);await b(page,'Open Arena Signal Rehearsal').click();await b(page,'Hardware & Connector Workshop').click();await idle(page);
    await press(page,'Inspect Workshop CG workstation HW-CG');
    const summary=page.locator('.physical-port-map summary');
    const quad=page.getByRole('region',{name:'DeckLink 2 · Quad 2',exact:true});
    for(let i=0;i<samples+1;i++){
      values.map.push(await measure(async()=>{await summary.click();await quad.waitFor();},page));
      values.quick.push(await measure(async()=>{await quad.getByRole('button',{name:'Configure ports for DeckLink 2 · Quad 2'}).click();await dialog(page,'Quick Port Configuration').waitFor();},page));
      await dialog(page,'Quick Port Configuration').getByRole('button',{name:'Cancel',exact:true}).click();
      await b(page,'Reset zoom to 100%').click();
      const label='Change direction for HW-CG · DeckLink 2 · Quad 2 · SDI 03 ';
      values.direction.push(await measure(async()=>{await press(page,label+'IN');await b(page,label+'OUT').waitFor({state:'attached'});},page));
      await b(page,'Undo').click();await summary.click();
    }
    for(let i=0;i<samples+1;i++){
      await press(page,'HW-CG DeckLink 2 · Quad 2 · SDI 02 OUT');await press(page,'HW-MON HDMI IN');
      const conversion=dialog(page,'Converter Required');
      await conversion.getByRole('radio',{name:/Blackmagic Design.*SDI to HDMI 3G/}).check();
      values.converter.push(await measure(async()=>{await b(page,'Insert converter').click();await conversion.waitFor({state:'hidden'});},page));
      await b(page,'Undo').click();
      await page.locator('[data-hit-wire]').last().press('Enter');await b(page,'Convert to Fiber Link').click();
      const fiber=dialog(page,'Convert to Fiber Link');await fiber.getByRole('radio',{name:/AVMATRIX.*FE1121 TX/}).first().check();
      values.fiber.push(await measure(async()=>{await b(page,'Insert fiber link').click();await fiber.waitFor({state:'hidden'});},page));
      await b(page,'Undo').click();
    }
    return Object.fromEntries(Object.entries(values).map(([key,times])=>[key,stats(times.slice(1))]));
  }finally{await ctx.close();}
}
try{
  for(const size of [10,50,100,200]){
    const a=await one(size,'M3.1.2',before),b=await one(size,'M3.1.3',after);
    records.push({before:a,after:b});console.log(JSON.stringify(records.at(-1)));
    await mkdir(dirname(out),{recursive:true});
    await writeFile(out,JSON.stringify({browser:browser.version(),records},null,2));
  }
  const workshopTimings=await workshop();
  await writeFile(out,JSON.stringify({browser:browser.version(),records,workshopTimings,measuredAt:new Date().toISOString(),
    method:'Production Chrome, five timed samples after warmup, interaction through two animation frames. Paired topology at each size. The M3.1.3 fixture adds one eligible DIN output to each pair. Marker toggle uses Fit Connection and does not recompute cable routes. New physical flows use the six-device production workshop.'},null,2)+'\n');
}finally{await browser.close();}
