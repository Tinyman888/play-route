import { expect,test } from '@playwright/test';
import { instantiate } from '../../src/domain/hardware';
import { manufacturerProfiles,videohubProfiles } from '../../src/domain/manufacturers';
import { newProject,type Device } from '../../src/domain/model';

const end=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key)!.id});

test('diagnostics filter and locate findings, follow assignments and hand off to trace without editing',async({page})=>{
  const project=newProject();
  const hub=instantiate(videohubProfiles[0]!,{x:650,y:0},[]);
  const sink=instantiate(videohubProfiles[0]!,{x:1300,y:0},[hub.code]);
  const scaler=instantiate(manufacturerProfiles.find(profile=>profile.id==='av-sc2030')!,{x:0,y:350},[hub.code,sink.code]);
  project.pages[0]!.devices=[hub,sink,scaler];
  project.pages[0]!.cables=[
    {id:'used-output',from:end(hub,'sdi-output-1'),to:end(sink,'sdi-input-1'),signal:'sdihd'},
    {id:'unmodeled-output',from:end(scaler,'sdi-out-1'),to:end(sink,'sdi-input-2'),signal:'sdihd'},
  ];
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  const panel=page.getByRole('region',{name:'Signal diagnostics'});
  const editor=page.getByRole('main',{name:'Play Route editor'});
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({
    name:'diagnostics-synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project)),
  });
  await button('Diagnostics').click();
  await expect(panel.getByRole('status')).toHaveText('0 errors · 1 warning · 1 info');
  const revision=await editor.getAttribute('data-revision');
  await panel.getByLabel('Severity').selectOption('error');
  await expect(panel.getByText('No findings for this view.')).toBeVisible();
  await panel.getByLabel('Severity').selectOption('information');
  await expect(panel.getByRole('button',{name:/Hardware processing not modeled/})).toBeVisible();
  await expect(panel.getByRole('button',{name:/Internal route unconfigured/})).toHaveCount(0);
  await panel.getByLabel('Severity').selectOption('warning');
  await panel.getByRole('button',{name:/Internal route unconfigured/}).click();
  await expect(page.locator('[data-device-id="'+hub.id+'"] .device-head')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-port-id="'+end(hub,'sdi-output-1').portId+'"]').locator('..')).toHaveClass(/endpoint-lit/);
  await expect(panel).toContainText('Set the output assignment in the device routing editor.');
  await panel.getByRole('button',{name:'Trace finding'}).click();
  const trace=page.getByRole('region',{name:'Signal trace'});
  await expect(trace.getByRole('status')).toContainText('1 traced cables');
  await expect(page.locator('.wire[data-signal-traced=true] [data-wire-id=used-output]')).toHaveCount(1);
  await expect(editor).toHaveAttribute('data-revision',revision!);
  await expect(button('Undo')).toBeDisabled();
  await button('Edit Videohub Routing').click();
  await page.getByRole('combobox',{name:'SDI OUT 01',exact:true}).selectOption('sdi-input-1');
  await button('Apply routing').click();
  await button('Diagnostics').click();
  await expect(panel.getByRole('button',{name:/Required signal source missing/})).toHaveCount(1);
  await button('Undo').click();
  await expect(panel.getByRole('button',{name:/Internal route unconfigured/})).toHaveCount(1);
  await button('Redo').click();
  await expect(panel.getByRole('button',{name:/Required signal source missing/})).toHaveCount(1);
  await page.locator('[data-hit-wire=used-output]').press('Enter');
  await button('Diagnostics').click();
  await button('Remove cable').click();
  await page.getByRole('dialog').getByRole('button',{name:'Remove cable',exact:true}).click();
  await button('Diagnostics').click();
  await expect(panel.getByRole('status')).toHaveText('0 errors · 0 warnings · 1 info');
  await button('Undo').click();
  await expect(panel.getByRole('button',{name:/Required signal source missing/})).toHaveCount(1);
});
