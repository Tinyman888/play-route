import { expect,test,type Locator,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { Device } from '../../src/domain/model';

const button=(page:Page|Locator,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const cards=(page:Page)=>page.locator('.device-card[data-device-id]');
const inspector=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});
const dialog=(page:Page)=>page.getByRole('dialog');
async function project(page:Page,sample=false){
  await page.goto('/');await button(page,sample?'Open Esports Lab sample':'New project').click();
}
async function drop(page:Page,from:Locator,x=340,y=140){
  await from.dragTo(stage(page),{targetPosition:{x,y}});
}
async function exportJson(page:Page,control:Locator) {
  const pending=page.waitForEvent('download');await control.click();
  const data=await readFile((await (await pending).path())!);
  return {data,value:JSON.parse(data.toString())};
}
test('library native drag covers active hardware, custom and generic shelves, preserves Full and configurable cancellation',async({page})=>{
  await project(page);
  const find=page.getByLabel('Find equipment');
  await find.fill('ATEM 2 M/E Constellation HD');
  await drop(page,button(page,'Inspect profile ATEM 2 M/E Constellation HD'),300,105);
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toHaveAttribute('data-display-mode','full');
  await expect(cards(page).first().locator('[data-patch-port]')).toHaveCount(42);
  await expect(inspector(page).getByRole('heading',{name:'ATEM 2 M/E Constellation HD'})).toBeVisible();
  await button(page,'Undo').click();await expect(cards(page)).toHaveCount(0);
  await button(page,'Redo').click();await expect(cards(page)).toHaveCount(1);
  await find.fill('DeckLink Duo 2');
  await drop(page,button(page,'Inspect profile DeckLink Duo 2'));
  await expect(dialog(page)).toBeVisible();
  await button(dialog(page),'Close dialog').click();
  await expect(cards(page)).toHaveCount(1);
  await drop(page,button(page,'Inspect profile DeckLink Duo 2'),570,160);
  await dialog(page).getByRole('combobox').first().selectOption('output');
  await button(dialog(page),'Place on canvas').click();
  await expect(cards(page)).toHaveCount(2);
  await expect(button(page,'Software Systems')).toHaveCount(0);
  await find.fill('Micro Converter HDMI to SDI 12G');
  const additional=button(page,'Inspect profile Micro Converter HDMI to SDI 12G');
  await expect(additional).toBeVisible();
  await button(page,'Zoom in').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await button(page,'Pan').click();
  const canvas=await stage(page).boundingBox();
  await page.mouse.move(canvas!.x+50,canvas!.y+500);await page.mouse.down();await page.mouse.move(canvas!.x+110,canvas!.y+530,{steps:8});await page.mouse.up();
  await drop(page,additional,675,480);
  await expect(cards(page)).toHaveCount(3);
  await expect.poll(()=>cards(page).last().evaluate(node=>{
    const box=node.getBoundingClientRect(), stage=node.closest('.canvas-stage')!.getBoundingClientRect();
    return Math.hypot(box.x+box.width/2-stage.x-675,box.y+box.height/2-stage.y-480);
  })).toBeLessThan(12);
  await button(page,'My Equipment').click();
  await button(page,'Device Builder').click();
  await dialog(page).getByLabel('Equipment name').fill('House USB panel');
  await button(dialog(page),'Add individual port').click();
  await button(dialog(page),'Save to My Equipment').click();
  await drop(page,button(page,'Inspect profile House USB panel'),250,570);
  await expect(cards(page)).toHaveCount(4);
  await expect(cards(page).last()).toHaveAttribute('data-display-mode','full');
  await button(page,'Hardware Devices').click();
  await page.locator('.legacy-equipment summary').click();
  await drop(page,page.locator('.legacy-equipment .library-item-main').first(),750,380);
  await expect(cards(page)).toHaveCount(5);
  await expect(cards(page).last()).toHaveAttribute('data-display-mode','full');
});

