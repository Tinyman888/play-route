import { chromium } from 'playwright';
import { mkdir,writeFile } from 'node:fs/promises';
import { join,resolve } from 'node:path';

const url=process.env.PLAY_ROUTE_TEST_URL||'http://127.0.0.1:4317';
const output=resolve(process.env.PLAY_ROUTE_CAPTURE||'test-results/advanced-visual');
const stage=process.env.PLAY_ROUTE_CAPTURE_STAGE||'editing';
const pictures=join(output,'screenshots'),videos=join(output,'raw');
await mkdir(pictures,{recursive:true});await mkdir(videos,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const tap=(page,name)=>button(page,name).click();
const shot=(page,name)=>page.screenshot({path:join(pictures,name+'.png')});
const pause=(page,ms=420)=>page.waitForTimeout(ms);
const canvas=page=>page.locator('.canvas-stage');
const wire=(page,id)=>page.locator('[data-hit-wire="'+id+'"]');
const idle=page=>page.waitForFunction(()=>document.querySelector('.canvas-stage')?.dataset.camera==='idle');
const recordings=[];

function editingFixture(){
  const device=(id,name,x,y,labels,input=false,signal='hdmi')=>({id,templateId:'example',code:id.toUpperCase(),name,category:input?'Display':'Computer',
    at:{x,y},ports:labels.map((label,index)=>({id:id+'-'+index,label,role:input?'input':'output',side:input?'left':'right',
      connector:signal==='hdmi'?'HDMI':'BNC',capacity:1,order:index,capabilities:[signal]}))});
  const source=device('gfx','Graphics workstation',80,80,['OUT A','OUT B','OUT C']);
  const monitor=device('dsp','Program display',780,90,['IN A','IN B','IN C'],true);
  const sdi=device('sdi','SDI-only monitor',780,460,['SDI IN'],true,'sdi3g');
  const spare=device('obs','Backup workstation',80,450,['BACKUP OUT']);
  return {schemaVersion:4,id:'editing-sample',title:'Connection Editing Rehearsal',revision:0,presentation:{modes:{dsp:'compact'}},pages:[{
    id:'production',title:'Production',devices:[source,monitor,spare,sdi],cables:[0,1].map(i=>({id:'line-'+i,
      from:{deviceId:source.id,portId:'gfx-'+i},to:{deviceId:monitor.id,portId:'dsp-'+i},signal:'hdmi',label:i?'Backup':'Graphics',color:i?'#77d6ae':'#f093ba'})),
  }]};
}
async function capture(name,actions){
  const context=await browser.newContext({viewport:{width:1630,height:960},recordVideo:{dir:videos,size:{width:1440,height:848}}});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{await page.goto(url);await actions(page);if(errors.length)throw Error(errors.join('\n'));}
  finally{await context.close();}
  await page.video().saveAs(join(videos,name+'.webm'));recordings.push(name);
}
async function dragEnd(page,endpoint){
  const box=await button(page,'Drag destination endpoint').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await button(page,'Cancel reconnection').waitFor();
  await pause(page,200);
  const port=await page.locator('button[data-port-id="'+endpoint+'"]').boundingBox();
  await page.mouse.move(port.x+port.width/2,port.y+port.height/2,{steps:16});
}
try{
 if(stage==='editing'){
  await capture('01-reconnect-and-swap',async page=>{
    await page.getByLabel('Import project file').setInputFiles({name:'editing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(editingFixture()))});
    await canvas(page).waitFor();await idle(page);
    await wire(page,'line-0').press('Enter');await shot(page,'01-endpoint-handles');
    await wire(page,'line-0').press('Shift+F10');await shot(page,'02-single-cable-menu');await page.keyboard.press('Escape');
    await dragEnd(page,'sdi-0');await shot(page,'03-incompatible-port');await page.mouse.up();
    if(await page.getByRole('dialog',{name:'Converter Required'}).count())await tap(page,'Cancel');else await tap(page,'Dismiss message');
    await dragEnd(page,'dsp-1');await shot(page,'04-occupied-port');await page.mouse.up();await tap(page,'Cancel');
    await dragEnd(page,'dsp-2');await shot(page,'05-revealed-compatible-port');await page.mouse.up();await pause(page);
    await tap(page,'Change Source');await page.getByLabel('Find equipment or port').fill('BACKUP OUT');await shot(page,'06-search-port-selector');
    await page.getByRole('button',{name:/BACKUP OUT.*Available/}).click();
    await wire(page,'line-1').press('Shift+Enter');await tap(page,'Swap Destinations');await shot(page,'07-swap-destinations');await tap(page,'Confirm swap');await pause(page);
    await wire(page,'line-1').press('Shift+F10');await page.getByRole('button',{name:'Delete Selected Connections',exact:true}).click();
    await shot(page,'08-delete-selected-confirmation');await tap(page,'Cancel');await pause(page,700);
  });
  await capture('02-workstation-and-clipboard',async page=>{
    await tap(page,'New project');await tap(page,'Workstations');await tap(page,'Workstation Builder');
    await page.getByLabel('Device name').fill('Rehearsal Graphics Workstation');await tap(page,'Add DeckLink');
    await page.getByLabel('Preset name').fill('Graphics Desk Hardware');await page.getByLabel('Preset name').scrollIntoViewIfNeeded();
    await shot(page,'09-save-workstation-preset');await tap(page,'Save Preset & Add to Canvas');
    await button(page,'Inspect profile Graphics Desk Hardware').waitFor();await shot(page,'10-workstation-preset-library');
    await canvas(page).click({position:{x:505,y:300}});
    await tap(page,'Fit diagram');await idle(page);
    await page.locator('.device-head').press('Shift+F10');await shot(page,'11-node-context-menu');
    await page.getByRole('button',{name:/Copy Node/}).click();
    await tap(page,'Add page');await canvas(page).press('Shift+F10');
    await shot(page,'12-clipboard-modes');await page.keyboard.press('Escape');
    await canvas(page).press('Control+Shift+v');await pause(page,700);
  });
 }
 if(stage==='conversion'){
  const open=async page=>{
    await tap(page,'Open Arena Signal Rehearsal');await canvas(page).waitFor();
    await tap(page,'Converter & Fiber Workshop');await idle(page);await pause(page,500);
  };
  const port=async(page,name)=>button(page,name).press('Enter');
  await capture('03-smart-converter-assisted-workflows',async page=>{
    await open(page);
    await port(page,'CFS-UHD HDMI OUT');await port(page,'CFS-SW SDI IN 02');
    await page.getByRole('alert').getByText(/No verified converter path/).waitFor();
    await shot(page,'13-unsupported-uhd-format');await pause(page,800);
    await page.keyboard.press('Escape');
    await port(page,'CFS-PC HDMI OUT');await port(page,'CFS-SW SDI IN 02');
    const confirm=page.getByRole('dialog',{name:'Converter Required'});
    await confirm.getByRole('radio',{name:/Blackmagic Design.*HDMI to SDI 3G/}).check();
    await shot(page,'14-converter-recommendation');await pause(page,900);
    await tap(page,'Insert converter');await pause(page,650);
    await shot(page,'15-hdmi-to-sdi-inserted');
    await port(page,'CFS-SW SDI PROGRAM');await port(page,'CFS-MON HDMI IN');
    await confirm.getByRole('radio',{name:/Blackmagic Design.*SDI to HDMI 3G/}).check();
    await tap(page,'Insert converter');await pause(page,650);
    await shot(page,'16-sdi-to-hdmi-inserted');
    await tap(page,'Undo');await tap(page,'Undo');await pause(page,350);
    await page.getByRole('button',{name:'Inspect Observer PC CFS-PC',exact:true}).press('Enter');
    await tap(page,'Expand all');await tap(page,'Set Video Format for HDMI OUT');
    await page.getByLabel('Declared video format').selectOption('');await tap(page,'Save');
    await port(page,'CFS-PC HDMI OUT');await port(page,'CFS-SW SDI IN 02');
    await confirm.getByText(/Conditional/).first().waitFor();
    await shot(page,'17-conditional-format');await pause(page,850);await tap(page,'Cancel');
  });
  await capture('04-fiber-link-and-module-review',async page=>{
    await open(page);
    const link=page.getByRole('button',{name:/Connection from .*SDI STAGE.* to .*SDI IN/});
    let copper=link;
    if(await link.count()===0)copper=page.locator('.wire-hit').nth(3);
    await copper.press('Enter');
    await tap(page,'Convert to Fiber Link');
    const dialog=page.getByRole('dialog',{name:'Convert to Fiber Link'});
    await dialog.getByRole('radio',{name:/Blackmagic Design.*Blackmagic 3G-SDI SFP Optical Module/}).check();
    await dialog.getByLabel('Planned fiber length (metres)').fill('850');
    await shot(page,'18-fiber-plan');await pause(page,950);await tap(page,'Insert fiber link');await pause(page,650);
    await tap(page,'Fit Connection');await idle(page);await pause(page,550);
    await shot(page,'19-completed-fiber-link');
    await page.getByRole('button',{name:/^Inspect Mini Converter Optical Fiber 12G MC$/}).press('Enter');
    await tap(page,'Configure Optical Module');await shot(page,'20-optical-module-settings');await pause(page,700);
    await page.getByLabel('Installed module').selectOption('');await tap(page,'Review module change');
    await shot(page,'21-module-removal-review');await pause(page,650);await tap(page,'Cancel');
    await tap(page,'Fit diagram');await idle(page);
    await port(page,'CFS-TX OPTICAL OUT');await port(page,'CFS-WRONG OPTICAL IN');
    await page.getByRole('alert').getByText(/has not been verified/).waitFor();
    await shot(page,'22-optical-pairing-rejection');await pause(page,750);await page.keyboard.press('Escape');
    await tap(page,'Cable & Media');await shot(page,'23-cable-media-library');await pause(page,650);
  });
 }
 await writeFile(join(output,'capture.json'),JSON.stringify({url,stage,chrome:browser.version(),recordings},null,2)+'\n');
}finally{await browser.close();}
