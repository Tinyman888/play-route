import { expect, test } from '@playwright/test';

test('selected path animates its actual geometry and marks both endpoints, with persisted focus and reduced motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:/Open sample/}).click();
  const control = page.getByRole('button', {name:'Motion & Visual Effects'});
  await control.click();
  await page.getByRole('checkbox',{name:'Focus Mode'}).check();
  await page.getByRole('button',{name:'Close dialog'}).click();
  const hit = page.getByRole('button',{name:'3G-SDI cable 1',exact:true});
  await hit.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.wire-motion-layer [data-wire-flow-path]')).toHaveCount(1);
  expect(await page.locator('.wire-motion-layer [data-wire-flow-path]').getAttribute('data-wire-flow-path')).toBe(await page.locator('.wire-selected .wire-line').getAttribute('d'));
  const pathError=await page.locator('[data-wire-flow-path]').evaluate(dot=>{
    const animation=dot.getAnimations()[0]!;
    const wire=document.querySelector<SVGPathElement>('.wire-selected .wire-line')!;
    animation.pause();animation.currentTime=Number(animation.effect!.getTiming().duration)/4;
    const expected=wire.getPointAtLength(wire.getTotalLength()/4);
    const actual=new DOMMatrix(getComputedStyle(dot).transform);
    animation.play();
    return Math.hypot(actual.m41-expected.x,actual.m42-expected.y);
  });
  expect(pathError).toBeLessThan(.01);
  await expect(page.locator('.flow-trail')).toHaveCount(2);
  await expect(page.locator('.wire-selected .wire-endpoint-halo')).toHaveCount(2);
  await expect(page.locator('.device-related')).toHaveCount(2);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
  await expect(page.locator('.device-card.scene-dim')).toHaveCount(4);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.wire-motion-layer [data-wire-flow-path]')).toHaveCount(0);
  await expect(page.locator('.wire-endpoint-halo')).toHaveCount(0);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
  await page.reload();
  await control.click();
  await expect(page.getByRole('checkbox',{name:'Focus Mode'})).toBeChecked();
});

test('nearby compatible port snaps without committing extra changes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:'New project',exact:true}).click();
  const canvas=page.getByRole('region',{name:'Diagram canvas'});
  await page.locator('.legacy-equipment summary').click();
  await page.getByRole('button',{name:'Place HDMI Source',exact:true}).click();
  await canvas.click({position:{x:170,y:210}});
  await page.getByRole('button',{name:'Place HDMI Display',exact:true}).click();
  await canvas.click({position:{x:540,y:235}});
  await page.getByRole('button',{name:'SRC-01 HDMI OUT',exact:true}).click();
  const target=(await page.getByRole('button',{name:'DSP-01 HDMI IN',exact:true}).boundingBox())!;
  const at={x:target.x-1,y:target.y+target.height/2};
  await page.mouse.move(at.x,at.y);
  await expect(page.locator('.device-port.magnetic')).toHaveCount(1);
  await page.mouse.click(at.x,at.y);
  await expect(page.locator('.canvas-count')).toContainText('1 cable');
  await expect(page.locator('[data-revision]')).toHaveAttribute('data-revision','3');
});
