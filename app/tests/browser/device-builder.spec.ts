import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const control=(box:Page|Locator,name:string)=>box.getByRole('button',{name,exact:true});
const combo=(box:Page|Locator,name:string)=>box.getByRole('combobox',{name,exact:true});
const editor=(page:Page)=>page.getByRole('main',{name:'Play Route editor'});
const stage=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const inspector=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});
const dialog=(page:Page)=>page.getByRole('dialog');
const name=(page:Page)=>dialog(page).getByRole('textbox',{name:'Equipment name',exact:true});

async function newProject(page:Page) {await page.goto('/'); await control(page,'New project').click(); await expect(editor(page)).toBeVisible();}
async function savePortGroup(page:Page,values:{group:string;prefix:string;count:number;connector:string;role:string;profile:string}) {
  await control(dialog(page),'Add Port Group').click();
  const group=dialog(page).locator('.group-rule').last();
  await group.getByRole('textbox',{name:'Group name',exact:true}).fill(values.group);
  await group.getByRole('textbox',{name:'Naming prefix',exact:true}).fill(values.prefix);
  await group.getByRole('spinbutton',{name:'Quantity',exact:true}).fill(String(values.count));
  await combo(group,'Connector type').selectOption(values.connector);
  await combo(group,'Port direction').selectOption(values.role);
  await combo(group,'Primary signal profile').selectOption(values.profile);
  await group.locator('summary').first().click();
}
test('custom switcher groups preview, persist, export without project data, import as copy and reuse in a different project',async({page})=>{
  test.setTimeout(85000);
  await newProject(page);
  await control(page,'My Equipment').click();
  await control(page,'Device Builder').click();
  await name(page).fill('Synthetic 22-port switcher');
  for(const [group,prefix,count,connector,role,profile] of [
    ['Video inputs','SDI IN',8,'BNC','input','sdi3g'],['Video outputs','SDI OUT',4,'BNC','output','sdi3g'],
    ['Monitoring','MULTIVIEW',2,'HDMI','output','hdmi'],['Audio inputs','MIC IN',2,'XLR','input','mic'],
    ['Audio outputs','RCA OUT',2,'RCA','output','analog'],['Network','LAN',1,'RJ45','bidirectional','ethernet'],
    ['Data','USB',1,'USB-C','bidirectional','usb'],['Synchronization','REF IN',1,'BNC','input','ref'],
    ['Power','POWER',1,'IEC C14','reference','mains'],
  ] as const)
    await savePortGroup(page,{group,prefix,count,connector,role,profile});
  const preview=dialog(page).getByRole('complementary',{name:'Live hardware preview'});
  await expect(preview.getByText('22 physical · full')).toBeVisible();
  await expect(preview.getByText('SDI IN 08',{exact:true})).toBeVisible();
  await control(preview,'Compact').click();
  await expect(preview.getByText('22 physical · compact')).toBeVisible();
  await control(preview,'Connected').click();
  await expect(preview.getByText('22 physical · connected')).toBeVisible();
  await control(dialog(page),'Save and place').click();
  await stage(page).click({position:{x:370,y:230}});
  await expect(inspector(page).getByText('22',{exact:true}).first()).toBeVisible();
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  await page.reload();
  await control(page,'My Equipment').click();
  await control(page,'Manage Synthetic 22-port switcher').click();
  await expect(control(dialog(page),'Delete unused profile')).toBeDisabled();
  const dl=page.waitForEvent('download');
  await control(dialog(page),'Export profile').click();
  const download=await dl;
  expect(download.suggestedFilename()).toMatch(/\.playroute-device\.json$/);
  const contents=await readFile((await download.path())!);
  const exported=JSON.parse(contents.toString());
  expect(exported.profile.sockets).toHaveLength(22);
  expect(exported.profile.rules).toHaveLength(9);
  expect(exported.project).toBeUndefined();
  await control(dialog(page),'Cancel').click();
  await page.getByLabel('Import equipment profile file').setInputFiles({name:'switcher.playroute-device.json',mimeType:'application/json',buffer:contents});
  await expect(dialog(page)).toHaveAccessibleName('Review imported equipment');
  await expect(name(page)).toHaveValue('Synthetic 22-port switcher (2)');
  await control(dialog(page),'Save to My Equipment').click();
  await expect(control(page,'Inspect profile Synthetic 22-port switcher (2)')).toBeVisible();
  await page.getByRole('link',{name:'Play Route home'}).click();
  await control(page,'New project').click();
  await control(page,'My Equipment').click();
  await control(page,'Inspect profile Synthetic 22-port switcher').click();
  await control(dialog(page),'Place on canvas').click();
  await stage(page).click({position:{x:370,y:230}});
  await expect(page.locator('.canvas-count')).toContainText('1 device');
  await expect(inspector(page).getByRole('heading',{name:'Synthetic 22-port switcher',exact:true})).toBeVisible();
});

