import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const [url='http://127.0.0.1:4317/',result='test-results/hardware-preview.json',sample]=process.argv.slice(2);
const marker=await(await fetch(new URL('__play-route-local',url))).text();
assert.equal(marker,'PLAY_ROUTE_M313');
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}});
  const issues=[],origins=new Set();
  page.on('pageerror',error=>issues.push(error.message));
  page.on('request',request=>origins.add(new URL(request.url()).origin));
  const b=name=>page.getByRole('button',{name,exact:true});
  const inspector=page.getByRole('complementary',{name:'Inspector panel'});
  const wire=page.locator('[data-hit-wire]');
  await page.goto(url);
  await b('Open Arena Signal Rehearsal').click();
  await b('Hardware & Connector Workshop').click();
  await page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
  assert.equal(await wire.count(),2);
  if(sample){
    const download=page.waitForEvent('download');
    await b('Download project JSON').click();
    await (await download).saveAs(sample);
  }
  await page.getByLabel('Find equipment').fill('DeckLink Micro Recorder');
  await b('Inspect profile DeckLink Micro Recorder').click();
  await page.getByLabel('Installed breakout').selectOption('sdi');
  await page.getByRole('dialog').getByText('External breakout',{exact:false}).waitFor();
  await b('Close dialog').click();
  await b('Reset zoom to 100%').click();
  const direction='Change direction for HW-CG · DeckLink 2 · Quad 2 · SDI 03 ';
  await b(direction+'IN').press('Enter');
  await b(direction+'OUT').waitFor({state:'attached'});
  await b('Undo').click();await b(direction+'IN').waitFor({state:'attached'});
  const atem=page.getByRole('button',{name:/^Inspect ATEM 2 M\/E Constellation HD HW-ATEM$/});
  await atem.press('Enter');
  await inspector.getByRole('button',{name:'Full',exact:true}).click();
  await b('HW-CG DeckLink 2 · Quad 2 · SDI 02 OUT').press('Enter');
  await b('HW-ATEM SDI IN 03').press('Enter');
  assert.equal(await wire.count(),3);
  await wire.last().press('Enter');
  await page.getByRole('region',{name:'Physical connection'}).getByText('Passive adaptation · DIN → BNC',{exact:true}).waitFor();
  await b('Undo').click();assert.equal(await wire.count(),2);
  await b('Redo').click();assert.equal(await wire.count(),3);
  await b('Undo').click();assert.equal(await wire.count(),2);
  await page.getByText('Saved locally',{exact:true}).waitFor();
  assert.deepEqual(issues,[]);
  assert.deepEqual([...origins],[new URL(url).origin]);
  const databases=await page.evaluate(async()=> (await indexedDB.databases()).map(database=>database.name));
  assert(databases.includes('play-route.local.v1'));
  const report={checkedAt:new Date().toISOString(),url,marker,chrome:browser.version(),isolated:true,workshop:true,reviewedCatalog:true,
    directionChange:true,breakout:true,adaptedConnection:true,undoRedo:true,database:'play-route.local.v1',remoteOrigins:[]};
  await mkdir(dirname(resolve(result)),{recursive:true});
  await writeFile(result,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}finally{await browser.close();}
