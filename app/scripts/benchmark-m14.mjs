import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseline=process.env.PLAY_ROUTE_BASELINE||'http://127.0.0.1:4317';
const hardware=process.env.PLAY_ROUTE_HARDWARE_FIXTURE;
const url=process.env.PLAY_ROUTE_TEST_URL||baseline;
const release=process.env.PLAY_ROUTE_BENCH_RELEASE||'M1.3';
const upgraded=url;
const destination=resolve(process.env.PLAY_ROUTE_BENCH_OUT||'test-results/upgrade-performance.json');
const copy=(n)=>Math.round(n*10)/10;
const workloads=[[10,'sparse'],[50,'dense'],[100,'dense'],[200,'dense']];
if(process.env.PLAY_ROUTE_BENCH_EXTENDED==='1')workloads.push([300,'dense'],[500,'dense']);
const requestedSizes=process.env.PLAY_ROUTE_BENCH_SIZE?.split(',').map(Number);
if(requestedSizes?.some(size=>!workloads.some(([supported])=>size===supported)))throw new Error('Choose supported workload sizes. Extended sizes require PLAY_ROUTE_BENCH_EXTENDED=1.');
const selectedWorkloads=requestedSizes?workloads.filter(([size])=>requestedSizes.includes(size)):workloads;
const master=['M3.1','M3.1.1','M3.1.2','M3.1.3','M3.1.4','M3.1.4.1','M3.1.5'].includes(release);
const lanes=process.env.PLAY_ROUTE_BENCH_LAYOUT==='lanes';
const routeReadout=page=>stage(page).evaluate(canvas=>({
  computeMs:Number(canvas.dataset.routeMs),recomputed:Number(canvas.dataset.routeComputed),
  routed:canvas.querySelectorAll('[data-route-state=routed]').length,blocked:canvas.querySelectorAll('[data-route-state=blocked]').length,
}));