test('copy, paste, duplicate and Alt drag keep independent device and port IDs and original cables',async({page})=>{
  await project(page,true);
  const initial=await cards(page).count(), original=cards(page).first();
  await original.locator('.device-head').press('Enter');
  const ids=await exportJson(page,button(page,'Download project JSON'));
  const before=ids.value.pages[0];
  await page.keyboard.press('Control+c');await page.keyboard.press('Control+Shift+v');
  await expect(cards(page)).toHaveCount(initial+1);
  await button(page,'Fit diagram').click();await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await original.locator('.device-head').press('Enter');await page.keyboard.press('Control+d');
  await expect(cards(page)).toHaveCount(initial+2);
  await page.keyboard.down('Alt');
  await original.locator('.device-head').click();
  await expect(cards(page)).toHaveCount(initial+2);
  const rect=await original.locator('.device-head').boundingBox();
  const x=rect!.x+12,y=rect!.y+rect!.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+90,y+65,{steps:8});
  await expect(page.locator('.duplication-ghost')).toBeVisible();
  await page.keyboard.press('Escape');await page.mouse.up();
  await expect(page.locator('.duplication-ghost')).toHaveCount(0);
  await expect(cards(page)).toHaveCount(initial+2);
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+125,y+90,{steps:9});await page.mouse.up();await page.keyboard.up('Alt');
  await expect(cards(page)).toHaveCount(initial+3);
  const after=(await exportJson(page,button(page,'Download project JSON'))).value.pages[0];
  expect(after.cables).toEqual(before.cables);
  expect(after.devices.slice(0,initial)).toEqual(before.devices);
  const originalDevice=before.devices[0] as Device;
  for(const newDevice of after.devices.slice(initial) as Device[]){
    expect(newDevice.name).toContain('Copy');
    expect(newDevice.id).not.toBe(before.devices[0].id);
    const components=(device:Device)=>{
      const config=device.hardware?.workstation;
      return config?[...config.gpus,...config.cards,...(config.audio?[config.audio]:[])]:[];
    };
    const originalParts=components(originalDevice),clonedParts=components(newDevice);
    expect(clonedParts).toHaveLength(originalParts.length);
    const ids=new Map(originalParts.map((component,index)=>[component.id,clonedParts[index]!.id]));
    expect([...ids].every(([old,next])=>old!==next)).toBe(true);
    const remap=(value:string|undefined)=>{
      const prefix=value?.split(':')[0];
      return prefix&&ids.has(prefix)?ids.get(prefix)!+value!.slice(prefix.length):value;
    };
    expect(newDevice.ports.map(({id,...port})=>port)).toEqual(originalDevice.ports.map(({id,signalLabel,notes,...port})=>({
      ...port,...(port.key?{key:remap(port.key)}:{}),...(port.exclusive?{exclusive:remap(port.exclusive)}:{}),
    })));
    expect(newDevice.ports.every((port:{id:string})=>!before.devices[0].ports.some((old:{id:string})=>old.id===port.id))).toBe(true);
  }
  await button(page,'Undo').click();await expect(cards(page)).toHaveCount(initial+2);
  await button(page,'Redo').click();await expect(cards(page)).toHaveCount(initial+3);
});

