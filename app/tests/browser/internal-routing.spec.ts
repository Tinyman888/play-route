import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { instantiate } from '../../src/domain/hardware';
import { videohubProfiles } from '../../src/domain/manufacturers';
import { newProject, type Project } from '../../src/domain/model';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const canvas=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const dialog=(page:Page)=>page.getByRole('dialog',{name:'Videohub Routing'});
const routing=(page:Page)=>button(page,'Edit Videohub Routing');
const output=(page:Page,n:string)=>dialog(page).getByRole('combobox',{name:'SDI OUT '+n,exact:true});
const apply=(page:Page)=>button(page,'Apply routing');
const inspect=(page:Page,id:string)=>page.locator('[data-device-id="'+id+'"] .device-head');
const importFile=(page:Page,value:unknown)=>page.getByLabel('Import project file').setInputFiles({
  name:'stage-d1-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value)),
});
async function exported(page:Page):Promise<Project>{
  const download=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  return JSON.parse(await readFile((await (await download).path())!,'utf8'));
}

test('Videohub editor applies and undoes a batch, preserves cables, and survives local reload and portable import',async({page})=>{
  const fixture=newProject();
  const hub=instantiate(videohubProfiles[0]!,{x:0,y:0},[]);
  const sink=instantiate(videohubProfiles[1]!,{x:560,y:0},[hub.code]);
  const cable={id:'fixture-cable',signal:'sdihd',label:'Program',
    from:{deviceId:hub.id,portId:hub.ports.find(port=>port.key==='sdi-output-1')!.id},
    to:{deviceId:sink.id,portId:sink.ports.find(port=>port.key==='sdi-input-1')!.id},
  };
  Object.assign(fixture.pages[0]!,{devices:[hub,sink],cables:[cable],equipmentGroups:[{
    id:'rack',name:'Rack A',deviceIds:[hub.id,sink.id],color:'#8c7781',
  }]});

  await page.goto('/');
  await importFile(page,fixture);
  await button(page,'Fit diagram').click();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  await inspect(page,hub.id).click();
  await routing(page).click();
  await expect(dialog(page)).toContainText('Live hardware state unknown');
  await expect(dialog(page).getByRole('combobox')).toHaveCount(20);
  await expect(output(page,'01')).toHaveValue('');
  await expect(apply(page)).toBeDisabled();
  await output(page,'01').selectOption('sdi-input-1');
  await output(page,'02').selectOption('sdi-input-1');
  await output(page,'03').selectOption('sdi-input-2');
  await apply(page).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(canvas(page).locator('[data-wire-id="fixture-cable"]')).toHaveCount(1);
  await button(page,'Undo').click();
  await routing(page).click();
  for(const n of ['01','02','03']) await expect(output(page,n)).toHaveValue('');
  await button(page,'Cancel').click();
  await button(page,'Redo').click();
  await routing(page).click();
  await output(page,'03').selectOption('sdi-input-3');
  await button(page,'Cancel').click();
  await routing(page).click();
  await expect(output(page,'03')).toHaveValue('sdi-input-2');
  await output(page,'03').selectOption('sdi-input-3');
  await apply(page).click();
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');

  await page.reload();
  await button(page,'Fit diagram').click();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  await inspect(page,hub.id).click();
  await routing(page).click();
  await expect(output(page,'01')).toHaveValue('sdi-input-1');
  await expect(output(page,'02')).toHaveValue('sdi-input-1');
  await expect(output(page,'03')).toHaveValue('sdi-input-3');
  await button(page,'Cancel').click();
  const document=await exported(page);
  expect(document.schemaVersion).toBe(5);
  expect(document.pages[0]?.cables).toEqual([cable]);
  expect(document.pages[0]?.equipmentGroups).toEqual(fixture.pages[0]?.equipmentGroups);
  await importFile(page,document);
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  const copied=await exported(page);
  expect(copied.id).not.toBe(document.id);
  expect(copied.pages).toEqual(document.pages);
});
test('unsupported imports and saved versions are rejected without changing the stored project',async({page})=>{
  await page.goto('/');
  await expect(button(page,'New project')).toBeVisible();
  const future={...newProject(),schemaVersion:8,futureMetadata:{preserve:true}};
  await importFile(page,future);
  await expect(page.getByText('Unsupported project version.',{exact:false})).toBeVisible();
  await page.evaluate(async record=>{
    await new Promise<void>((resolve,reject)=>{
      const open=indexedDB.open('play-route.local.v1');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result, transaction=db.transaction('projects','readwrite');
        transaction.objectStore('projects').put(record);
        transaction.oncomplete=()=>{db.close();resolve();};
        transaction.onabort=()=>{db.close();reject(transaction.error);};
      };
    });
  },future);
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Its data was kept.');
  await button(page,'New project').click();
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  const saved=await page.evaluate(id=>new Promise<unknown>((resolve,reject)=>{
    const open=indexedDB.open('play-route.local.v1');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result, request=db.transaction('projects').objectStore('projects').get(id);
      request.onsuccess=()=>{db.close();resolve(request.result);};
      request.onerror=()=>{db.close();reject(request.error);};
    };
  }),future.id);
  expect(saved).toEqual(future);
});