function makeFixture(size,density) {
  const devices=Array.from({length:size},(_,i)=>{
    const lane=Math.floor(i/2),col=(lane%8)*2+i%2,row=Math.floor(lane/8);
    const ports=Array.from({length:8},(_,p)=>({id:'port-'+i+'-'+p,label:(p<4?'IN ':'OUT ')+(p%4+1),role:p<4?'input':'output',side:p<4?'left':'right',order:p%4,connector:'HDMI',capabilities:['hdmi'],capacity:1}));
    return {id:'bench-'+i,name:'Production station '+i,templateId:'measure-local',category:'Computer',code:'BENCH-'+i,at:{x:col*(lanes?830:340),y:row*(lanes?345:202)},ports};
  });
  const per=density==='dense'?4:2;
  const cables=devices.flatMap((device,i)=>i%2?[]:Array.from({length:per},(_,p)=>({id:'bench-cable-'+i+'-'+p,
    from:{deviceId:device.id,portId:device.ports[p+4].id},to:{deviceId:devices[i+1].id,portId:devices[i+1].ports[p].id},signal:'hdmi'})));
  return {schemaVersion:2,id:'benchmark-'+size,title:'Benchmark '+size,revision:0,pages:[{id:'page',title:'Production',devices,cables}]};
}
const exact=(page,name)=>page.getByRole('button',{name,exact:true});
const stage=(page)=>page.locator('.canvas-stage');
async function onPaint(page,action,commit=false) {
  return page.evaluate(async({action,commit})=>{
    const result=[];
    const c=document.querySelector('.canvas-stage');
    const bounds=c.getBoundingClientRect();
    const x=bounds.left+bounds.width*.35, y=bounds.top+bounds.height*.28;
    let gestureStart,gestureEnd;
    if(action==='pan'||action==='drag'||action==='resize'||action==='equipment-group') {
      const element=action==='equipment-group'?document.querySelector('.equipment-group-header'):action==='resize'?document.querySelector('.node-resize-width'):action==='drag'?document.querySelector('.device-head'):c;
      if(!element) return null;
      const point=action==='drag'||action==='equipment-group'?element.getBoundingClientRect():{left:x,top:y};
      gestureStart={x:point.left+5,y:point.top+5};
      element.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:55,pointerType:'mouse',clientX:point.left+5,clientY:point.top+5}));
    }
    for(let i=0;i<20;i++){
      const started=await new Promise(requestAnimationFrame);
      if(action==='zoom') c.dispatchEvent(new WheelEvent('wheel',{clientX:x,clientY:y,deltaY:i%2===0?24:-24,bubbles:true,cancelable:true}));
      if(gestureStart){
        gestureEnd={clientX:gestureStart.x+i*(commit?1:3),clientY:gestureStart.y+(action==='resize'?0:Math.sin(i)*(commit?2:7))};
        c.dispatchEvent(new PointerEvent('pointermove',{pointerId:55,pointerType:'mouse',...gestureEnd,bubbles:true}));
      }
      if(action==='selected') {
        const hit=document.querySelector('.wire-hit');
        if(!document.querySelector('.wire-selected')) hit?.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter'}));
      }
      const next=await new Promise(requestAnimationFrame);
      result.push(next-started);
    }
    if(gestureEnd)c.dispatchEvent(new PointerEvent(commit?'pointerup':'pointercancel',{pointerId:55,pointerType:'mouse',...gestureEnd,bubbles:true}));
    result.sort((a,b)=>a-b);
    return {medianMs:Math.round(result[10]*10)/10,p95Ms:Math.round(result[18]*10)/10,longestMs:Math.round(result.at(-1)*10)/10,
      over25Ms:result.filter(ms=>ms>25).length,over50Ms:result.filter(ms=>ms>50).length};
  },{action,commit});
}
async function one(browser,url,version,size,density) {
  const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
  await context.addInitScript(()=>{
    window.benchmarkLongTasks=[];
    if(PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver(entries=>window.benchmarkLongTasks.push(...entries.getEntries().map(entry=>entry.duration))).observe({type:'longtask',buffered:true});
    }
  });
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const load=performance.now();
  await page.goto(url);
  await exact(page,'New project').waitFor();
  const entryMs=copy(performance.now()-load);
  const fixture=makeFixture(size,density);
  const started=performance.now();
  await page.getByLabel('Import project file').setInputFiles({name:'workload.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await stage(page).waitFor();
  await page.waitForFunction(size=>document.querySelector('.canvas-count')?.textContent.includes(size+' devices'),size);
  const importMs=copy(performance.now()-started);
  const initialRouting=master?await routeReadout(page):null;
  const input=page.getByLabel('Find equipment');
  const catalogBefore=performance.now();
  await input.fill('DeckLink Duo 2');
  await exact(page,'Inspect profile DeckLink Duo 2').waitFor();
  const catalogSearchMs=copy(performance.now()-catalogBefore);
  await input.fill('');
  await page.locator('.legacy-equipment summary').click();
  const insertBefore=performance.now();
  await exact(page,'Add HDMI Source at center').click();
  await page.locator('.device-card').last().waitFor();
  const insertionMs=copy(performance.now()-insertBefore);
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const insertionAndSaveMs=copy(performance.now()-insertBefore);
  const pan=await onPaint(page,'pan');
  const zoom=await onPaint(page,'zoom');
  const drag=await onPaint(page,'drag');
  const chooseAt=performance.now();
  await page.locator('.wire-hit').first().evaluate(element=>element.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  await page.locator('.wire-selected .wire-line').waitFor({state:'attached'});
  const selectionMs=copy(performance.now()-chooseAt);
  const framesSelected=await onPaint(page,'selected');
  const result={version,size,density,cables:fixture.pages[0].cables.length,entryMs,importMs,catalogSearchMs,insertionMs,insertionAndSaveMs,selectionMs,pan,zoom,drag,framesSelected,jsHeapMiB:await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576*10)/10)};
  {
    if(await exact(page,'Settings').count())await exact(page,'Settings').click();
    await exact(page,'Motion & Visual Effects').click();
    await page.getByRole('radio',{name:'Reduced',exact:true}).check();
    await page.getByRole('button',{name:'Close dialog',exact:true}).click();
    result.framesReduced=await onPaint(page,'selected');
  }
  if(master||['M1.4.1','A.2'].includes(release)) {
    await page.locator('.device-head').first().evaluate(element=>element.click());
    result.resize=await onPaint(page,'resize');
    if(!result.resize) throw new Error('Expected resize handle in the updated build.');
  }
  if(master){
    result.initialRouting=initialRouting;
    await exact(page,'Settings').click();await exact(page,'Motion & Visual Effects').click();
    await page.getByRole('radio',{name:'Standard',exact:true}).check();
    await exact(page,'Close dialog').click();
    const timed=async(action,settled)=>{
      const at=performance.now();await action();await settled();
      return copy(performance.now()-at);
    };
    result.multiSelectionMs=await timed(()=>page.evaluate(async()=>{
      const hitTargets=[...document.querySelectorAll('.wire-hit')].slice(0,50);
      for(const [index,hit] of hitTargets.entries()){
        hit.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,shiftKey:index>0}));
        await new Promise(requestAnimationFrame);
      }
    }),()=>page.waitForFunction(expected=>document.querySelectorAll('.wire-selected .wire-line').length===expected,Math.min(50,result.cables)));
    result.multiSelectionAttempts=Math.min(50,result.cables);
    result.multiCableMotion=await onPaint(page,'selected');
    result.animatedSelectedCables=await page.locator('[data-wire-flow-path]').count();
    await page.keyboard.press('Escape');
    await exact(page,'Fit diagram').click();
    await stage(page).waitFor();
    await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
    const first=page.locator('.device-head').first();
    await first.evaluate(el=>el.click());
    const head=page.locator('.node-resize-width').first();
    await head.waitFor();
    const getRevision=()=>page.locator('main[data-revision]').getAttribute('data-revision');
    let revision=await getRevision();
    const edited=()=>page.waitForFunction(value=>document.querySelector('main[data-revision]')?.dataset.revision!==value,revision);
    result.incrementalEditMs=await timed(()=>head.press('Shift+ArrowRight'),edited);
    result.incrementalRouting=await routeReadout(page);
    let count=await page.locator('.device-card[data-device-id]').count();
    const cards=amount=>page.waitForFunction(amount=>document.querySelectorAll('.device-card[data-device-id]').length===amount,amount);
    const keyboard=p=>page.keyboard.press(p);
    await first.evaluate(element=>element.click());
    result.duplicateMs=await timed(()=>keyboard('Control+d'),()=>cards(++count));
    await keyboard('Control+c');
    result.pasteMs=await timed(()=>keyboard('Control+v'),()=>cards(++count));
    result.dropMs=await timed(()=>exact(page,'Place HDMI Source').dragTo(stage(page),{targetPosition:{x:500,y:340}}),()=>cards(++count));
    await exact(page,'Settings').click();
    result.themeMs=await timed(()=>page.getByRole('radio',{name:'Slate Light',exact:true}).click(),()=>page.waitForFunction(()=>document.documentElement.dataset.theme==='light'));
    result.typographyMs=await timed(()=>page.getByLabel('Font family').selectOption('Manrope'),()=>page.evaluate(()=>document.fonts.load('500 14px "Manrope"','Play Route')));
    await exact(page,'Close dialog').click();
  }
  result.longTasks=await page.evaluate(()=>{
    const tasks=window.benchmarkLongTasks;
    return {count:tasks.length,maxMs:tasks.length?Math.round(Math.max(...tasks)*10)/10:0};
  });
  const session=await context.newCDPSession(page);
  await session.send('HeapProfiler.collectGarbage');
  result.afterGcHeapMiB=copy((await session.send('Runtime.getHeapUsage')).usedSize/1048576);
  await context.close();
  return result;
}
async function extras(browser) {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(upgraded);
  if(hardware) await page.getByLabel('Import project file').setInputFiles({name:'hardware-v3.json',mimeType:'application/json',buffer:await readFile(hardware)});
  else await exact(page,'Open Control Room sample').click();
  await stage(page).waitFor();
  await page.getByRole('button',{name:/Inspect ATEM 2 M.E Constellation HD/}).click();
  const status=page.getByRole('complementary',{name:'Inspector panel'});
  const modeStart=performance.now();
  await exact(status,'Full').click();
  await page.evaluate(()=>new Promise(requestAnimationFrame));
  const fullModeMs=copy(performance.now()-modeStart);
  const count=await page.locator('.device-card').filter({has:page.getByRole('button',{name:/Inspect ATEM 2 M.E Constellation HD/})}).locator('.device-port').count();
  const hardwareSample={fullModeMs,visibleAtemPortHandles:count,pan:await onPaint(page,'pan'),zoom:await onPaint(page,'zoom'),drag:await onPaint(page,'drag'),labels:await page.locator('.node-mapping').count()};
  let annotateMs=null;
  if(release==='M1.4') {
    await page.getByRole('button',{name:/Inspect ATEM 2 M.E Constellation HD/}).press('Enter');
    await status.getByRole('textbox',{name:'Find port',exact:true}).fill('SDI IN 01');
    await exact(status,'Locate SDI IN 01').click();
    await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
    const label=page.getByRole('button',{name:/Edit Signal Label · ATEM · SDI IN 01$/});
    const start=performance.now();
    await label.focus();
    await label.press('Enter');
    const field=page.getByRole('textbox',{name:'Signal Label',exact:true});
    await field.fill('MEASURED INPUT');
    await field.press('Enter');
    await page.getByText('Saved locally',{exact:true}).waitFor();
    annotateMs=copy(performance.now()-start);
  }
  await exact(page,'My Equipment').click();
  await exact(page,'Device Builder').click();
  await exact(page,'Add Port Group').click();
  const began=performance.now();
  await page.getByRole('spinbutton',{name:'Quantity',exact:true}).fill('80');
  await page.getByText('80 physical · full',{exact:true}).waitFor();
  const previewMs=copy(performance.now()-began);
  await exact(page,'Cancel').click();
  await page.getByRole('link',{name:'Play Route home'}).click();
  await exact(page,'New project').click();
  await page.locator('.legacy-equipment summary').click();
  await exact(page,'Place HDMI Source').click();
  await stage(page).click({position:{x:190,y:180}});
  await exact(page,'Place HDMI Display').click();
  await stage(page).click({position:{x:550,y:180}});
  const connectAt=performance.now();
  await exact(page,'SRC-01 HDMI OUT').click();
  await exact(page,'DSP-01 HDMI IN').click();
  await page.locator('[data-wire-id]').waitFor({state:'attached'});
  const connectMs=copy(performance.now()-connectAt);
  await page.getByText('Saved locally',{exact:true}).waitFor();
  const connectAndSaveMs=copy(performance.now()-connectAt);
  await context.close();
  return {hardwareSample,annotateMs,preview80PortsMs:previewMs,connectMs,connectAndSaveMs};
}