test('workstation preset persists, exports, duplicates, edits and survives deletion of its reusable entry',async({page})=>{
  test.setTimeout(55_000);await project(page);
  await button(page,'Workstations').click();
  await drop(page,page.locator('.library-empty-card'),280,340);
  await expect(dialog(page)).toHaveAccessibleName('Workstation Builder');
  await button(dialog(page),'Close dialog').click();await expect(cards(page)).toHaveCount(0);
  await button(page,'Workstation Builder').click();
  await dialog(page).getByLabel('Device name').fill('Broadcast edit station');
  await button(page,'Add DeckLink').click();
  await page.getByRole('combobox',{name:'DeckLink 1 · SDI 01',exact:true}).selectOption('output');
  await page.getByLabel('Audio interface model').selectOption('umc202hd');
  await button(page,'Save as preset').click();
  await button(page,'Save preset').click();
  const name='Broadcast edit station';
  await expect(button(page,'Inspect profile '+name)).toBeVisible();
  await drop(page,button(page,'Inspect profile '+name),220,280);await expect(cards(page)).toHaveCount(1);
  await expect(cards(page).first()).toHaveAttribute('data-display-mode','full');
  await button(page,'Inspect profile '+name).click();
  await expect(dialog(page).getByText(/DeckLink 1 .* DeckLink Duo 2/)).toBeVisible();
  await button(page,'Place on canvas').click();
  await stage(page).click({position:{x:650,y:280}});
  await expect(cards(page)).toHaveCount(2);
  await button(inspector(page),'Save as preset').click();
  await dialog(page).getByLabel('Preset name').fill('From placed station');
  await button(dialog(page),'Save as New Preset').click();
  await expect(button(page,'Inspect profile From placed station')).toBeVisible();
  await button(page,'Manage '+name).click();
  const {data,value}=await exportJson(page,button(dialog(page),'Export preset'));
  expect(value.profile.workstation.cards[0].modes).toBeTruthy();
  expect(value.profile.workstation.audio.profileId).toBe('umc202hd');
  expect(value.project).toBeUndefined();
  await button(page,'Duplicate preset').click();await button(page,'Save duplicate').click();
  await expect(button(page,'Inspect profile '+name+' Copy')).toBeVisible();
  await button(page,'Manage '+name).click();await button(page,'Edit configuration').click();
  await page.getByLabel('Device name').fill('Renamed station');await button(page,'Update Existing Preset').click();
  await expect(button(page,'Inspect profile Renamed station')).toBeVisible();
  await button(page,'Manage Renamed station').click();await button(page,'Delete preset').click();await button(page,'Confirm delete').click();
  await expect(cards(page)).toHaveCount(2);
  await expect(button(page,'Inspect profile Renamed station')).toHaveCount(0);
  await page.getByLabel('Import equipment profile file').setInputFiles({name:'saved.playroute-device.json',mimeType:'application/json',buffer:data});
  await expect(dialog(page)).toHaveAccessibleName('Import workstation preset');await button(page,'Save preset').click();
  await expect(button(page,'Inspect profile '+name)).toBeVisible();
  await page.reload();await button(page,'Workstations').click();
  await expect(button(page,'Inspect profile '+name)).toBeVisible();
  await expect(cards(page)).toHaveCount(2);
  await page.getByRole('link',{name:'Play Route home'}).click();await button(page,'New project').click();
  await button(page,'Workstations').click();await drop(page,button(page,'Inspect profile '+name));
  await expect(cards(page)).toHaveCount(1);
});

test('rename a page with Unicode keeps identity and contents on undo, redo and reload',async({page})=>{
  await project(page,true);
  const editor=page.getByRole('main',{name:'Play Route editor'});
  const id=await editor.getAttribute('data-current-page');
  const tab=()=>page.locator('.page-scroll button[aria-pressed=true]');
  const original=await tab().innerText();
  await tab().dblclick();await page.getByLabel('Page name').fill('Mix 日本語');
  await page.getByLabel('Page name').press('Enter');await expect(tab()).toHaveText('Mix 日本語');
  await expect(editor).toHaveAttribute('data-current-page',id!);
  await button(page,'Undo').click();await expect(tab()).toHaveText(original);
  await button(page,'Redo').click();await expect(tab()).toHaveText('Mix 日本語');
  await tab().click({button:'right'});await page.getByRole('button',{name:/Rename page/}).click();
  await page.getByLabel('Page name').fill('Cancelled');await page.getByLabel('Page name').press('Escape');
  await expect(tab()).toHaveText('Mix 日本語');
  await tab().press('F2');await page.getByLabel('Page name').fill('Final Mix');
  await page.getByLabel('Page name').press('Enter');
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  await page.reload();await expect(tab()).toHaveText('Final Mix');
  await expect(editor).toHaveAttribute('data-current-page',id!);
  await expect(page.locator('.canvas-count')).toContainText(/16 devices.*22 cables/s);
  const {value}=await exportJson(page,button(page,'Download project JSON'));
  expect(value.pages[0]).toMatchObject({id,title:'Final Mix'});
});
