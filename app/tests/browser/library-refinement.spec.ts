import { expect,test } from '@playwright/test';

test('equipment search exposes distinct full variants and preserves favorites',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'New project',exact:true}).click();
  const search=page.getByRole('textbox',{name:'Find equipment',exact:true});
  const card=page.locator('[data-profile-id="atem-2me-constellation-4k"]');
  await search.fill('Blackmagic Constellation 4K');
  await expect(page.locator('.hardware-item')).toHaveCount(2);
  await expect(card.getByText('Video Switcher · 2 M/E 4K',{exact:true})).toBeVisible();
  await expect(card.getByText('Blackmagic Design · ATEM 2 M/E Constellation 4K',{exact:true})).toHaveCSS('white-space','normal');
  await card.getByRole('button',{name:/^Favorite /}).click();
  await page.getByRole('button',{name:'Favorites',exact:true}).click();
  await expect(page.locator('.hardware-item')).toHaveCount(1);
  await page.getByRole('button',{name:'All',exact:true}).click();
  await search.fill('Capture Card Duo-2');
  await expect(page.locator('[data-profile-id="decklink-duo-2"]')).toContainText('Video Capture & Playback Card');
  await search.fill('Fiber TX FE1121');
  await expect(page.locator('.hardware-item')).toHaveCount(2);
  await expect(page.locator('[data-profile-id="fe1121-12g-tx"]')).toContainText('12G-SDI');
  await search.fill('SDI to HDMI');
  await expect(page.locator('[data-profile-id="av-mini-sc1112"]')).toContainText('SDI to HDMI Converter');
});
