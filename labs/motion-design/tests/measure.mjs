import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const url=process.env.PLAY_ROUTE_LAB_URL || 'http://127.0.0.1:4341/';
const output=process.env.PLAY_ROUTE_LAB_MEASURE || 'test-results/lab-measurement.json';
const viewport={width:1440,height:900};
const rounds=3;
const cases=[
 {name:'Reference pulse + CSS',engine:'Native CSS',pulse:'M1.4.1 reference',preset:'Premium'},
 {name:'Luminous trail + CSS',engine:'Native CSS',pulse:'Luminous trail',preset:'Premium'},
 {name:'Luminous trail + Motion',engine:'Motion for React',pulse:'Luminous trail',preset:'Premium'},
 {name:'Reduced',engine:'Native CSS',pulse:'Luminous trail',preset:'Reduced'},
];
const browser=await chromium.launch({channel:'chrome',headless:true});
const compare={};
const round=number=>Math.round(number*10)/10;
function summarize(input) {
 const sorted=[...input].sort((a,b)=>a-b);
 return {samples:sorted.length,medianMs:round(sorted[Math.floor((sorted.length-1)*.5)]),
  p95Ms:round(sorted[Math.floor((sorted.length-1)*.95)]),maxMs:round(sorted.at(-1)),
  framesOver16_7Ms:sorted.filter(value=>value>16.7).length};
}
try {
 for(let pass=0;pass<rounds;pass++) {
  for(let index=0;index<cases.length;index++) {
   const scenario=cases[(pass+index)%cases.length];
   const context=await browser.newContext({viewport,reducedMotion:'no-preference'});
   const page=await context.newPage();
   try {
    await page.goto(url);
    await page.getByRole('group',{name:'Motion preset'}).getByRole('button',{name:new RegExp(scenario.preset)}).click();
    await page.getByLabel('UI transitions').selectOption(scenario.engine);
    await page.getByLabel('Cable pulse').selectOption(scenario.pulse);
    await page.getByRole('button',{name:'Replay Feed',exact:true}).click();
    await page.waitForTimeout(350);
    const data=await page.evaluate(async()=>{
     const tasks=[];
     const observer=PerformanceObserver.supportedEntryTypes.includes('longtask')
      ? new PerformanceObserver(entries=>tasks.push(...entries.getEntries().map(item=>item.duration))) : null;
     observer?.observe({type:'longtask'});
     const next=()=>new Promise(requestAnimationFrame);
     async function sample(count,action=()=>{}) {
      const intervals=[];
      let before=await next();
      for(let i=0;i<count;i++){
       action(i);
       const now=await next();
       intervals.push(now-before);
       before=now;
      }
      return intervals;
     }
     const group=document.querySelector('.cable-choices');
     const [key,fill,replay]=group.querySelectorAll('button');
     const locate=[...document.querySelectorAll('.navigation button')].at(1);
     const fit=[...document.querySelectorAll('.navigation button')].at(2);
     const pulse=await sample(160);
     const selection=await sample(105,i=>{if(i===0)key.click();if(i===32)fill.click();if(i===66)replay.click();});
     const camera=await sample(170,i=>{if(i===0)locate.click();if(i===85)fit.click();});
     await next();
     observer?.disconnect();
     return {pulse,selection,camera,longTasks:tasks};
    });
    const prior=compare[scenario.name]??={settings:scenario,pulse:[],selection:[],camera:[],longTasks:[],passes:[]};
    for (const key of ['pulse','selection','camera','longTasks']) prior[key].push(...data[key]);
    prior.passes.push({pass:pass+1,pulse:summarize(data.pulse),selection:summarize(data.selection),camera:summarize(data.camera),longTaskCount:data.longTasks.length});
   } finally { await context.close(); }
  }
 }
 const results=Object.fromEntries(Object.entries(compare).map(([name,out])=>[name,{
  settings:out.settings,pulse:summarize(out.pulse),selection:summarize(out.selection),camera:summarize(out.camera),
  longTaskCount:out.longTasks.length,passes:out.passes,
 }]));
 const report={capturedAt:new Date().toISOString(),browser:browser.version(),viewport,rounds,
  method:'Three rotated, sequential passes in fresh Chrome contexts. Identical short and long SVG geometry. 160 selected-idle, 105 selection and 170 navigation frame intervals per pass. Headless rAF intervals include browser scheduling. Camera ticks sample Locate and Fit. CSS and Motion choices share the same lab bundle.',results};
 await mkdir(dirname(output),{recursive:true});
 await writeFile(output,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(Object.fromEntries(Object.entries(results).map(([name,value])=>[name,{pulse:value.pulse,selection:value.selection,camera:value.camera,longTaskCount:value.longTaskCount}])),null,2));
} finally { await browser.close(); }
