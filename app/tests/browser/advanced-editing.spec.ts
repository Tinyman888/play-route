import { expect,test,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const b=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const hit=(page:Page,id:string)=>page.locator('[data-hit-wire="'+id+'"]');
const header=(page:Page,label:string)=>page.getByRole('button',{name:label,exact:true});
const stage=(page:Page)=>page.locator('.canvas-stage');
const port=(page:Page,id:string)=>page.locator('button[data-port-id="'+id+'"]');
const piece=(id:string,name:string,x:number,y:number,ports:{id:string;label:string;role:'input'|'output';signal?:string}[])=>({
  id,templateId:'fixture',code:id.toUpperCase(),name,category:'Test',at:{x,y},
  ports:ports.map((p,order)=>({id:p.id,label:p.label,role:p.role,connector:p.signal==='sdi3g'?'BNC':'HDMI',
    side:p.role==='input'?'left':'right',order,capacity:1,capabilities:[p.signal??'hdmi']})),
});
const fixture={schemaVersion:4,id:'reconnect-fixture',title:'Editing rehearsal',revision:0,
  presentation:{modes:{screen:'compact'}},pages:[{
    id:'reconnect-page',title:'Production',devices:[
      piece('graphics','Graphics source',110,100,[{id:'out-a',label:'OUT A',role:'output'},{id:'out-b',label:'OUT B',role:'output'},{id:'out-c',label:'OUT C',role:'output'}]),
      piece('spare','Backup source',110,490,[{id:'backup-out',label:'BACKUP OUT',role:'output'}]),
      piece('screen','Main display',780,130,[{id:'in-a',label:'IN A',role:'input'},{id:'in-b',label:'IN B',role:'input'},{id:'in-c',label:'IN C',role:'input'}]),
      piece('sdi','SDI-only display',780,450,[{id:'sdi-in',label:'SDI IN',role:'input',signal:'sdi3g'}]),
    ],
    cables:[
      {id:'link-1',from:{deviceId:'graphics',portId:'out-a'},to:{deviceId:'screen',portId:'in-a'},signal:'hdmi',label:'Graphics feed',color:'#ee22aa'},
      {id:'link-2',from:{deviceId:'graphics',portId:'out-b'},to:{deviceId:'screen',portId:'in-b'},signal:'hdmi',label:'Backup feed',color:'#33bb22'},
    ],
  }]};
async function open(page:Page){
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'editing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(stage(page)).toBeVisible();await expect(stage(page)).toHaveAttribute('data-camera','idle');
}
async function documentJson(page:Page){
  const download=page.waitForEvent('download');await b(page,'Download project JSON').click();
  return JSON.parse(await readFile((await(await download).path())!,'utf8'));
}
const exported=async(page:Page)=>(await documentJson(page)).pages[0];
async function startDrag(page:Page,end:'source'|'destination'){
  const h=await b(page,'Drag '+end+' endpoint').boundingBox();
  await page.mouse.move(h!.x+h!.width/2,h!.y+h!.height/2);await page.mouse.down();
  await expect(page.getByRole('button',{name:'Cancel reconnection'})).toBeVisible();
}
async function aim(page:Page,id:string){
  const target=port(page,id);
  await expect(target).toBeVisible();
  const box=(await target.boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:6});return target;
}
test('drag reconnects to a hidden available port and preserves the cable, with Undo and Redo',async({page})=>{
  await open(page);
  await expect(page.locator('[data-device-id=screen]')).toHaveAttribute('data-display-mode','compact');
  await hit(page,'link-1').press('Enter');
  await startDrag(page,'destination');
  await expect((await aim(page,'in-c')).locator('..')).toHaveAttribute('data-port-status','available');
  await expect(page.locator('.draft-wire')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByText('IN C',{exact:true}).last()).toBeVisible();
  await expect(page.locator('[data-device-id=screen]')).toHaveAttribute('data-display-mode','compact');
  const next=await exported(page);
  expect(next.cables[0]).toEqual({...fixture.pages[0]!.cables[0],to:{deviceId:'screen',portId:'in-c'}});
  await b(page,'Undo').click();expect((await exported(page)).cables).toEqual(fixture.pages[0]!.cables);
  await b(page,'Redo').click();expect((await exported(page)).cables).toEqual(next.cables);
  await b(page,'Change Source').click();await page.getByLabel('Find equipment or port').fill('backup out');
  await page.getByRole('button',{name:/BACKUP OUT.*Available/}).click();
  expect((await exported(page)).cables[0].from).toEqual({deviceId:'spare',portId:'backup-out'});
  await startDrag(page,'source');await aim(page,'out-c');await page.mouse.up();
  expect((await exported(page)).cables[0].from.portId).toBe('out-c');
  await page.reload();expect((await exported(page)).cables[0].from.portId).toBe('out-c');
});
test('drag rejects incompatible targets, offers a reviewed swap for occupied ports, and cancels safely',async({page})=>{
  await open(page);await hit(page,'link-1').press('Enter');await startDrag(page,'destination');
  await expect((await aim(page,'sdi-in')).locator('..')).toHaveAttribute('data-port-status','incompatible');await page.mouse.up();
  const assistant=page.getByRole('dialog',{name:'Converter Required'});
  await expect(assistant).toContainText(/cannot connect directly/);
  await assistant.getByRole('button',{name:'Cancel',exact:true}).click();await startDrag(page,'destination');
  await expect((await aim(page,'in-b')).locator('..')).toHaveAttribute('data-port-status','occupied');await page.mouse.up();
  await expect(page.getByRole('dialog',{name:'Swap Destinations?'})).toBeVisible();
  await b(page,'Cancel').click();
  await startDrag(page,'destination');await aim(page,'in-c');await page.keyboard.press('Escape');await page.mouse.up();
  await expect(b(page,'Cancel reconnection')).toHaveCount(0);
  await startDrag(page,'destination');
  const r=(await stage(page).boundingBox())!;
  await page.mouse.move(r.x+5,r.y+5,{steps:4});await page.mouse.up();
  expect((await exported(page)).cables).toEqual(fixture.pages[0]!.cables);
});
test('cable context selection swaps endpoints and deletes a selected set atomically',async({page})=>{
  await open(page);await hit(page,'link-1').press('Enter');await hit(page,'link-2').press('Shift+Enter');
  await hit(page,'link-2').press('Shift+F10');
  const menu=page.getByRole('group',{name:'Context actions'});
  await expect(menu.getByRole('button',{name:'Swap Destinations'})).toBeVisible();
  await menu.getByRole('button',{name:'Swap Destinations'}).click();await b(page,'Confirm swap').click();
  const next=await exported(page);
  expect(next.cables.map((item:{to:{portId:string}})=>item.to.portId)).toEqual(['in-b','in-a']);
  await b(page,'Swap Sources').click();await b(page,'Confirm swap').click();
  expect((await exported(page)).cables[0].from.portId).toBe('out-b');
  await stage(page).focus();await page.keyboard.press('Delete');
  await expect(page.getByRole('dialog',{name:'Delete 2 Connections?'})).toBeVisible();
  await page.getByRole('dialog').getByRole('button',{name:'Delete 2 Connections',exact:true}).click();await expect(hit(page,'link-1')).toHaveCount(0);
  await b(page,'Undo').click();expect((await exported(page)).cables[0].label).toBe('Graphics feed');
  await header(page,'Inspect Graphics source GRAPHICS').press('Shift+F10');
  await menu.getByRole('button',{name:'Delete',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('2 connections');
  await page.getByRole('dialog').getByRole('button',{name:'Remove device',exact:true}).click();expect((await exported(page)).cables).toEqual([]);
  await b(page,'Undo').click();expect((await exported(page)).cables).toHaveLength(2);
});
test('workstation quick save and both clipboard modes generate independent configurations',async({page})=>{
  await page.goto('/');await b(page,'New project').click();
  await b(page,'Workstations').click();await b(page,'Workstation Builder').click();
  await page.getByLabel('Device name').fill('Production observer');
  await b(page,'Add DeckLink').click();
  await expect(page.getByLabel('Save to Workstation Presets')).toBeChecked();
  await page.getByLabel('Preset name').fill('Observer reusable');
  await b(page,'Save Preset & Add to Canvas').click();
  await expect(b(page,'Inspect profile Observer reusable')).toBeVisible();
  await stage(page).click({position:{x:460,y:350}});
  await expect(page.locator('[data-device-id]')).toHaveAttribute('data-display-mode','full');
  await page.locator('.device-head').press('Shift+F10');
  await page.getByRole('button',{name:/Copy Node/}).click();
  await b(page,'Add page').click();await stage(page).focus();await page.keyboard.press('Control+v');
  await page.keyboard.press('Control+Shift+v');
  await expect(page.locator('[data-device-id]')).toHaveCount(2);
  const data=await documentJson(page);
  expect(data.pages[0].devices[0].hardware.workstation.cards).toHaveLength(1);
  const [base,copy]=data.pages[1].devices;
  expect(base.hardware.workstation.cards).toHaveLength(0);
  expect(copy.hardware.workstation.cards).toHaveLength(1);
  expect(base.id).not.toEqual(copy.id);
  expect(base.ports.map((port:{id:string})=>port.id)).not.toEqual(copy.ports.map((port:{id:string})=>port.id));
});
