import { chromium } from 'playwright';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';

const url=process.env.PLAY_ROUTE_TEST_URL||'http://127.0.0.1:4320';
const out=resolve(process.env.PLAY_ROUTE_SCREENSHOT_DIR||'screenshots');
const videoDir=resolve(process.env.PLAY_ROUTE_VIDEO_DIR||join(out,'video-raw'));
await mkdir(out,{recursive:true});await mkdir(videoDir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const click=(page,name)=>page.getByRole('button',{name,exact:true}).click();
const stage=page=>page.locator('.canvas-stage');
const hold=(page,ms=770)=>page.waitForTimeout(ms);
const snap=(page,name)=>page.screenshot({path:join(out,name+'.png')});
const only=process.env.PLAY_ROUTE_CAPTURE_SECTION;
const results=[];

async function section(name,fn,{mode='dark',mobile=false,video=false}={}) {
  if(only&&name!==only)return;
  const viewport=mobile?{width:390,height:850}:{width:1680,height:980};
  const context=await browser.newContext({viewport,colorScheme:mode,deviceScaleFactor:1,
    hasTouch:mobile,isMobile:mobile,recordVideo:video?{dir:videoDir,size:{width:1440,height:840}}:undefined});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(8500);
  try{
    await page.goto(url);
    await fn(page);
    const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth}));
    if(layout.width!==layout.documentWidth||errors.length) throw new Error(name+' '+JSON.stringify({errors,layout}));
    results.push({name,mode,viewport,errors,noOverflow:true});
  }finally{
    const recording=page.video();
    await context.close();
    if(recording) await rename(await recording.path(),join(videoDir,name+'.webm'));
  }
}

async function inspect(page,name,search=name){
  await page.getByLabel('Find equipment').fill(search);
  await click(page,'Inspect profile '+name);
}

