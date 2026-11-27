import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const url=process.env.PLAY_ROUTE_TEST_URL??'http://127.0.0.1:4317';
const before=process.env.PLAY_ROUTE_CAPTURE_BASELINE;
const filter=process.env.PLAY_ROUTE_CAPTURE_MATCH;
const output=resolve(process.env.PLAY_ROUTE_CAPTURE??'test-results/hardware-visual');
const pictures=join(output,'screenshots'),videos=join(output,'recordings'),raw=join(output,'raw');
await Promise.all([pictures,videos,raw].map(path=>mkdir(path,{recursive:true})));
const browser=await chromium.launch({channel:'chrome'});
const viewport={width:1700,height:1050};
const b=(page,name)=>page.getByRole('button',{name,exact:true});
const tap=(page,name)=>b(page,name).click();
const wait=(page,ms=650)=>page.waitForTimeout(ms);
const shot=async(page,name)=>{await wait(page);await page.screenshot({path:join(pictures,name+'.png')});};
const canvas=page=>page.locator('.canvas-stage');
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const wires=page=>page.locator('[data-hit-wire]');
const adapter=page=>page.locator('[data-adapter-indicator]');
const physical=page=>page.getByRole('region',{name:'Physical connection'});
const workstation=page=>b(page,'Inspect Workshop CG workstation HW-CG');
const groups=(page,name)=>page.getByRole('region',{name,exact:true});
const heading=(page,title)=>page.getByRole('dialog',{name:title,exact:true});
const search=(page,value)=>page.getByLabel('Find equipment').fill(value);

async function openWorkshop(page){
  await tap(page,'Open Arena Signal Rehearsal');
  await tap(page,'Hardware & Connector Workshop');
  await canvas(page).waitFor();
  await tap(page,'Fit diagram');await idle(page);await wait(page,400);
  assert.equal(await wires(page).count(),2);
}
async function mappedWorkstation(page){
  await workstation(page).press('Enter');
  await page.locator('.physical-port-map summary').click();
}
async function focusAdaptedRoute(page){
  await wires(page).last().press('Enter');
  await physical(page).getByText(/Passive adaptation/).waitFor();
  await tap(page,'Fit Connection');await idle(page);
}
async function usePort(page,name){
  await page.getByRole('button',{name,exact:true}).press('Enter');
}
async function capture(name,run){
  if(filter&&!name.startsWith(filter))return;
  const context=await browser.newContext({viewport,recordVideo:{dir:raw,size:{width:1600,height:988}}});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(10500);page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);await run(page);await wait(page,1000);
    assert.deepEqual(errors,[]);
  }finally{await context.close();}
  await page.video().saveAs(join(videos,name+'.webm'));
  console.log('Recorded '+name);
}

