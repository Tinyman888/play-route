import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { instantiate } from '../../src/domain/hardware';
import { manufacturerProfiles } from '../../src/domain/manufacturers';
import { newProject, type Project } from '../../src/domain/model';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const dialog=(page:Page)=>page.getByRole('dialog',{name:'ATEM Routing'});
const field=(page:Page,name:string)=>dialog(page).getByRole('combobox',{name,exact:true});
const canvas=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const load=(page:Page,project:Project)=>page.getByLabel('Import project file').setInputFiles({
  name:'atem-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project)),
});
async function download(page:Page):Promise<Project> {
  const saving=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  return JSON.parse(await readFile((await (await saving).path())!,'utf-8'));
}

test('ATEM sources and AUXs apply atomically, reopen from v6, and retain a v5 Videohub assignment',async({page})=>{
  const make=(id:string,x:number)=>instantiate(manufacturerProfiles.find(profile=>profile.id===id)!,{x,y:0},[]);
  const atem=make('atem-2me-constellation-hd',0), hub=make('blackmagic-videohub-20x20-12g',550);
  hub.internalRouting={kind:'crosspoints',assignments:[{outputKey:'sdi-output-1',inputKey:'sdi-input-1'}]};
  const fixture={...newProject(),schemaVersion:5 as const};
  const cable={id:'aux-fixture',signal:'sdihd',
    from:{deviceId:atem.id,portId:atem.ports.find(port=>port.key==='sdi-output-1')!.id},
    to:{deviceId:hub.id,portId:hub.ports.find(port=>port.key==='sdi-input-1')!.id},
  };
  Object.assign(fixture.pages[0]!,{devices:[atem,hub],cables:[cable]});
  const openAtem=async()=>{
    await page.locator('[data-device-id="'+atem.id+'"] .device-head').click();
    await button(page,'Edit ATEM Routing').click();
  };
  const fit=async()=>{
    await button(page,'Fit diagram').click();
    await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  };
  const aux=()=>button(page,'AUX outputs').click();

  await page.goto('/');
  await load(page,fixture);
  await fit();
  await openAtem();
  await expect(dialog(page)).toContainText('Live hardware state unknown');
  await expect(dialog(page)).toContainText('Program and Preview composition is unknown.');
  await expect(dialog(page).getByRole('combobox')).toHaveCount(4);
  await expect(field(page,'M/E 1 Program')).toHaveValue('');
  await field(page,'M/E 1 Program').selectOption('sdi-input-1');
  await field(page,'M/E 1 Preview').selectOption('sdi-input-2');
  await field(page,'M/E 2 Program').selectOption('sdi-input-4');
  await aux();
  await expect(dialog(page).getByRole('combobox')).toHaveCount(12);
  await field(page,'SDI OUT 01').selectOption('me-1-program');
  await field(page,'SDI OUT 02').selectOption('me-1-program');
  await field(page,'SDI OUT 03').selectOption('sdi-input-3');
  await button(page,'Apply routing').click();
  await expect(canvas(page).locator('[data-wire-id="aux-fixture"]')).toHaveCount(1);

  await button(page,'Undo').click();
  await openAtem();
  await expect(field(page,'M/E 1 Program')).toHaveValue('');
  await aux();
  await expect(field(page,'SDI OUT 01')).toHaveValue('');
  await button(page,'Cancel').click();
  await button(page,'Redo').click();
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');

  await page.reload();
  await fit();
  await openAtem();
  await expect(field(page,'M/E 1 Program')).toHaveValue('sdi-input-1');
  await expect(field(page,'M/E 1 Preview')).toHaveValue('sdi-input-2');
  await expect(field(page,'M/E 2 Program')).toHaveValue('sdi-input-4');
  await aux();
  await expect(field(page,'SDI OUT 01')).toHaveValue('me-1-program');
  await expect(field(page,'SDI OUT 02')).toHaveValue('me-1-program');
  await expect(field(page,'SDI OUT 03')).toHaveValue('sdi-input-3');
  await field(page,'SDI OUT 01').selectOption('');
  await button(page,'Cancel').click();
  const saved=await download(page);
  expect(saved.schemaVersion).toBe(6);
  expect(saved.pages[0]?.cables).toEqual([cable]);
  expect(saved.pages[0]?.devices.find(device=>device.id===hub.id)?.internalRouting).toEqual(hub.internalRouting);
  await load(page,saved);
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  const imported=await download(page);
  expect(imported.id).not.toBe(saved.id);
  expect(imported.pages).toEqual(saved.pages);
});
