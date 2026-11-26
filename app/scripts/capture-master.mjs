import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';
const url=process.env.PLAY_ROUTE_TEST_URL||'http://127.0.0.1:4317/';
const out=resolve(process.env.PLAY_ROUTE_CAPTURE||'test-results/master-visual');
const requested=process.env.PLAY_ROUTE_CAPTURE_STAGE||'all';
const shots=join(out,'screenshots'),raw=join(out,'raw');
await mkdir(shots,{recursive:true});await mkdir(raw,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const b=(where,name)=>where.getByRole('button',{name,exact:true});
const tap=(where,name)=>b(where,name).click();
const shot=(page,name)=>page.screenshot({path:join(shots,name+'.png')});
const wait=(page,ms=320)=>page.waitForTimeout(ms);
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const inspector=page=>page.getByRole('complementary',{name:'Inspector panel'});
const canvas=page=>page.getByRole('region',{name:'Diagram canvas'});
const sample=page=>tap(page,'Open Esports Lab sample');
const records=[];
async function capture(stage,name,run,video=false){
  if(requested!=='all'&&requested!==stage)return;
  const context=await browser.newContext({viewport:{width:1680,height:1050},recordVideo:video?{dir:raw,size:{width:1440,height:900}}:undefined});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);
    await run(page);
    if(errors.length)throw new Error(errors.join('\n'));
  }finally{await context.close();}
  if(video)await page.video().saveAs(join(raw,name+'.webm'));
  records.push({stage,name,video});
}
try{
  await capture('A','01-cinematic-locate-fit',async page=>{
    await sample(page);
    await page.locator('.device-card').filter({has:b(page,'Inspect ATEM Main ATEM')}).getByRole('button',{name:/Source: PC CG Main.*SDI 01 OUT.*KEY/}).click();
    await idle(page);
    await wait(page,700);
    await shot(page,'01-cinematic-connection');
    await page.getByRole('button',{name:/Locate destination/}).click();
    await idle(page);
    await wait(page,430);
    await shot(page,'02-exact-destination');
    await page.getByRole('button',{name:/Locate source/}).click();
    await idle(page);
    await wait(page,500);
    await tap(page,'Fit Connection');
    await idle(page);
    await shot(page,'03-fit-connection');
    await wait(page,480);
    await tap(page,'Settings');
    await tap(page,'Motion & Visual Effects');
    await shot(page,'04-approved-settings');
    await page.getByRole('radio',{name:'Reduced',exact:true}).check();
    await tap(page,'Close dialog');
    await shot(page,'05-reduced-motion');
    await wait(page,650);
  },true);
  await capture('A','02-appearance',async page=>{
    await sample(page);
    await tap(page,'Settings');
    const combos=[['Midnight Grid','Plus Jakarta Sans','Default'],['Slate Light','Inter','Large'],['Graphite Blue','Manrope','Small'],['Olive Tech','Plus Jakarta Sans','Default']];
    for(const [index,[theme,font,size]] of combos.entries()){
      await page.getByRole('radio',{name:theme,exact:true}).click();
      await page.getByLabel('Font family').selectOption(font);
      await page.getByLabel('Font size').selectOption(size);
      await page.evaluate(()=>document.fonts.ready);
      await wait(page);
      await shot(page,'theme-0'+(index+1)+'-'+theme.toLowerCase().replaceAll(' ','-'));
    }
    await tap(page,'Close dialog');
    await b(page,'Inspect ATEM Main ATEM').press('Enter');
    await shot(page,'06-inspector-collapsed');
    await tap(inspector(page),'Expand all');
    await shot(page,'07-inspector-expanded');
    await tap(inspector(page),'Collapse all');
    await tap(inspector(page),'Header color');
    await page.locator('.color-wheel').click({position:{x:93,y:71}});
    await shot(page,'08-color-picker');
  });
  await capture('B','03-placement-duplicate-preset',async page=>{
    await tap(page,'New project');
    await page.getByLabel('Find equipment').fill('ATEM 2 M/E Constellation HD');
    await b(page,'Inspect profile ATEM 2 M/E Constellation HD').dragTo(canvas(page),{targetPosition:{x:480,y:400}});
    const card=page.locator('.device-card[data-device-id]').first();
    await card.waitFor();
    await tap(page,'Fit diagram');
    await idle(page);
    await wait(page,500);
    await shot(page,'09-equipment-drop-full');
    const head=await card.locator('.device-head').boundingBox();
    const x=head.x+20,y=head.y+head.height/2;
    await page.keyboard.down('Alt');await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-210,y-105,{steps:24});
    await page.locator('.duplication-ghost').waitFor();
    await shot(page,'10-alt-drag-preview');
    await page.mouse.up();await page.keyboard.up('Alt');
    await wait(page,750);
    await tap(page,'Workstations');
    await tap(page,'Workstation Builder');
    await page.getByRole('dialog').getByLabel('Device name').fill('Example production PC');
    await tap(page,'Add DeckLink');
    await page.getByRole('combobox',{name:'DeckLink 1 · SDI 01',exact:true}).selectOption('output');
    await tap(page,'Save as preset');
    await tap(page,'Save preset');
    await b(page,'Manage Example production PC').waitFor();
    await tap(page,'Manage Example production PC');
    await shot(page,'11-workstation-preset');
    await tap(page,'Cancel');
    await page.locator('.page-scroll button').first().dblclick();
    await page.getByLabel('Page name').fill('Production Desk');
    await page.getByLabel('Page name').press('Enter');
    await wait(page,800);
    await shot(page,'12-page-renamed');
  },true);
  await writeFile(join(out,'visual-check-'+requested+'.json'),JSON.stringify({records,browser:browser.version(),url},null,2)+'\n');
}finally{await browser.close();}