try{
  if(before&&(!filter||filter==='01')){
    const context=await browser.newContext({viewport});
    const page=await context.newPage();await page.goto(before);
    await tap(page,'New project');await search(page,'ATEM');
    await b(page,'Inspect profile ATEM 4 M/E Constellation 4K').waitFor();
    await shot(page,'01-library-before-m312');await context.close();
  }
  await capture('01-equipment-discovery',async page=>{
    await tap(page,'New project');await search(page,'ATEM');
    await b(page,'Inspect profile ATEM 4 M/E Constellation 4K').waitFor();
    await shot(page,'02-library-after-atem-hd-4k');
    await search(page,'Fiber');await b(page,'Inspect profile FE1121 TX').waitFor();await shot(page,'03-search-fiber');
    await search(page,'DeckLink');await b(page,'Inspect profile DeckLink IP HD Optical').scrollIntoViewIfNeeded();
    await shot(page,'04-search-decklink');
    await search(page,'Bidirectional');await page.locator('.hardware-item').first().waitFor();await shot(page,'05-search-bidirectional');
    await tap(page,'Cable & Media');await search(page,'breakout');await shot(page,'06-adapters-breakout-library');
  });
  await capture('02-decklink-configuration',async page=>{
    await openWorkshop(page);await shot(page,'07-hardware-and-connector-workshop');
    await tap(page,'Workstations');await tap(page,'Workstation Builder');
    await tap(page,'Add DeckLink');await tap(page,'Add DeckLink');
    const builder=heading(page,'Workstation Builder');
    await builder.getByLabel('DeckLink family').selectOption('Multichannel');
    await builder.getByLabel('Capture card',{exact:true}).last().selectOption('decklink-quad-2');
    await builder.getByLabel('Capture card',{exact:true}).last().scrollIntoViewIfNeeded();
    await shot(page,'08-builder-decklink-families');
    await builder.getByRole('button',{name:'Close dialog'}).click();
    await mappedWorkstation(page);
    const quad=groups(page,'DeckLink 2 · Quad 2');
    await quad.getByRole('button',{name:'Locate physical DeckLink 2 · Quad 2 · SDI 03 IN'}).click();
    await idle(page);await shot(page,'09-physical-port-map');
    await tap(page,'Reset zoom to 100%');await idle(page);
    const inline=b(page,'Change direction for HW-CG · DeckLink 2 · Quad 2 · SDI 03 IN');
    await inline.waitFor({state:'attached'});await shot(page,'10-inline-port-order');
    await inline.press('Enter');await wait(page);
    await quad.getByRole('button',{name:'Configure ports for DeckLink 2 · Quad 2'}).click();
    const quick=heading(page,'Quick Port Configuration');
    await quick.getByRole('button',{name:'Balanced',exact:true}).click();
    await shot(page,'11-quick-port-configuration');
    await quick.getByRole('button',{name:'Cancel',exact:true}).click();
    await tap(page,'Save as preset');
    await page.getByLabel('Preset name').fill('Workshop patch preset');
    await tap(page,'Save preset');
    await tap(page,'Inspect profile Workshop patch preset');await tap(page,'Place on canvas');
    await canvas(page).click({position:{x:250,y:160}});await wait(page);
    await tap(page,'Save as preset');
    await heading(page,'Save workstation preset').getByRole('button',{name:'Update Existing Preset'}).waitFor();
    await shot(page,'12-workstation-preset-update');
    await heading(page,'Save workstation preset').getByRole('button',{name:'Cancel',exact:true}).click();
  });
  await capture('03-safe-direction-change',async page=>{
    await openWorkshop(page);await focusAdaptedRoute(page);
    await tap(page,'Reset zoom to 100%');await idle(page);
    const inline=b(page,'Change direction for HW-CG · DeckLink 2 · Quad 2 · SDI 01 OUT');
    await inline.press('Enter');
    const review=heading(page,'Change port direction?');
    await review.waitFor();await shot(page,'13-connected-direction-review');
    await review.getByRole('button',{name:'Cancel',exact:true}).click();
    assert.equal(await wires(page).count(),2);await wait(page);
    await inline.press('Enter');
    await review.getByRole('checkbox',{name:'Disconnect 1 affected cable'}).check();
    await shot(page,'14-confirm-port-change');await tap(page,'Disconnect & Change');
    await wait(page);assert.equal(await wires(page).count(),1);
    await tap(page,'Undo');await wait(page);
    assert.equal(await wires(page).count(),2);await shot(page,'15-undo-restored-cable');
  });
  await capture('04-smart-connector-adaptation',async page=>{
    await openWorkshop(page);await focusAdaptedRoute(page);
    await adapter(page).waitFor();await shot(page,'16-din-bnc-indicator-inspector');
    await tap(page,'Settings');await tap(page,'Canvas & Interaction');
    await page.getByLabel('Show Adapter Indicators').uncheck();await shot(page,'17-adapter-visibility-setting');
    await tap(page,'Close dialog');await wait(page);
    assert.equal(await adapter(page).count(),0);
    await tap(page,'Settings');await tap(page,'Canvas & Interaction');
    await page.getByLabel('Show Adapter Indicators').check();await tap(page,'Close dialog');
    await tap(page,'Change Destination');
    const picker=heading(page,'Change Destination');
    await picker.getByLabel('Find equipment or port').fill('HW-DIN SDI 01');
    await picker.getByRole('button',{name:/SDI 01.*Available/}).click();
    await wait(page);assert.equal(await adapter(page).count(),0);
    await shot(page,'18-matching-connectors-after-reconnect');
    await tap(page,'Undo');await adapter(page).waitFor();await shot(page,'19-adaptation-after-undo');
  });
  await capture('05-integrated-conversion',async page=>{
    await openWorkshop(page);
    await usePort(page,'HW-CG DeckLink 2 · Quad 2 · SDI 02 OUT');
    await usePort(page,'HW-MON HDMI IN');
    const dialog=heading(page,'Converter Required');
    await dialog.getByRole('radio',{name:/Blackmagic Design.*SDI to HDMI 3G/}).check();
    await shot(page,'20-converter-passive-recommendation');
    await tap(page,'Insert converter');await dialog.waitFor({state:'hidden'});
    assert.equal(await wires(page).count(),4);
    await wires(page).nth(2).press('Enter');await physical(page).getByText(/Passive adaptation/).waitFor();
    await tap(page,'Fit Connection');await idle(page);await shot(page,'21-inserted-converter-adapted-cable');
    await tap(page,'Undo');await wait(page);assert.equal(await wires(page).count(),2);
    await wires(page).last().press('Enter');await tap(page,'Convert to Fiber Link');
    const fiber=heading(page,'Convert to Fiber Link');
    await fiber.getByRole('radio',{name:/AVMATRIX.*FE1121 TX/}).first().check();
    await fiber.getByLabel('Planned fiber length (metres)').fill('400');
    await shot(page,'22-fiber-passive-recommendation');await tap(page,'Insert fiber link');
    await fiber.waitFor({state:'hidden'});assert.equal(await wires(page).count(),4);
    await tap(page,'Fit diagram');await idle(page);await shot(page,'23-fiber-link-installed');
    await tap(page,'Undo');await wait(page);assert.equal(await wires(page).count(),2);
  });
}finally{await browser.close();}
