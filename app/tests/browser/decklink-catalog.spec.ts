import { expect,test } from '@playwright/test';

test('all IP cards are discoverable and two identical installed DeckLinks keep their own ports',async({page})=>{
  const b=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/');
  await b('New project').click();
  await page.getByRole('textbox',{name:'Find equipment',exact:true}).fill('ST-2110');
  await expect(page.locator('.hardware-item')).toHaveCount(4);
  await expect(page.locator('[data-profile-id="decklink-ip-hd-optical"]')).toContainText('ST 2110');
  await b('Workstations').click();await b('Workstation Builder').click();
  await b('Add DeckLink').click();await b('Add DeckLink').click();
  await page.getByLabel('DeckLink family').selectOption('IP');
  await page.getByLabel('Find DeckLink',{exact:true}).fill('IP/SDI HD');
  const models=page.getByLabel('Capture card',{exact:true});
  await models.nth(0).selectOption('decklink-ip-sdi-hd');
  await models.nth(1).selectOption('decklink-ip-sdi-hd');
  await expect(page.locator('.builder-inventory')).toContainText('DeckLink 1 · 10G ETHERNET');
  await expect(page.locator('.builder-inventory')).toContainText('DeckLink 2 · 10G ETHERNET');
  await page.getByLabel('Preset name').fill('Twin IP Boards');
  await b('Save Preset & Add to Canvas').click();
  await expect(b('Inspect profile Twin IP Boards')).toBeVisible();
  await page.locator('.canvas-stage').click({position:{x:510,y:330}});
  await expect(page.locator('[data-device-id]').first()).toBeVisible();
});
