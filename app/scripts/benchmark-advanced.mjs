import { mkdir,writeFile } from 'node:fs/promises';
import { dirname,resolve } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const url=process.env.PLAY_ROUTE_TEST_URL??'http://127.0.0.1:4317';
const output=resolve(process.env.PLAY_ROUTE_ADVANCED_BENCH??'test-results/advanced-performance.json');
const runs=48;
const requestedSize=process.env.PLAY_ROUTE_ADVANCED_SIZE;
const sizes=requestedSize?[Number(requestedSize)]:[10,50,100,200];
if(sizes.some(size=>![10,50,100,200,300,500].includes(size)))throw new Error('Use a workload of 10, 50, 100, 200, 300 or 500 devices.');
const stage=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false}});
const [commands,conversion,targets,mapping,model]=await Promise.all([
  'commands','conversion','connection-targets','mapping','model',
].map(module=>stage.ssrLoadModule('/src/domain/'+module+'.ts')));

function pct(values){
  const sorted=values.slice().sort((a,b)=>a-b);
  const sample=p=>Number(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)].toFixed(2));
  return {n:values.length,medianMs:sample(.5),p95Ms:sample(.95),maxMs:sample(1)};
}
function fixture(count){
  const devices=Array.from({length:count},(_,i)=>({
    id:'station-'+i,templateId:'benchmark-port',name:'Station '+String(i).padStart(3,'0'),category:'Performance fixture',code:'ST-'+i,
    at:{x:i%7*830,y:Math.floor(i/7)*345},ports:Array.from({length:12},(_,p)=>({
      id:'p-'+i+'-'+p,label:p===11?'HDMI OUT':p===5?'SDI SERVICE IN':(p<6?'SDI IN ':'SDI OUT ')+(p%6+1),
      order:p,role:p<6?'input':'output',side:p<6?'left':'right',connector:p===11?'HDMI':'BNC',
      capabilities:[p===11?'hdmi':'sdi3g'],format:'1080p60',capacity:1,
    })),
  }));
  const endpoint=(i,p)=>({deviceId:'station-'+i,portId:'p-'+i+'-'+p});
  const cables=[];
  const cap=count*2;
  for(let lane=0;lane<5&&cables.length<cap;lane++){
    for(let index=0;index+1<devices.length&&cables.length<cap;index++){
      cables.push({id:'benchmark-wire-'+cables.length,from:endpoint(index,6+lane),to:endpoint(index+1,lane),signal:'sdi3g'});
    }
  }
  const project=model.newProject();
  const page={...project.pages[0],devices,cables};
  project.pages=[page];
  return {project,page,endpoint};
}
function measure(operation){
  const times=[];
  for(let i=0;i<8;i++)operation();
  for(let i=0;i<runs;i++){
    const at=performance.now();
    operation();
    times.push(performance.now()-at);
  }
  return pct(times);
}
const rows=[];
const browser=await chromium.launch({channel:'chrome'});
try{
  for(const devices of sizes){
    const {project,page,endpoint}=fixture(devices),original=page.cables[0];
    const target=endpoint(1,5),source=endpoint(0,11);
    const directTarget=endpoint(2,5);
    const assessment=conversion.assessConversion(page,source,target),fiber=conversion.assessFiber(page,original);
    const codes=page.devices.map(device=>device.code);
    const plug=(assist,option)=>conversion.planChain(page,page.devices,codes,assist,option,1);
    const a=plug(assessment,assessment.options[0]),b=plug(fiber,fiber.options[0]);
    if(!a||!b)throw new Error('Benchmark expected both clear reference placements.');
    const scan=measure(()=>targets.connectionTargets(page,null,{cable:original,end:'to'}));
    const change=measure(()=>commands.applyCommand(project,{type:'reconnect',pageId:page.id,cableId:original.id,end:'to',target:directTarget}));
    const recommendation=measure(()=>conversion.assessConversion(page,source,target));
    const converter=measure(()=>commands.applyCommand(project,a.command));
    const optical=measure(()=>commands.applyCommand(project,b.command));
    const changed=commands.applyCommand(project,b.command).pages[0];
    const derive=measure(()=>mapping.deriveMapping(changed));

    const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark'});
    const tab=await context.newPage();
    const errors=[];
    tab.on('pageerror',error=>errors.push(error.message));
    await tab.goto(url);
    await tab.getByLabel('Import project file').setInputFiles({name:'bench.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    const canvas=tab.locator('.canvas-stage'),button=name=>tab.getByRole('button',{name,exact:true});
    await canvas.waitFor();
    await tab.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
    await tab.evaluate(()=>{
      window.benchmarkPickerPaint=[];
      document.addEventListener('click',event=>{
        const button=event.target instanceof Element&&event.target.closest('button');
        if(!button||button.textContent.trim()!=='Change Destination')return;
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          if(document.querySelector('dialog[aria-label="Change Destination"][open]')){
            window.benchmarkPickerPaint.push(performance.now()-event.timeStamp);
          }
        }));
      },true);
    });
    const opens=[],queries=[],commits=[],previewFrames=[];
    for(let iteration=0;iteration<8;iteration++){
      await tab.locator('[data-hit-wire=benchmark-wire-0]').press('Enter');
      let start=performance.now();
      await button('Change Destination').click();
      const picker=tab.getByRole('dialog',{name:'Change Destination',exact:true});
      await picker.getByLabel('Find equipment or port').waitFor();
      opens.push(performance.now()-start);
      start=performance.now();
      await picker.getByLabel('Find equipment or port').fill('ST-2 SDI SERVICE IN');
      const choice=picker.getByRole('button',{name:/SDI SERVICE IN.*Available/});
      await choice.waitFor();
      queries.push(performance.now()-start);
      start=performance.now();
      await choice.click();
      await picker.waitFor({state:'hidden'});
      commits.push(performance.now()-start);
      await button('Undo').click();
    }
    await tab.locator('[data-hit-wire=benchmark-wire-0]').press('Enter');
    await button('Fit Connection').click();
    await tab.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
    const handleButton=button('Drag destination endpoint');
    const handle=await handleButton.count()?await handleButton.boundingBox({timeout:2000}):null;
    if(handle){
      await tab.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await tab.mouse.down();
      await button('Cancel reconnection').waitFor();
      await tab.evaluate(()=>{window.__benchFrames=[];const begin=performance.now();let last=begin;
        const track=at=>{window.__benchFrames.push(at-last);last=at;if(at-begin<500)requestAnimationFrame(track);};
        requestAnimationFrame(track);});
      for(let i=0;i<32;i++)await tab.mouse.move(handle.x+Math.sin(i/8)*32,handle.y+Math.cos(i/8)*38);
      await tab.waitForTimeout(500);
      previewFrames.push(...await tab.evaluate(()=>window.__benchFrames.slice(1)));
      await tab.keyboard.press('Escape');await tab.mouse.up();
    }
    if(errors.length)throw new Error(errors.join('\n'));
    const openedToPaint=await tab.evaluate(()=>window.benchmarkPickerPaint);
    if(openedToPaint.length!==opens.length)throw new Error('Expected one paint timing per picker opening.');
    await context.close();
    const row={devices,cables:page.cables.length,domain:{scan,change,recommendation,converter,optical,derive},
      browser:{openPortPicker:pct(opens),openToPaint:pct(openedToPaint),search:pct(queries),commit:pct(commits),previewFrames:previewFrames.length?pct(previewFrames):null}};
    rows.push(row);
    console.log(JSON.stringify(row));
  }
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify({testedOn:new Date().toISOString(),browser:browser.version(),url,
    method:'48 synchronous samples after 8 warmups in the actual editor domain modules. Eight input samples per Chrome fixture. Action wall times include Playwright overhead. Open-to-paint spans the browser click timestamp through the second animation frame with the dialog open. Native rAF preview sampled during 32 real pointer movements when the handle is visible.',rows},null,2)+'\n');
}finally{
  await browser.close();await stage.close();
}
