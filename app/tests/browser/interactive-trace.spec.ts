import { expect,test,type Page } from '@playwright/test';
import { instantiate } from '../../src/domain/hardware';
import { manufacturerProfiles,videohubProfiles } from '../../src/domain/manufacturers';
import { newProject,type Device } from '../../src/domain/model';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const trace=(page:Page)=>page.getByRole('region',{name:'Signal trace'});
const hits=(page:Page)=>page.locator('.wire[data-signal-traced=true]');
const node=(page:Page,id:string)=>page.locator('[data-device-id="'+id+'"] .device-head');
const wire=(page:Page,id:string)=>page.locator('[data-hit-wire="'+id+'"]');
const end=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});

async function setup(page:Page) {
  const project=newProject();
  project.schemaVersion=5;
  const source=instantiate(videohubProfiles[0]!,{x:0,y:0},[]);
  const hub=instantiate(videohubProfiles[0]!,{x:640,y:0},[source.code]);
  const sink=instantiate(videohubProfiles[0]!,{x:1280,y:0},[source.code,hub.code]);
  hub.internalRouting={kind:'crosspoints',assignments:[{inputKey:'sdi-input-1',outputKey:'sdi-output-1'},{inputKey:'sdi-input-1',outputKey:'sdi-output-2'}]};
  project.pages[0]!.devices=[source,hub,sink];
  project.pages[0]!.cables=[
    {id:'feed',from:end(source,'sdi-output-1'),to:end(hub,'sdi-input-1'),signal:'sdihd'},
    {id:'branch-a',from:end(hub,'sdi-output-1'),to:end(sink,'sdi-input-1'),signal:'sdihd'},
    {id:'branch-b',from:end(hub,'sdi-output-2'),to:end(sink,'sdi-input-2'),signal:'sdihd'},
    {id:'other',from:end(source,'sdi-output-2'),to:end(sink,'sdi-input-3'),signal:'sdihd'},
  ];
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'trace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await button(page,'Fit diagram').click();
  await expect(page.getByRole('region',{name:'Diagram canvas'})).toHaveAttribute('data-camera','idle');
  return {hub,source,sink};
}

test('trace follows direction, live edits, non-origin deletion and undo/redo without owning selection',async({page})=>{
  const {hub}=await setup(page);
  await wire(page,'feed').press('Enter');
  await button(page,'Trace Signal').click();
  await expect(hits(page)).toHaveCount(3);
  await expect(button(page,'Undo')).toBeDisabled();
  await expect(trace(page)).toContainText('Live hardware state unknown');
  await expect(wire(page,'feed')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-wire-id=other]').locator('..')).toHaveClass(/scene-dim/);
  await trace(page).getByLabel('Trace direction').selectOption('upstream');
  await expect(hits(page)).toHaveCount(1);
  await trace(page).getByLabel('Trace direction').selectOption('downstream');
  await expect(hits(page)).toHaveCount(3);
  await trace(page).getByText(/Processing and assignments/).click();
  await expect(trace(page).getByText('Configured Videohub crosspoint')).toHaveCount(2);
  await node(page,hub.id).press('Enter');
  await button(page,'Edit Videohub Routing').click();
  await page.getByRole('combobox',{name:'SDI OUT 02',exact:true}).selectOption('sdi-input-2');
  await button(page,'Apply routing').click();
  await expect(hits(page)).toHaveCount(2);
  await button(page,'Undo').click();
  await expect(hits(page)).toHaveCount(3);
  await button(page,'Redo').click();
  await expect(hits(page)).toHaveCount(2);
  await wire(page,'branch-a').press('Enter');
  await button(page,'Remove cable').click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove cable',exact:true}).click();
  await expect(hits(page)).toHaveCount(1);
  await button(page,'Undo').click();
  await expect(hits(page)).toHaveCount(2);
  await wire(page,'feed').press('Enter');
  await button(page,'Remove cable').click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove cable',exact:true}).click();
  await expect(trace(page)).toHaveCount(0);
  await button(page,'Undo').click();
  await expect(wire(page,'feed')).toHaveCount(1);
  await expect(trace(page)).toHaveCount(0);
});

