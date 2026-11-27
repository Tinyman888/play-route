import { expect,test,type Page } from '@playwright/test';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});

test('dragging text from inside a modal to the backdrop keeps the editor and its changes',async({page})=>{
  await page.goto('/');await button(page,'Open Control Room sample').click();
  await page.locator('.device-head').first().press('Enter');
  await button(page,'Edit identity').click();
  const dialog=page.getByRole('dialog',{name:'Edit device identity'});
  const field=dialog.getByLabel('Device name');
  const bounds=(await field.boundingBox())!;
  await page.mouse.move(bounds.x+40,bounds.y+bounds.height/2);
  await page.mouse.down();await page.mouse.move(25,100,{steps:10});await page.mouse.up();
  await expect(dialog).toBeVisible();
  await field.fill('Production camera');
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('alert')).toHaveText('Discard the unsaved device name or code?');
  await button(page,'Keep editing').click();
  await expect(field).toHaveValue('Production camera');
  await page.mouse.click(25,100);
  await button(page,'Keep editing').click();
  await button(page,'Save changes').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.device-head').first()).toHaveAccessibleName(/Production camera/);
  await button(page,'Edit identity').click();
  await field.fill('Discard me');
  await button(page,'Close dialog').click();
  await button(page,'Discard changes').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.device-head').first()).toHaveAccessibleName(/Production camera/);
});

test('native library preview follows the cursor and cleans up on cancel and exact drop',async({page})=>{
  await page.goto('/');await button(page,'New project').click();
  await page.getByLabel('Find equipment').fill('ATEM 2 M/E Constellation HD');
  const tile=button(page,'Inspect profile ATEM 2 M/E Constellation HD');
  const start=(await tile.boundingBox())!;
  const board=(await stage(page).boundingBox())!;
  const ghost=page.locator('.library-drag-ghost');
  const cards=page.locator('.device-card');
  const x=board.x+351,y=board.y+270;
  async function lift(){
    await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
    await page.mouse.down();await page.mouse.move(x,y,{steps:15});await page.mouse.move(x,y);
    await expect(ghost).toBeVisible();await expect(ghost).toContainText('ATEM 2 M/E Constellation HD');
    await expect(page.locator('.library-drag-layer')).toHaveAttribute('data-over-canvas','true');
    await expect.poll(async()=>Math.abs((await ghost.boundingBox())!.x-(x+14))).toBeLessThan(2);
    await expect(cards).toHaveCount(0);
  }
  await lift();await page.keyboard.press('Escape');await page.mouse.up();
  await expect(ghost).toHaveCount(0);await expect(cards).toHaveCount(0);
  await lift();await page.mouse.up();
  await expect(ghost).toHaveCount(0);await expect(cards).toHaveCount(1);
  await expect.poll(async()=>{
    const header=(await cards.first().locator('.device-head').boundingBox())!;
    return Math.hypot(header.x+header.width/2-x,header.y+header.height/2-y);
  }).toBeLessThan(12);
});
