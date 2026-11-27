import { expect, test, type Page } from '@playwright/test';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const canvas=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const inspector=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});

test('manufacturer search, full physical inventory, and mapped cable identity survive reload',async({page})=>{
  await page.goto('/');
  await button(page,'New project').click();
  await page.getByLabel('Manufacturer',{exact:true}).selectOption('Blackmagic Design');
  await page.getByLabel('Find equipment').fill('atem 2 m/e constellation hd');
  await button(page,'Inspect profile ATEM 2 M/E Constellation HD').click();
  await expect(page.getByRole('dialog').getByText('42 physical interfaces · Revision 1')).toBeVisible();
  await expect(page.getByRole('link',{name:/Manufacturer source/})).toBeVisible();
  await button(page,'Place on canvas').click();
  await canvas(page).click({position:{x:565,y:295}});
  await inspector(page).getByRole('button',{name:'Full',exact:true}).click();
  await expect(page.getByLabel('Canvas port page')).toHaveCount(0);
  await expect(page.locator('.device-card[data-display-mode=full] [data-patch-port]')).toHaveCount(42);
  await inspector(page).getByRole('button',{name:'Compact',exact:true}).click();
  await expect(page.locator('.node-socket-count')).toContainText('compact');
  await button(page,'Workstations').click();
  await button(page,'Workstation Builder').click();
  await page.getByLabel('Workstation role').selectOption('vMix Main');
  await button(page,'Add GPU').click();
  await button(page,'Add DeckLink').click();
  await button(page,'Add DeckLink').click();
  await page.getByRole('combobox',{name:'DeckLink 1 · SDI 01',exact:true}).selectOption('output');
  await page.getByRole('combobox',{name:'Audio interface model',exact:true}).selectOption('umc202hd');
  await expect(page.getByRole('dialog').getByText('Audio Interface · INPUT 1')).toBeVisible();
  await button(page,'Add to Canvas Only').click();
  await canvas(page).click({position:{x:190,y:285}});
  await button(page,'Expand all').click();
  await inspector(page).getByRole('button',{name:'Use port DeckLink 1 · SDI 01 OUT',exact:true}).click();
  await button(page,'Choose port').click();
  await page.getByRole('dialog').getByRole('button',{name:/ATEM · SDI IN 01 /}).click();
  await button(page,'HD-SDI').click();
  await expect(page.locator('.canvas-count')).toContainText(/2 devices.*1 cable/s);
  await inspector(page).getByRole('button',{name:/Locate destination/}).click();
  await page.getByRole('button',{name:'Inspect ATEM 2 M/E Constellation HD ATEM',exact:true}).press('Enter');
  await inspector(page).getByRole('button',{name:'Edit identity'}).click();
  await page.getByLabel('Device name',{exact:true}).fill('Switcher Main Desk');
  await button(page,'Save changes').click();
  await page.getByLabel('Find port').fill('SDI IN 01');
  await inspector(page).getByRole('button',{name:'Edit alias SDI IN 01',exact:true}).click();
  await page.getByLabel('Port alias',{exact:true}).fill('Cam A');
  await button(page,'Save changes').click();
  await expect(inspector(page).getByRole('button',{name:/Source: vMix Main/})).toBeVisible();
  await inspector(page).getByRole('button',{name:/Source: vMix Main/}).click();
  await expect(page.locator('.device-port').filter({has:page.locator('.port-target[aria-label*="SDI 01 OUT"]')})).toHaveClass(/endpoint-lit/);
  await expect(page.locator('.node-mapping').getByText(/Destination: Switcher Main Desk.*Cam A/)).toBeVisible();
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  await page.reload();
  await expect(page.locator('.canvas-count')).toContainText(/2 devices.*1 cable/s);
  await expect(page.locator('.node-mapping').getByText(/Destination: Switcher Main Desk.*Cam A/)).toBeVisible();
});