async function repeatedGesture(browser,rounds,gesture){
  const cases=[[process.env.PLAY_ROUTE_BENCH_BASELINE_RELEASE??'M3.1.2',baseline],[release,url]],opened=[];
  try{
    const groupSize=gesture==='drag'?Number(process.env.PLAY_ROUTE_BENCH_GROUP_DRAG??0):0;
    if(groupSize){
      if(!Number.isInteger(groupSize)||groupSize<2||groupSize>200)throw new Error('Group size must be between 2 and 200.');
      cases.push([release+' collective',url,groupSize]);
    }
    for(const [version,address,group] of cases){
      const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
      const page=await context.newPage();
      await page.goto(address);
      await page.getByLabel('Import project file').setInputFiles({
        name:'drag-workload.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(makeFixture(200,'dense'))),
      });
      await stage(page).waitFor();
      await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
      if(gesture==='selected'){
        await page.evaluate(async()=>{
          const targets=[...document.querySelectorAll('.wire-hit')].slice(0,50);
          for(const [index,target] of targets.entries()){
            target.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,shiftKey:index>0}));
            await new Promise(requestAnimationFrame);
          }
        });
        await page.waitForFunction(()=>document.querySelectorAll('.wire-selected .wire-line').length===50);
      }
      if(group){
        await page.evaluate(async count=>{
          for(const head of [...document.querySelectorAll('.device-head')].slice(0,count)){
            head.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'mouse',shiftKey:true}));
            await new Promise(requestAnimationFrame);
          }
        },group);
        await page.waitForFunction(count=>document.querySelectorAll('.device-selected').length===count,group);
      }
      opened.push({version,address,context,page,group,observations:[]});
    }
    for(let repeat=0;repeat<=rounds;repeat++)for(const run of opened){
      await run.page.bringToFront();
      const observation=await onPaint(run.page,gesture);
      if(repeat>0)run.observations.push(observation);
    }
    let collectiveCommit;
    const collective=opened.find(run=>run.group);
    if(collective){
      const {page,group}=collective;
      const before=await page.locator('main[data-revision]').getAttribute('data-revision');
      const cableIds=()=>page.locator('[data-wire-id]').evaluateAll(paths=>paths.map(path=>path.dataset.wireId));
      const ids=await cableIds();
      await page.bringToFront();
      await onPaint(page,'drag',true);
      await page.waitForFunction(revision=>Number(document.querySelector('main[data-revision]').dataset.revision)===Number(revision)+1,before);
      const after=await cableIds();
      const routing=await routeReadout(page);
      if(ids.length!==400||JSON.stringify(after)!==JSON.stringify(ids)||routing.recomputed>=400)throw new Error('Collective drag did not preserve cable identity and incremental routing.');
      collectiveCommit={devices:group,...routing};
    }
    return {browser:browser.version(),size:200,cables:400,collectiveCommit,
      method:'Interleaved browser contexts, same lane workload. One warmup and repeated 20-frame samples per build. '+(gesture==='drag'?'Controlled node drags.':'50 selected cables.'),
      results:opened.map(({version,address,observations})=>{
        const sorted=observations.map(row=>row.p95Ms).sort((a,b)=>a-b);
        return {version,address,observations,medianOfP95Ms:sorted[Math.floor(sorted.length/2)]};
      })};
  }finally{await Promise.all(opened.map(({context})=>context.close()));}
}

