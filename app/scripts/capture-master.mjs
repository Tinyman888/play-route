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
  await capture('C','04-multiple-cable-colors',async page=>{
    await sample(page);
    await idle(page);
    const hit=page.locator('.wire-hit');
    const audio=page.getByRole('button',{name:/Analog audio cable/});
    await hit.first().press('Enter');
    await tap(page,'Edit cable color');
    await page.locator('.color-wheel').click({position:{x:90,y:30}});
    await page.getByLabel('HEX').fill('#f08abc');
    await shot(page,'13-single-cable-color');
    await tap(page,'Save cable color');
    await hit.nth(1).press('Shift+Enter');
    await audio.press('Shift+Enter');
    await wait(page,550);
    await shot(page,'14-multiple-connections');
    await tap(page,'Edit selected colors');
    await page.getByLabel('HEX').fill('#e8a7ea');
    await shot(page,'15-batch-color-picker');
    await tap(page,'Apply color');
    await wait(page,800);
    await shot(page,'16-batch-color-applied');
    await tap(page,'Undo');
    await wait(page,450);
    await tap(page,'Redo');
    await wait(page,750);
  },true);
  await capture('D','05-intelligent-routing',async page=>{
    await tap(page,'Open Arena Signal Rehearsal');
    await idle(page);
    const dl=page.waitForEvent('download');
    await tap(page,'Download project JSON');
    await (await dl).saveAs(join(out,'Arena Signal Rehearsal.playroute.json'));
    await page.locator('.wire-hit').first().press('Enter');
    await shot(page,'17-arena-parallel-routes');
    await wait(page,730);
    await tap(page,'Routing Exercises');
    await idle(page);
    const routes=page.locator('.wire-hit');
    await routes.nth(0).press('Enter');
    await tap(page,'Fit Connection');
    await idle(page);await wait(page,550);
    await shot(page,'18-reverse-rounded-path');
    await routes.nth(1).press('Enter');
    await tap(page,'Fit Connection');
    await idle(page);await wait(page,500);
    await shot(page,'19-obstacle-detour');
    await tap(page,'Fit diagram');
    await idle(page);
    await routes.nth(2).press('Enter');
    await page.locator('[data-connection-route=blocked]').waitFor();
    await shot(page,'20-blocked-route');
    await wait(page,700);
    const rect=await b(page,'Inspect Move this panel to clear the port TEST-BLOCK').boundingBox();
    const zoom=Number(await canvas(page).getAttribute('data-zoom'));
    const x=rect.x+22,y=rect.y+rect.height/2;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x,y-290*zoom,{steps:30});await page.mouse.up();
    await routes.nth(2).press('Enter');await page.locator('[data-connection-route=routed]').waitFor();
    await shot(page,'21-route-cleared');
    await wait(page,850);
  },true);
  await capture('D','06-dense-200-400',async page=>{
    const devices=Array.from({length:200},(_,index)=>({
      id:'bench-'+index,templateId:'fixture',name:'Video station '+(index+1),code:'V-'+(index+1),category:'Station',
      at:{x:(Math.floor(index/2)%8*2+index%2)*830,y:Math.floor(index/16)*345},
      ports:Array.from({length:8},(_,p)=>({id:'p-'+index+'-'+p,label:(p<4?'IN ':'OUT ')+(p%4+1),role:p<4?'input':'output',
        side:p<4?'left':'right',order:p%4,connector:'HDMI',capabilities:['hdmi'],capacity:1})),
    }));
    const cables=devices.flatMap((device,index)=>index%2?[]:Array.from({length:4},(_,p)=>({
      id:'c-'+index+'-'+p,from:{deviceId:device.id,portId:device.ports[p+4].id},to:{deviceId:devices[index+1].id,portId:devices[index+1].ports[p].id},
      signal:'hdmi',...(p===1?{color:'#8ce6bf'}:p===2?{color:'#eb9dfe'}:{}),
    })));
    const project={schemaVersion:4,id:'recording-fixture',title:'200 Devices / 400 Cables',revision:0,pages:[{id:'stress',title:'Rack Lanes',devices,cables}]};
    await page.getByLabel('Import project file').setInputFiles({name:'rack-lanes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    await canvas(page).waitFor();await idle(page);await wait(page,500);
    await shot(page,'22-dense-200-400');
    const hits=page.locator('.wire-hit');
    await hits.first().press('Enter');await hits.nth(1).press('Shift+Enter');await hits.nth(2).press('Shift+Enter');
    await shot(page,'23-dense-connection-selection');
    await wait(page,550);
    await hits.nth(1).press('Enter');await tap(page,'Fit Connection');await idle(page);await wait(page,800);
    await shot(page,'24-dense-fit-connection');
    await tap(page,'Fit diagram');await idle(page);await wait(page,550);
  },true);
  await capture('E','07-preset-reuse-and-paste',async page=>{
    await tap(page,'New project');
    await tap(page,'Workstations');
    await tap(page,'Workstation Builder');
    await page.getByRole('dialog').getByLabel('Device name').fill('Rehearsal observer station');
    await tap(page,'Add DeckLink');
    await tap(page,'Save as preset');await tap(page,'Save preset');
    const preset=b(page,'Inspect profile Rehearsal observer station');
    await preset.dragTo(canvas(page),{targetPosition:{x:295,y:260}});
    await preset.dragTo(canvas(page),{targetPosition:{x:855,y:565}});
    await tap(page,'Fit diagram');await idle(page);await wait(page,450);
    await shot(page,'25-two-independent-preset-instances');
    const head=page.locator('.device-card[data-device-id] .device-head').first();
    await head.press('Enter');await page.keyboard.press('Control+c');
    await tap(page,'Add page');
    await page.keyboard.press('Control+v');
    await page.locator('.device-card[data-device-id]').waitFor();
    await tap(page,'Fit diagram');await idle(page);await wait(page,450);
    await shot(page,'26-copy-paste-between-pages');
    await page.locator('.page-scroll button').last().dblclick();
    await page.getByLabel('Page name').fill('Observer Backup');
    await page.getByLabel('Page name').press('Enter');
    await wait(page,550);
  },true);
  await capture('F','08-endpoint-and-deselection',async page=>{
    await tap(page,'Open Arena Signal Rehearsal');
    await idle(page);
    await page.locator('.wire-hit').first().press('Enter');
    await tap(page,'Fit Connection');await idle(page);
    await page.getByRole('button',{name:/Locate source/}).click();await idle(page);await wait(page,700);
    await shot(page,'27-port-highlight-before-deselection');
    await page.keyboard.press('Escape');
    await page.getByText('Nothing selected',{exact:true}).waitFor();
    await wait(page,450);
    await shot(page,'28-port-highlight-cleared');
    await tap(page,'Fit diagram');await idle(page);await wait(page,600);
  },true);
  await writeFile(join(out,'visual-check-'+requested+'.json'),JSON.stringify({records,browser:browser.version(),url},null,2)+'\n');
}finally{await browser.close();}