test('switching an active DeckLink socket requires impact review and undo restores its cable', async({page})=>{
  await page.goto('/');
  await button(page,'New project').click();
  await page.getByLabel('Find equipment').fill('DeckLink Duo 2');
  await button(page,'Inspect profile DeckLink Duo 2').click();
  await page.getByLabel('Mode for SDI 01',{exact:true}).selectOption('output');
  await button(page,'Place on canvas').click();
  await canvas(page).click({position:{x:170,y:270}});
  await page.getByLabel('Find equipment').fill('videohub 40x40');
  await button(page,'Inspect profile Blackmagic Videohub 40x40 12G').click();
  await expect(page.getByText('86 physical interfaces · Revision 1')).toBeVisible();
  await button(page,'Place on canvas').click();
  await canvas(page).click({position:{x:570,y:270}});
  await page.getByRole('button',{name:/Inspect DeckLink Duo 2 DL/}).click();
  await button(page,'Expand all').click();
  await inspector(page).getByRole('button',{name:'Use port SDI 01',exact:true}).click();
  await button(page,'Choose port').click();
  await page.getByRole('dialog').getByRole('button',{name:/VH · SDI IN 01 /}).click();
  await button(page,'HD-SDI').click();
  await page.getByRole('button',{name:/Inspect DeckLink Duo 2 DL/}).click();
  await button(page,'Configure hardware').click();
  await page.getByLabel('Mode for SDI 01',{exact:true}).selectOption('input');
  await button(page,'Review changes').click();
  await expect(button(page,'Apply hardware changes')).toBeDisabled();
  await page.getByLabel('Disconnect 1 affected cable',{exact:true}).check();
  await button(page,'Apply hardware changes').click();
  await expect(page.locator('.canvas-count')).toContainText('0 cables');
  await button(page,'Undo').click();
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
});

test('a larger ATEM and Videohub expose their final sockets, and standalone audio places a separate device',async({page})=>{
  await page.goto('/');
  await button(page,'New project').click();
  for(const [name,query,count,x,finalPort] of [
    ['ATEM 4 M/E Constellation 4K','atem 4 m/e constellation 4k',83,170,'SDI IN 40'],
    ['Blackmagic Videohub 40x40 12G','videohub 40x40',86,560,'SDI OUT 40'],
  ] as const) {
    await page.getByLabel('Find equipment').fill(query);
    await button(page,'Inspect profile '+name).click();
    await expect(page.getByRole('dialog').getByText(count+' physical interfaces · Revision 1')).toBeVisible();
    await button(page,'Place on canvas').click();
    await canvas(page).click({position:{x,y:180}});
    await inspector(page).getByRole('button',{name:'Full',exact:true}).click();
    await page.getByLabel('Find port').fill(finalPort);
    await inspector(page).getByRole('button',{name:'Locate '+finalPort,exact:true}).click();
    await expect(page.locator('.endpoint-lit')).toHaveCount(1);
    await expect(inspector(page).getByRole('button',{name:'Use port '+finalPort,exact:true})).toBeVisible();
    await page.getByLabel('Port status filter').selectOption('available');
    await expect(inspector(page).getByRole('button',{name:'Use port '+finalPort,exact:true})).toBeVisible();
    await inspector(page).locator('.inspect-group-toggle').click();
    await expect(inspector(page).getByRole('button',{name:'Use port '+finalPort,exact:true})).toBeHidden();
    await button(page,'Fit diagram').click();
    await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  }
  await button(page,'Workstations').click();
  await button(page,'Workstation Builder').click();
  await page.getByRole('combobox',{name:'Workstation role',exact:true}).selectOption('Observer PC');
  await button(page,'Add DeckLink').click();
  await page.getByRole('combobox',{name:'Audio interface model',exact:true}).selectOption('scarlett-2i2-gen4');
  await page.getByRole('combobox',{name:'Audio placement',exact:true}).selectOption('standalone');
  await button(page,'Add to Canvas Only').click();
  await canvas(page).click({position:{x:230,y:460}});
  await expect(page.locator('.canvas-count')).toContainText(/4 devices.*0 cables/s);
  await expect(page.getByRole('button',{name:/Inspect Scarlett 2i2 4th Gen/})).toBeVisible();
  await button(page,'Undo').click();
  await expect(page.locator('.canvas-count')).toContainText(/2 devices.*0 cables/s);
});