test('port trace is keyboard accessible and coexists with themes, zoom and Spectrum reduced motion',async({page})=>{
  const {hub}=await setup(page);
  await node(page,hub.id).press('Enter');
  await page.getByRole('textbox',{name:'Find port'}).fill('SDI IN 01');
  await button(page,'Trace signal from SDI IN 01').click();
  await expect(trace(page)).toBeFocused();
  await expect(hits(page)).toHaveCount(3);
  await expect(page.locator('[data-port-id="'+end(hub,'sdi-input-1').portId+'"][data-signal-traced=true]')).toHaveCount(1);
  await button(page,'Zoom in').click();
  await expect(hits(page)).toHaveCount(3);
  await wire(page,'feed').press('Enter');
  await expect(page.locator('.signal-spectrum-color')).toHaveCount(5);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.signal-spectrum-color')).toHaveCount(0);
  await expect(hits(page)).toHaveCount(3);
  await button(page,'Settings').click();
  for(const [name,value] of [['Midnight Grid','dark'],['Slate Light','light'],['Graphite Blue','graphite'],['Olive Tech','olive']]){
    await page.getByRole('radio',{name,exact:true}).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme',value!);
    await expect(hits(page)).toHaveCount(3);
  }
  await button(page,'Close dialog').click();
  await trace(page).getByLabel('Trace direction').focus();
  await page.keyboard.press('Escape');
  await expect(trace(page)).toHaveCount(0);
  await expect(wire(page,'feed')).toHaveAttribute('aria-pressed','true');
  await wire(page,'feed').press('Shift+F10');
  await button(page,'Trace Signal').last().click();
  await trace(page).getByRole('button',{name:'Clear Trace'}).click();
  await expect(hits(page)).toHaveCount(0);
  await expect(button(page,'Undo')).toBeDisabled();
});

test('trace updates a selected ATEM bus dependency without claiming complete composition',async({page})=>{
  const project=newProject();
  project.schemaVersion=6;
  const atem=instantiate(manufacturerProfiles.find(profile=>profile.id==='atem-2me-constellation-hd')!,{x:650,y:0},[]);
  const source=instantiate(videohubProfiles[0]!,{x:0,y:0},[atem.code]);
  const sink=instantiate(videohubProfiles[0]!,{x:1300,y:0},[atem.code,source.code]);
  atem.internalRouting={kind:'atem',buses:[{busKey:'me-1-program',inputKey:'sdi-input-1'}],
    outputs:[{outputKey:'sdi-output-1',source:{kind:'bus',busKey:'me-1-program'}}]};
  project.pages[0]!.devices=[source,atem,sink];
  project.pages[0]!.cables=[
    {id:'one',from:end(source,'sdi-output-1'),to:end(atem,'sdi-input-1'),signal:'sdihd'},
    {id:'two',from:end(source,'sdi-output-2'),to:end(atem,'sdi-input-2'),signal:'sdihd'},
    {id:'program',from:end(atem,'sdi-output-1'),to:end(sink,'sdi-input-1'),signal:'sdihd'},
  ];
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'atem-trace.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await wire(page,'program').press('Enter');
  await button(page,'Trace Signal').click();
  await expect(hits(page)).toHaveCount(2);
  const highlighted=(id:string)=>page.locator('.wire[data-signal-traced=true] [data-wire-id="'+id+'"]');
  await expect(highlighted('one')).toHaveCount(1);
  await trace(page).getByText(/Unknown and conditional states/).click();
  await expect(trace(page)).toContainText('Partial provenance: bus composition unknown');
  await node(page,atem.id).press('Enter');
  await button(page,'Edit ATEM Routing').click();
  await page.getByRole('combobox',{name:'M/E 1 Program',exact:true}).selectOption('sdi-input-2');
  await button(page,'Apply routing').click();
  await expect(highlighted('one')).toHaveCount(0);
  await expect(highlighted('two')).toHaveCount(1);
  await expect(highlighted('program')).toHaveCount(1);
  await expect(trace(page)).toContainText('Partial provenance: bus composition unknown');
});