try {
  await section('01-motion',async page=>{
    await click(page,'Open Control Room sample');
    await stage(page).waitFor();
    await page.getByText('Saved locally',{exact:true}).waitFor(); await hold(page,250); await snap(page,'01-control-room');
    await click(page,'Motion & Visual Effects');
    await page.getByRole('checkbox',{name:'Focus Mode',exact:true}).check();
    await page.getByRole('radio',{name:'Enhanced',exact:true}).check();
    await snap(page,'03-motion-settings');
    await hold(page,1000);
    await click(page,'Close dialog');
    await page.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*DeckLink 1/}).click();
    await page.locator('.wire-selected .wire-flow animateMotion').waitFor({state:'attached'});
    await hold(page,480);await snap(page,'02-focus-pulse-and-locate');
    await hold(page,1750);
    await click(page,'Fit diagram');
    await hold(page,900);
    const head=page.getByRole('button',{name:/Inspect PC CG Main/});
    const box=await head.boundingBox();
    await page.mouse.move(box.x+box.width/2,box.y+20);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width/2+90,box.y+68,{steps:18});
    await hold(page,570);
    await page.mouse.up();
    await click(page,'Fit diagram');
    await hold(page,650);
    await page.getByRole('link',{name:'Play Route home'}).click();
    await click(page,'New project');
    await page.locator('.legacy-equipment summary').click();
    for(const [name,x,y] of [['HDMI Source',220,240],['HDMI Display',530,305],['SDI Monitor',785,380]]){
      await click(page,'Place '+name);
      await stage(page).click({position:{x,y}});
      await hold(page,300);
    }
    await click(page,'SRC-01 HDMI OUT');
    await click(page,'MON-01 SDI IN');
    await page.locator('.device-port.invalid').waitFor({state:'attached'});
    await snap(page,'04-invalid-connection');
    await hold(page,930);
    const target=await page.getByRole('button',{name:'DSP-01 HDMI IN',exact:true}).boundingBox();
    const at={x:target.x-1,y:target.y+target.height/2};
    await page.mouse.move(at.x,at.y);
    await page.locator('.device-port.magnetic').waitFor({state:'attached'});
    await snap(page,'05-magnetic-snap');
    await hold(page,780);await page.mouse.click(at.x,at.y);
    await hold(page,950);
  },{video:true});

  await section('02-katalog',async page=>{
    await click(page,'Open Control Room sample');
    await page.getByText('Saved locally',{exact:true}).waitFor(); await snap(page,'06-equipment-library');
    for(const [name,file] of [
      ['ATEM 2 M/E Constellation HD','07-atem-2me'],
      ['ATEM 4 M/E Constellation 4K','08-atem-4me'],
      ['Blackmagic Videohub 20x20 12G','09-videohub-20'],
      ['Blackmagic Videohub 40x40 12G','10-videohub-40'],
      ['Micro Converter BiDirectional SDI/HDMI 12G','11-blackmagic-converter'],
      ['Mini Converter SDI Distribution 4K','12-blackmagic-distributor'],
      ['SD1151-12G','13-avmatrix-distributor'],
    ]) {
      await inspect(page,name);
      await page.getByRole('dialog').waitFor();
      await snap(page,file);
      await hold(page,420);await click(page,'Close dialog');
    }
    await page.getByLabel('Find equipment').fill('');
    await click(page,'Workstations');
    await click(page,'Workstation Builder');
    await page.getByRole('combobox',{name:'Workstation role',exact:true}).selectOption('CG Main');
    await click(page,'Add GPU');
    await click(page,'Add DeckLink');await click(page,'Add DeckLink');
    await page.getByRole('combobox',{name:'Capture card',exact:true}).last().selectOption('decklink-quad-2');
    await page.getByRole('combobox',{name:'DeckLink 1 · SDI 01',exact:true}).selectOption('output');
    await page.getByRole('combobox',{name:'Audio interface model',exact:true}).selectOption('umc202hd');
    await page.getByRole('combobox',{name:'Audio placement',exact:true}).selectOption('standalone');
    await snap(page,'14-workstation-decklink');
    await page.getByRole('heading',{name:/Host interfaces/}).scrollIntoViewIfNeeded();
    await snap(page,'15-workstation-audio');
    await hold(page,1400);await click(page,'Cancel');
    await page.getByRole('button',{name:/Inspect ATEM 2 M\/E Constellation HD/}).click();
    const inspector=page.getByRole('complementary',{name:'Inspector panel'});
    for(const [mode,name] of [['Compact','16-compact'],['Connected','17-connected'],['Full','18-full-io']]){
      await click(inspector,mode);
      if(mode==='Full') await page.getByLabel('Canvas port page').selectOption('1');
      await hold(page,500);await snap(page,name);
    }
  },{video:true});

  await section('03-builder',async page=>{
    await click(page,'New project');
    await click(page,'My Equipment');await click(page,'Device Builder');
    await page.getByRole('textbox',{name:'Equipment name',exact:true}).fill('Lab Video Router');
    await page.getByRole('dialog').getByRole('textbox',{name:'Manufacturer',exact:true}).fill('PlayMedia Lab');
    await click(page,'Add Port Group');
    await page.getByRole('textbox',{name:'Group name',exact:true}).fill('Video outputs');
    await page.getByRole('textbox',{name:'Naming prefix',exact:true}).fill('FEED');
    await page.getByRole('combobox',{name:'Connector type',exact:true}).selectOption('HDMI');
    await page.getByRole('combobox',{name:'Port direction',exact:true}).selectOption('output');
    await page.getByRole('combobox',{name:'Primary signal profile',exact:true}).selectOption('hdmi');
    await page.getByRole('spinbutton',{name:'Quantity',exact:true}).fill('2');
    await snap(page,'19-device-builder-preview');
    await hold(page,1100);
    await click(page,'Save and place');
    await stage(page).click({position:{x:223,y:260}});
    await snap(page,'20-my-equipment');
    await click(page,'Hardware Devices');
    await page.locator('.legacy-equipment summary').click();
    await click(page,'Place HDMI Display');await stage(page).click({position:{x:720,y:305}});
    await page.getByRole('button',{name:/Inspect Lab Video Router/}).click();
    await click(page,'Use port FEED 02');await click(page,'Choose port');
    await page.getByRole('dialog').getByRole('button',{name:/DSP-01 · HDMI IN/}).click();
    await click(page,'My Equipment');await click(page,'Manage Lab Video Router');
    await page.getByRole('spinbutton',{name:'Quantity',exact:true}).fill('1');
    await click(page,'Save to My Equipment');
    await page.getByRole('button',{name:/Inspect Lab Video Router/}).click();
    await click(page,'Update to profile v2');
    await snap(page,'21-impact-review');
    await hold(page,900);
    await page.getByRole('combobox',{name:'Remap FEED 02',exact:true}).selectOption({label:'FEED 01 · output · HDMI'});
    await hold(page,950);
    await click(page,'Apply hardware changes');
    await hold(page,650);await click(page,'Undo');await hold(page,640);await click(page,'Redo');
    await hold(page,850);
  },{video:true});

  await section('04-light',async page=>{
    await click(page,'Open Control Room sample');
    await page.getByRole('button',{name:/Inspect ATEM 2 M\/E Constellation HD/}).click();
    await snap(page,'22-light-theme');
  },{mode:'light'});
  await section('05-ponsel',async page=>{
    await click(page,'Open Control Room sample');
    await stage(page).waitFor();
    await snap(page,'23-ponsel-canvas');
    await click(page,'Equipment');
    await hold(page,380);await snap(page,'24-ponsel-katalog');
  },{mobile:true});
  const manifest=join(out,'visual-check.json');
  const before=only?JSON.parse(await readFile(manifest,'utf8')).results.filter(item=>item.name!==only):[];
  await writeFile(manifest,JSON.stringify({browser:browser.version(),results:[...before,...results]},null,2));
} finally {await browser.close();}