test('a newer profile leaves old sockets intact until explicit remapping, with undo and redo',async({page})=>{
  await newProject(page);
  await control(page,'My Equipment').click();
  await control(page,'Device Builder').click();
  await name(page).fill('Local Video Source');
  await savePortGroup(page,{group:'Feed',prefix:'FEED',count:2,connector:'HDMI',role:'output',profile:'hdmi'});
  await control(dialog(page),'Save and place').click();
  await stage(page).click({position:{x:180,y:230}});
  await control(page,'Hardware Devices').click();
  await page.locator('.legacy-equipment summary').click();
  await control(page,'Place HDMI Display').click();
  await stage(page).click({position:{x:590,y:230}});
  await page.getByRole('button',{name:/Inspect Local Video Source/}).click();
  await control(inspector(page),'Expand all').click();
  await control(inspector(page),'Use port FEED 02').click();
  await control(page,'Choose port').click();
  await dialog(page).getByRole('button',{name:/DSP-01 · HDMI IN/}).click();
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
  await control(page,'My Equipment').click();
  await control(page,'Manage Local Video Source').click();
  await dialog(page).getByRole('spinbutton',{name:'Quantity',exact:true}).fill('1');
  await control(dialog(page),'Save to My Equipment').click();
  await page.getByRole('button',{name:/Inspect Local Video Source/}).click();
  await control(inspector(page),'Expand all').click();
  await expect(control(inspector(page),'Use port FEED 02')).toBeVisible();
  await control(inspector(page),'Update to profile v2').click();
  await expect(dialog(page).getByText('0 added · 1 removed · 0 changed')).toBeVisible();
  await expect(control(dialog(page),'Apply hardware changes')).toBeDisabled();
  await combo(dialog(page),'Remap FEED 02').selectOption({label:'FEED 01 · output · HDMI'});
  await control(dialog(page),'Apply hardware changes').click();
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
  await expect(control(inspector(page),'Use port FEED 02')).toHaveCount(0);
  await control(page,'Undo').click();
  await control(inspector(page),'Expand all').click();
  await expect(control(inspector(page),'Use port FEED 02')).toBeVisible();
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
  await control(page,'Redo').click();
  await expect(control(inspector(page),'Use port FEED 02')).toHaveCount(0);
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
});

test('bundled Control Room sample builds its mappings with no remote browser requests',async({page})=>{
  const requests:string[]=[];
  page.on('request',request=>{if(!new URL(request.url()).hostname.startsWith('127.'))requests.push(request.url());});
  await page.goto('/');
  await control(page,'Open Control Room sample').click();
  await expect(page.locator('.canvas-count')).toContainText(/11 devices.*10 cables/s);
  const endpoint=page.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*DeckLink 1/});
  await expect(endpoint).toBeVisible();
  await endpoint.click();
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(1);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
  expect(requests).toEqual([]);
});

test('full preview and canvas can locate the last port on an 80-port custom router',async({page})=>{
  await newProject(page);
  await control(page,'My Equipment').click();
  await control(page,'Device Builder').click();
  await name(page).fill('Custom 80-port router');
  await savePortGroup(page,{group:'Video inputs',prefix:'SDI IN',count:40,connector:'BNC',role:'input',profile:'sdi3g'});
  await savePortGroup(page,{group:'Video outputs',prefix:'SDI OUT',count:40,connector:'BNC',role:'output',profile:'sdi3g'});
  const preview=dialog(page).getByRole('complementary',{name:'Live hardware preview'});
  await expect(preview.getByText('80 physical · full')).toBeVisible();
  await expect(combo(preview,'Preview port page')).toHaveCount(0);
  await expect(preview.locator('[data-patch-port]')).toHaveCount(80);
  await expect(preview.getByText('SDI OUT 40',{exact:true})).toBeVisible();
  await control(dialog(page),'Save and place').click();
  await stage(page).click({position:{x:370,y:250}});
  await control(inspector(page),'Full').click();
  await page.getByRole('textbox',{name:'Find port',exact:true}).fill('SDI OUT 40');
  await control(inspector(page),'Locate SDI OUT 40').click();
  await expect(page.locator('.device-port.endpoint-lit .port-target')).toHaveAttribute('aria-label','DEV SDI OUT 40');
  await expect(page.locator('.canvas-count')).toContainText('0 cables');
});