async function benchmarkNodeLayout(browser,grouping=false) {
  const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
  try{
    const page=await context.newPage();
    const fixture=makeFixture(200,'dense');
    const group=fixture.pages[0].devices.slice(0,10);
    if(!grouping)group.forEach((device,index)=>{device.at.y+=index*4;});
    await page.goto(url);
    await page.getByLabel('Import project file').setInputFiles({
      name:'layout-workload.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture)),
    });
    await stage(page).waitFor();
    await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
    await page.evaluate(async ids=>{
      for(const id of ids){
        const head=document.querySelector('[data-device-id="'+id+'"] .device-head');
        head.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerType:'mouse',shiftKey:true}));
        await new Promise(requestAnimationFrame);
      }
    },group.map(device=>device.id));
    await page.waitForFunction(()=>document.querySelectorAll('.device-selected').length===10);
    if(grouping){
      await stage(page).getByRole('button',{name:'Group',exact:true}).click();
      await stage(page).locator('.equipment-group-header').waitFor({state:'attached'});
    }
    const control=stage(page).getByRole('button',{name:'Align Top',exact:true});
    const main=page.locator('main[data-revision]');
    const cableIds=()=>stage(page).locator('[data-wire-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.wireId));
    const before=await cableIds();
    const observations=[];
    for(let round=0;round<=8;round++){
      const revision=await main.getAttribute('data-revision');
      const started=performance.now();
      const frames=grouping?await onPaint(page,'equipment-group',true):undefined;
      if(!grouping)await control.click();
      await page.waitForFunction(revision=>Number(document.querySelector('main[data-revision]').dataset.revision)===Number(revision)+1,revision);
      const elapsed=copy(performance.now()-started);
      const routing=await routeReadout(page);
      if(routing.routed!==400||routing.recomputed>=400||JSON.stringify(await cableIds())!==JSON.stringify(before)){
        throw new Error('Layout did not preserve all routes and cable identities.');
      }
      if(round>0)observations.push({elapsedMs:elapsed,...routing,...(frames?{frames}:{})});
      await exact(page,'Undo').click();
      await page.waitForFunction(y=>document.querySelector('[data-device-id="bench-1"]').dataset.worldY===y,grouping?'0':'4');
    }
    const times=observations.map(item=>item.elapsedMs).sort((a,b)=>a-b);
    return {browser:browser.version(),size:200,cables:400,selected:group.length,operation:grouping?'Equipment group header drag':'Align Top',
      method:grouping?'One warmup and eight 20-frame group-header drags with Undo between runs.':'One warmup and eight Chrome click-to-revision samples on the same fixture with Undo between runs.',
      medianMs:copy((times[3]+times[4])/2),p95Ms:times[7],observations};
  }finally{await context.close();}
}

