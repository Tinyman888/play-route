import { expect,test,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { rehearsalDemo } from '../../src/domain/rehearsal-demo';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const port=(page:Page,id:string)=>page.locator('button[data-port-id="'+id+'"]');
const wire=(page:Page,id:string)=>page.locator('[data-hit-wire="'+id+'"]');
const canvas=(page:Page)=>page.locator('.canvas-stage');
const dialog=(page:Page,name:string)=>page.getByRole('dialog',{name,exact:true});
const inspector=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});

function fixture(){
  const device=(id:string,name:string,x:number,y:number,ports:[string,'input'|'output',string,string?][])=>({
    id,templateId:'fixture',code:id.toUpperCase(),name,category:'Test',at:{x,y},ports:ports.map(([label,role,signal,format],order)=>({
      id:id+'-'+order,label,role,connector:signal==='hdmi'?'HDMI':'BNC',side:role==='input'?'left':'right',order,
      capacity:1,capabilities:[signal],format,signalLabel:id==='observer'?'GAME FEED':undefined,
    })),
  });
  const source=device('observer','Observer PC',80,75,[['HDMI OUT','output','hdmi','1080p60']]);
  const ultra=device('uhd','UHD workstation',80,315,[['HDMI OUT','output','hdmi','2160p60']]);
  const switcher=device('sdidesk','Production switcher',720,100,[
    ['SDI IN','input','sdi3g','1080p60'],['SDI PGM','output','sdi3g','1080p60'],['SDI STAGE','output','sdi3g','1080p60'],['SDI SPARE','input','sdi3g','1080p60'],
  ]);
  const monitor=device('screen','HDMI display',1280,90,[['HDMI IN','input','hdmi','1080p60']]);
  const sdi=device('remote','Remote SDI stage',1280,455,[['SDI IN','input','sdi3g','1080p60']]);
  const secondary=device('backup','Backup display',720,455,[['HDMI IN','input','hdmi','1080p60']]);
  return {schemaVersion:4,id:'converter-example',title:'Conversion test bench',revision:0,pages:[{
    id:'bench',title:'Converters',devices:[source,ultra,switcher,monitor,sdi,secondary],
    cables:[{id:'stage-run',from:{deviceId:'sdidesk',portId:'sdidesk-2'},to:{deviceId:'remote',portId:'remote-0'},signal:'sdi3g',label:'Stage feed',color:'#de80ea'}],
  }]};
}
async function file(page:Page,value:unknown){
  await page.getByLabel('Import project file').setInputFiles({name:'workshop.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
  await expect(canvas(page)).toBeVisible();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
}
async function open(page:Page){await page.goto('/');await file(page,fixture());}
async function documentJson(page:Page){
  const download=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  return JSON.parse(await readFile((await(await download).path())!,'utf8'));
}
async function convert(page:Page,from:string,to:string,model:RegExp){
  await port(page,from).click();await port(page,to).click();
  const assist=dialog(page,'Converter Required');
  await expect(assist).toBeVisible();
  await assist.getByRole('radio',{name:model}).check();
  await expect(assist.getByRole('link',{name:/Manufacturer specifications/})).toHaveAttribute('href',/^https:/);
  await button(page,'Insert converter').click();
  await expect(assist).toHaveCount(0);
}
async function dragPorts(page:Page,origin:string,target:string){
  const a=(await port(page,origin).boundingBox())!;
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
  await page.mouse.move(a.x+a.width/2+12,a.y+a.height/2,{steps:4});
  await expect(page.getByRole('status').filter({hasText:'Drag to connect'})).toBeVisible();
  const b=(await port(page,target).boundingBox())!;
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:10});
}

test('new cable drag works both directions and occupied and canceled drops retain the graph',async({page})=>{
  await open(page);
  await dragPorts(page,'observer-0','backup-0');await page.mouse.up();
  await expect(page.locator('[data-wire-id]')).toHaveCount(2);
  await dragPorts(page,'remote-0','sdidesk-1');
  await expect(port(page,'sdidesk-1').locator('..')).toHaveAttribute('data-port-status','occupied');
  await page.mouse.up();await expect(page.getByRole('alert')).toContainText(/capacity|in use/i);
  await expect(page.locator('[data-wire-id]')).toHaveCount(2);
  await dragPorts(page,'observer-0','screen-0');await page.keyboard.press('Escape');await page.mouse.up();
  await expect(page.locator('[data-wire-id]')).toHaveCount(2);
  await dragPorts(page,'sdidesk-3','sdidesk-1');await page.keyboard.press('Escape');await page.mouse.up();
  await button(page,'Undo').click();
  await dragPorts(page,'screen-0','observer-0');await page.mouse.up();
  await expect(page.locator('[data-wire-id]')).toHaveCount(2);
  expect((await documentJson(page)).pages[0].cables.at(-1)).toMatchObject({
    from:{deviceId:'observer',portId:'observer-0'},to:{deviceId:'screen',portId:'screen-0'},signal:'hdmi'
  });
});

