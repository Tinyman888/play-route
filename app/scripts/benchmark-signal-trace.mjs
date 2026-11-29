import { chromium } from 'playwright';
import { createServer } from 'vite';

const url=process.env.PLAY_ROUTE_TEST_URL ?? 'http://127.0.0.1:4329/';
const origin=new URL(url);
if (origin.hostname!=='127.0.0.1'||origin.port==='4317') throw new Error('Use an isolated loopback preview.');
const loader=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false}});
let browser;
try {
  const [{instantiate},{manufacturerProfiles,videohubProfiles},{newProject},{decodeProject}]=await Promise.all([
    'hardware','manufacturers','model','portable',
  ].map(module=>loader.ssrLoadModule('/src/domain/'+module+'.ts')));
  const project=newProject(), pageData=project.pages[0];
  const da=manufacturerProfiles.find(profile=>profile.id==='mini-converter-sdi-distribution');
  const devices=Array.from({length:200},(_,i)=>({...instantiate(i<160?da:videohubProfiles[0],
    {x:i%10*760,y:Math.floor(i/10)*420},[]),code:'TRACE-'+(i+1)}));
  const end=(index,key)=>({deviceId:devices[index].id,portId:devices[index].ports.find(port=>port.key===key).id});
  const cables=[];
  function link(source,output,target,input) {
    cables.push({id:'trace-wire-'+cables.length,signal:'sdihd',from:end(source,output),to:end(target,input)});
  }
  for (let i=0;i<159;i++) link(i,'sdi-output-1',i+1,'sdi-in');
  for (let i=0;i<241;i++) link(1+i%159,'sdi-output-'+(2+Math.floor(i/159)),160+i%40,'sdi-input-'+(1+Math.floor(i/40)));
  Object.assign(pageData,{devices,cables});
  decodeProject(project);

  browser=await chromium.launch({channel:'chrome'});
  const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.goto(url);
  await page.getByLabel('Import project file').setInputFiles({
    name:'synthetic-200-400-trace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project)),
  });
  await page.locator('[data-hit-wire=trace-wire-0]').press('Enter',{timeout:30000});
  const start=page.getByRole('button',{name:'Trace Signal',exact:true});
  await start.waitFor();
  const result=await page.evaluate(async()=>{
    const measure=async(action,expected)=>{
      let before=performance.now();
      const dom=await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>{observer.disconnect();reject(new Error('Trace did not reach '+expected+' cables'));},5000);
        const observer=new MutationObserver(()=>{
          const status=document.querySelector('.signal-trace [role=status]')?.textContent;
          if (!status?.startsWith(expected+' traced cables')) return;
          clearTimeout(timeout);observer.disconnect();resolve(performance.now()-before);
        });
        observer.observe(document.querySelector('main'),{subtree:true,childList:true,characterData:true,attributes:true});
        before=performance.now();action();
      });
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      return dom;
    };
    const button=[...document.querySelectorAll('.inspect-scroll button')].find(item=>item.textContent.trim()==='Trace Signal');
    if (!button) throw new Error('Trace action unavailable');
    const coldMs=await measure(()=>button.click(),400);
    const direction=document.querySelector('.signal-trace select');
    function choose(value) {
      direction.value=value;
      direction.dispatchEvent(new Event('change',{bubbles:true}));
    }
    const warm=[];
    for (let i=0;i<24;i++) {
      await measure(()=>choose('upstream'),1);
      warm.push(await measure(()=>choose('downstream'),400));
    }
    const count=document.querySelectorAll('.wire[data-signal-traced=true]').length;
    return {coldMs,warm,count};
  });
  if(result.count!==400) throw new Error('Expected all 400 cables highlighted, got '+result.count);
  const sorted=result.warm.toSorted((a,b)=>a-b);
  const pct=percentile=>Number(sorted[Math.ceil(percentile*sorted.length)-1].toFixed(2));
  console.log(JSON.stringify({fixture:{devices:devices.length,cables:cables.length},chrome:browser.version(),
    renderedTraceCables:result.count,coldClickToDomMs:Number(result.coldMs.toFixed(2)),
    warmDownstreamClickToDomMs:{samples:sorted.length,median:pct(.5),p95:pct(.95),max:pct(1)},
    method:'Headless Chrome, Reduced Motion, UI event to committed trace status DOM. No paint or import timing.'}));
} finally {
  await browser?.close();
  await loader.close();
}