const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  if(process.env.PLAY_ROUTE_BENCH_NODE_LAYOUT==='1'||process.env.PLAY_ROUTE_BENCH_EQUIPMENT_GROUP==='1'){
    const result=await benchmarkNodeLayout(browser,process.env.PLAY_ROUTE_BENCH_EQUIPMENT_GROUP==='1');
    await mkdir(resolve(destination,'..'),{recursive:true});
    await writeFile(destination,JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
  }else{
  const repeatDrag=Number(process.env.PLAY_ROUTE_BENCH_REPEAT_DRAG);
  const repeatSelection=Number(process.env.PLAY_ROUTE_BENCH_REPEAT_SELECTION);
  if(repeatDrag>0||repeatSelection>0){
    const result=repeatSelection>0?await repeatedGesture(browser,repeatSelection,'selected'):await repeatedGesture(browser,repeatDrag,'drag');
    await mkdir(resolve(destination,'..'),{recursive:true});
    await writeFile(destination,JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
  }else{
  const results=[];
  for(const [size,density] of selectedWorkloads) {
    const row=await one(browser,url,release,size,density);
    results.push(row);
    console.log(JSON.stringify(row));
  }
  const result={date:new Date().toISOString(),release,layout:lanes?'separated rack lanes':'legacy compact grid',browser:browser.version(),environment:'Windows 11 Pro 10.0.26300, AMD Ryzen 7 5700X, 16 GiB, Chrome headless 1440×900',method:'Fresh context per workload. Identical fixture geometry and browser across builds. Input timings include Playwright overhead. Adjacent rAF intervals record 20 controlled gestures from the same pointer origin. Multi-selection issues up to 50 keyboard actions, one per frame. Heap is Chromium estimated JS heap with a separate CDP post-GC reading. Long tasks cover the full workload from navigation, including import and resize where available. Full-mode workload uses an identical equipment fixture; M1.4 renders additional real ports.',results,hardware:await extras(browser)};
  await mkdir(resolve(destination,'..'),{recursive:true});
  await writeFile(destination,JSON.stringify(result,null,2));
  }
  }
} finally {await browser.close();}