test('HDMI to SDI drag identifies a converter and waits for the owner choice',async({page})=>{
  await open(page);
  await dragPorts(page,'sdidesk-0','observer-0');
  await expect(port(page,'observer-0').locator('..')).toHaveAttribute('data-port-status','converter');
  await page.mouse.up();
  const assist=dialog(page,'Converter Required');
  await expect(assist).toBeVisible();
  await expect(page.locator('[data-wire-id]')).toHaveCount(1);
  await assist.getByRole('button',{name:'Cancel',exact:true}).click();
  expect((await documentJson(page)).pages[0].cables).toEqual(fixture().pages[0]!.cables);
});

test('converter selections insert distinct segments in both directions and keep exact data after reload',async({page})=>{
  await open(page);
  await convert(page,'observer-0','sdidesk-0',/Blackmagic Design.*HDMI to SDI 3G/);
  await expect(inspector(page)).toContainText('Converter-derived Signal Label · GAME FEED');
  await convert(page,'sdidesk-1','screen-0',/Blackmagic Design.*SDI to HDMI 3G/);
  await expect(page.locator('[data-wire-id]')).toHaveCount(5);
  const project=await documentJson(page);
  const edited=project.pages[0];
  expect(edited.cables.map((cable:{signal:string})=>cable.signal)).toEqual(['sdi3g','hdmi','sdi3g','sdi3g','hdmi']);
  expect(edited.devices.slice(-2).every((device:{defaultMode:string})=>device.defaultMode==='full')).toBe(true);
  await button(page,'Undo').click();await expect(page.locator('[data-wire-id]')).toHaveCount(3);
  await button(page,'Redo').click();await expect(page.locator('[data-wire-id]')).toHaveCount(5);
  await expect(page.getByText('Saved locally',{exact:true})).toBeVisible();await page.reload();
  expect((await documentJson(page)).pages[0]).toEqual(edited);
});
test('rejects UHD to HD, offers conditional choice for unknown formats and supports guided placement',async({page})=>{
  await open(page);
  await port(page,'uhd-0').click();await port(page,'sdidesk-0').click();
  await expect(page.getByRole('alert')).toContainText('No verified converter path');
  await expect(dialog(page,'Converter Required')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await button(page,'Inspect Observer PC OBSERVER').click();
  await button(page,'Expand all').click();
  await button(page,'Set Video Format for HDMI OUT').click();
  await page.getByLabel('Declared video format').selectOption('');
  await dialog(page,'Video Format').getByRole('button',{name:'Save',exact:true}).click();
  await port(page,'observer-0').click();await port(page,'sdidesk-0').click();
  const assist=dialog(page,'Converter Required');
  await expect(assist).toContainText('Conditional');
  await assist.getByLabel('Converter brand').selectOption('AVMATRIX');
  await assist.getByRole('radio',{name:/Mini SC1221/}).check();
  await assist.getByLabel('Choose placement on the canvas').check();
  await button(page,'Choose positions').click();
  await expect(page.locator('.canvas-banner')).toContainText('Mini SC1221');
  await button(page,'Zoom out').click();await button(page,'Zoom out').click();await button(page,'Zoom out').click();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  const bounds=(await canvas(page).boundingBox())!;
  let clear=false;
  for(const [x,y] of [[.5,.22],[.4,.6],[.55,.7],[.30,.82],[.5,.82],[.7,.82],[.45,.45],[.1,.5]]){
    const location={x:bounds.width*x!,y:bounds.height*y!};
    await canvas(page).hover({position:location});
    if(await page.locator('.conversion-placement-ghost').getAttribute('data-clear')!=='true')continue;
    await canvas(page).click({position:location});clear=true;break;
  }
  expect(clear).toBe(true);
  await expect(page.locator('.canvas-banner')).toHaveCount(0);
  await expect(page.locator('[data-wire-id]')).toHaveCount(3);
});
test('converter assisted reconnection retains the original during cancel and preserves exactly one identity at commit',async({page})=>{
  const source=fixture();
  source.pages[0]!.cables.push({id:'original-hdmi',from:{deviceId:'observer',portId:'observer-0'},to:{deviceId:'backup',portId:'backup-0'},signal:'hdmi',label:'Observer 01',color:'#63aa90'});
  await page.goto('/');await file(page,source);await wire(page,'original-hdmi').press('Enter');
  async function change(){
    await button(page,'Change Destination').click();await page.getByLabel('Find equipment or port').fill('SDI SPARE');
    await page.getByRole('button',{name:/SDI SPARE.*Check converter options/}).click();
    await expect(dialog(page,'Converter Required')).toBeVisible();
  }
  await change();await dialog(page,'Converter Required').getByRole('button',{name:'Cancel',exact:true}).click();
  expect((await documentJson(page)).pages[0].cables).toEqual(source.pages[0]!.cables);
  await change();await page.getByRole('radio',{name:/Blackmagic Design.*HDMI to SDI 3G/}).check();
  await button(page,'Insert converter').click();
  const added=(await documentJson(page)).pages[0].cables;
  expect(added.filter((cable:{id:string})=>cable.id==='original-hdmi')).toHaveLength(1);
  expect(added[1]).toMatchObject({id:'original-hdmi',label:'Observer 01',color:'#63aa90',from:{deviceId:'observer',portId:'observer-0'}});
  expect(added[2].to.portId).toBe('sdidesk-3');
  await button(page,'Undo').click();
  expect((await documentJson(page)).pages[0].cables).toEqual(source.pages[0]!.cables);
});
test('fiber insertion checks length, supports optical colors, and reviews module removal safely',async({page})=>{
  await open(page);await wire(page,'stage-run').press('Enter');
  await inspector(page).getByRole('button',{name:'Convert to Fiber Link'}).click();
  const assist=dialog(page,'Convert to Fiber Link');
  await expect(assist).toBeVisible();
  await assist.getByRole('radio',{name:/Blackmagic Design.*Blackmagic 12G-SDI SFP Optical Module/}).check();
  await assist.getByLabel('Planned fiber length (metres)').fill('7000');
  await button(page,'Insert fiber link').click();
  await expect(assist.getByRole('alert')).toContainText('6,000 m');
  await assist.getByLabel('Planned fiber length (metres)').fill('1500');
  await button(page,'Insert fiber link').click();
  await expect(assist).toHaveCount(0);
  await expect(inspector(page)).toContainText('1,500 m planned');
  await expect(page.locator('.wire.wire-media')).toHaveCount(1);
  const changed=(await documentJson(page)).pages[0];
  expect(changed.cables.map((cable:{signal:string})=>cable.signal)).toEqual(['sdi3g','optical3g','sdi3g']);
  expect(changed.cables[0]).toMatchObject({id:'stage-run',label:'Stage feed',color:'#de80ea'});
  await button(page,'Undo').click();await expect(page.locator('[data-wire-id]')).toHaveCount(1);
  await button(page,'Redo').click();await expect(page.locator('[data-wire-id]')).toHaveCount(3);
  await page.getByRole('button',{name:/^Inspect Mini Converter Optical Fiber 12G MC$/}).press('Enter');
  await button(page,'Configure Optical Module').click();await page.getByLabel('Installed module').selectOption('');
  await button(page,'Review module change').click();
  const review=dialog(page,'Review hardware impact');
  await expect(review).toContainText('Disconnect 1 affected cable');
  await expect(review.getByRole('button',{name:'Apply hardware changes'})).toBeDisabled();
  await review.getByRole('button',{name:'Cancel',exact:true}).click();
  expect((await documentJson(page)).pages[0]).toEqual(changed);
});
test('workshop runs offline and exposes optical mismatch and the Cable & Media shelf',async({page,context})=>{
  await page.goto('/');
  await button(page,'Open Arena Signal Rehearsal').click();
  await context.route('**/*',route=>route.abort()); // All workshop data is already present in the bundle.
  await button(page,'Converter & Fiber Workshop').click();
  await expect(page.locator('[data-wire-id]')).toHaveCount(7);
  await button(page,'Cable & Media').click();
  await expect(page.getByRole('complementary',{name:'Equipment panel'}).getByText('Optical SDI',{exact:true})).toBeVisible();
  const output=page.getByRole('button',{name:'CFS-TX OPTICAL OUT',exact:true});
  const mismatch=page.getByRole('button',{name:'CFS-WRONG OPTICAL IN',exact:true});
  await output.focus();await output.press('Enter');await mismatch.focus();await mismatch.press('Enter');
  await expect(page.getByRole('alert')).toContainText('pairing has not been verified');
});

test('drag rejects an optical pairing or protocol mismatch before adding a cable',async({page})=>{
  const demo=rehearsalDemo();
  for(const [outCode,inCode,protocol,message] of [
    ['CFS-TX','CFS-WRONG','SDI','pairing has not been verified'],
    ['LAB-ETHERNET','HW-RX','Ethernet','Both ports need verified optical modules'],
  ] as const){
    const network={id:'ethernet-test',code:'LAB-ETHERNET',name:'Optical Ethernet fixture',templateId:'test',category:'Network',
      ports:[{id:'test-lc',label:'OPTICAL ETHERNET',role:'output' as const,side:'right' as const,order:0,capacity:1,
        connector:'Fiber LC',capabilities:['ethernet'],optical:{protocol:'Ethernet' as const,connector:'Fiber LC' as const,
          fiber:'Single-mode' as const,topology:'Duplex' as const,pair:'test-network-pair'}}]};
    const devices=[outCode,inCode].map((code,index)=>({
      ...(code===network.code?network:demo.pages.flatMap(page=>page.devices).find(device=>device.code===code)!),
      defaultMode:'full' as const,at:{x:50+index*560,y:100},
    }));
    await page.goto('/');await file(page,{...fixture(),pages:[{id:'optics',title:'Optical validation',devices,cables:[]}]});
    const out=devices[0]!.ports.find(port=>port.optical?.protocol===protocol&&port.role!=='input')!;
    const input=devices[1]!.ports.find(port=>port.optical?.protocol==='SDI'&&port.role==='input')!;
    await dragPorts(page,out.id,input.id);
    await expect(port(page,input.id).locator('..')).toHaveAttribute('data-port-status','incompatible');
    await page.mouse.up();
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.locator('[data-wire-id]')).toHaveCount(0);
  }
});
