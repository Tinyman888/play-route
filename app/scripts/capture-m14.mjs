import { chromium } from 'playwright';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';

const url=process.env.PLAY_ROUTE_TEST_URL||'http://127.0.0.1:4317';
const out=resolve(process.env.PLAY_ROUTE_SCREENSHOT_DIR||'screenshots');
const raw=resolve(process.env.PLAY_ROUTE_VIDEO_DIR||join(out,'raw'));
await mkdir(out,{recursive:true});await mkdir(raw,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const checked=[];
const click=(where,name)=>where.getByRole('button',{name,exact:true}).click();
const scope=page=>page.getByRole('complementary',{name:'Inspector panel'});
const view=page=>page.locator('.canvas-stage');
const save=page=>page.getByText('Saved locally',{exact:true}).waitFor();
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const screenshot=async(page,name)=>{await page.waitForTimeout(210);await page.screenshot({path:join(out,name+'.png')});};
const box=(page,code)=>page.locator('.device-card').filter({has:page.getByRole('button',{name:new RegExp('^Inspect .+ '+code+'$')})});

async function scene(name,fn,options={}){
  const viewport=options.viewport||{width:1760,height:1040};
  const context=await browser.newContext({viewport,colorScheme:options.light?'light':'dark',hasTouch:!!options.mobile,isMobile:!!options.mobile,deviceScaleFactor:1,
    recordVideo:options.video?{dir:raw,size:{width:1440,height:850}}:undefined});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(9000);
  try{
    await page.goto(url);
    await fn(page);
    const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth}));
    if(layout.width!==layout.documentWidth||errors.length)throw new Error(name+' '+JSON.stringify({errors,layout}));
    checked.push({name,viewport,errors,noHorizontalOverflow:true});
  }finally{
    const video=page.video();
    await context.close();
    if(video)await rename(await video.path(),join(raw,name+'.webm'));
  }
}

try{
  await scene('01-signal-editing',async page=>{
    await click(page,'Open Esports Lab sample');
    await save(page);
    await screenshot(page,'01-esports-lab');
    const download=page.waitForEvent('download');
    await click(page,'Download project JSON');
    await (await download).saveAs(join(out,'Esports Lab - contoh.btopo.json'));
    await click(page,'Motion & Visual Effects');
    await page.getByRole('checkbox',{name:'Focus Mode',exact:true}).check();
    await click(page,'Close dialog');
    const mapping=box(page,'ATEM').locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*SDI 01 OUT.*KEY/});
    await mapping.click();await idle(page);
    await page.locator('.wire-motion-layer [data-wire-flow-path]').waitFor({state:'attached'});
    await screenshot(page,'02-location-and-animated-key');
    await page.waitForTimeout(950);
    await click(page,'Motion & Visual Effects');
    await page.getByRole('checkbox',{name:'Focus Mode',exact:true}).uncheck();
    await click(page,'Close dialog');
    const cg=box(page,'CG-MAIN');
    await screenshot(page,'03-decklink-signal-labels');
    const label=cg.getByRole('button',{name:'Edit Signal Label · CG-MAIN · DeckLink 1 · SDI 01 OUT',exact:true});
    await label.dblclick();
    const field=page.getByRole('textbox',{name:'Signal Label',exact:true});
    await field.fill('GRAPHICS KEY');
    await screenshot(page,'04-inline-signal-edit');
    await page.waitForTimeout(750);await field.press('Enter');await save(page);
    await screenshot(page,'05-inherited-label-and-cable');
    await page.waitForTimeout(700);
    await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).uncheck();
    await screenshot(page,'06-cable-labels-hidden');
    await page.waitForTimeout(680);
    await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).check();
    await click(cg,'View Port Notes · CG-MAIN · DeckLink 1 · SDI 01 OUT');
    await screenshot(page,'07-port-notes');
    await page.waitForTimeout(1000);await click(page,'Cancel');
    await click(cg,'Inspect PC CG Main CG-MAIN');
    await click(scope(page),'Header color');
    await click(page,'Cyan');
    await screenshot(page,'08-header-color');
    await page.waitForTimeout(600);await click(page,'Save header color');
    await screenshot(page,'09-cyan-header');
    await page.waitForTimeout(850);
  },{video:true});

  await scene('02-full-and-modes',async page=>{
    for(const [model,count,code,name] of [
      ['ATEM 2 M/E Constellation HD',42,'ATEM','10-atem-2me-full'],
      ['ATEM 4 M/E Constellation 4K',83,'ATEM','11-atem-4me-full'],
      ['Blackmagic Videohub 20x20 12G',45,'VH','12-videohub-20-full'],
      ['Blackmagic Videohub 40x40 12G',86,'VH','13-videohub-40-full'],
    ]){
      await page.goto(url);await click(page,'New project');
      await page.getByLabel('Find equipment').fill(model);
      await click(page,'Inspect profile '+model);
      await click(page,'Place on canvas');
      await view(page).click({position:{x:370,y:175}});
      await click(scope(page),'Full');
      await click(page,'Fit diagram');await idle(page);
      const full=box(page,code);
      const actual=await full.locator('[data-patch-port]').count();
      if(actual!==count)throw new Error(model+' shows '+actual+' instead of '+count);
      await screenshot(page,name);
      await page.waitForTimeout(640);
      if(name==='11-atem-4me-full') {
        await page.getByRole('textbox',{name:'Find port',exact:true}).fill('AC POWER 02');
        await click(scope(page),'Locate AC POWER 02');await idle(page);
        await screenshot(page,'14-atem-control-audio-and-power');
        await page.waitForTimeout(750);
      }
    }
    await page.goto(url);await click(page,'Open Esports Lab sample');await save(page);
    const full=box(page,'ATEM');
    await click(full,'Inspect ATEM Main ATEM');
    for(const [mode,name] of [['Connected','15-atem-connected'],['Compact','16-atem-compact'],['Full','17-atem-full-theme-dark']]){
      await click(scope(page),mode);
      await page.getByRole('textbox',{name:'Find port',exact:true}).fill('SDI IN 01');
      await click(scope(page),'Locate SDI IN 01');await idle(page);
      await screenshot(page,name);
      await page.waitForTimeout(820);
    }
  },{video:true,viewport:{width:1760,height:1250}});

  await scene('03-light',async page=>{
    await click(page,'Open Esports Lab sample');await save(page);
    await box(page,'ATEM').locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*SDI 01 OUT/}).click();
    await idle(page);
    await screenshot(page,'18-patch-table-light');
  },{light:true});
  await scene('04-phone',async page=>{
    await click(page,'Open Esports Lab sample');await save(page);
    await screenshot(page,'19-ponsel-diagram');
    await click(page,'Inspector');
    await screenshot(page,'20-ponsel-inspector');
  },{viewport:{width:390,height:850},mobile:true});
  await writeFile(join(out,'visual-check.json'),JSON.stringify({url,browser:browser.version(),checked},null,2)+'\n');
}finally{await browser.close();}
