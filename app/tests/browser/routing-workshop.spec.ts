import { expect,test } from '@playwright/test';

test.use({viewport:{width:1760,height:1080}});

test('professional workshop opens all routes, adapter segments and verified fiber offline',async({page,context})=>{
  await page.goto('/');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Open Arena Signal Rehearsal').click();
  await context.route('**/*',route=>route.abort());
  await button('Professional Routing Workshop').click();
  await expect(page.locator('.device-card')).toHaveCount(21);
  await expect(page.locator('[data-route-state=routed]')).toHaveCount(31);
  await expect(page.locator('[data-route-state=blocked]')).toHaveCount(0);
  await button('Fit diagram').click();
  await expect(page.locator('.canvas-stage')).toHaveAttribute('data-camera','idle');
  await expect(page.locator('[data-adapter-indicator]')).toHaveCount(4);
  await expect(page.locator('.wire.wire-media')).toHaveCount(1);
  await button('Interaction Refinement').click();
  await expect(page.locator('.device-card')).toHaveCount(6);
  await expect(page.locator('[data-route-state=routed]')).toHaveCount(2);
});
