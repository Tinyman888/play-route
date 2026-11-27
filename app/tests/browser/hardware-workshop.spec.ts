import { expect,test,type Page } from '@playwright/test';

const b=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});

test('Hardware & Connector Workshop uses real profiles and keeps board protocols separate',async({page,context})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await b(page,'Open Arena Signal Rehearsal').click();
  await b(page,'Hardware & Connector Workshop').click();
  await expect(page.locator('[data-hit-wire]')).toHaveCount(2);
  await expect(page.locator('.device-card')).toHaveCount(6);
  await context.route('**/*',route=>route.abort());
  const wire=page.locator('[data-hit-wire]').last();
  await wire.press('Enter');
  await expect(page.getByRole('region',{name:'Physical connection'})).toContainText('DIN → BNC');
  await expect(page.getByRole('region',{name:'Physical connection'})).toContainText('DIN 1.0/2.3');
  await b(page,'Inspect Workshop CG workstation HW-CG').press('Enter');
  await page.locator('.physical-port-map summary').click();
  const duo=page.getByRole('region',{name:'DeckLink 1 · Duo 2',exact:true});
  const quad=page.getByRole('region',{name:'DeckLink 2 · Quad 2',exact:true});
  await expect(duo).toContainText('Software channel 3');
  await expect(quad).toContainText('Software channel 5');
  await b(page,'Inspect DeckLink IP HD Optical HW-IP').press('Enter');
  await expect(page.getByRole('complementary',{name:'Inspector panel'})).toContainText('SFP+');
  await expect(page.locator('.device-card').filter({has: b(page,'Inspect DeckLink IP HD Optical HW-IP')}).locator('[data-port-id]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Settings lists the implemented advanced keyboard shortcuts',async({page})=>{
  await page.goto('/');
  await b(page,'New project').click();
  await b(page,'Settings').click();
  await b(page,'Keyboard Shortcuts').click();
  const reference=page.getByRole('region',{name:'Keyboard Shortcuts'});
  for(const [shortcut,action] of [
    ['Ctrl+C','Copy Node'],['Ctrl+V','Paste Node Only'],['Ctrl+Shift+V','Paste with Attributes'],
    ['Ctrl+D','Duplicate with Attributes'],['Alt+drag','Duplicate at the pointer'],
    ['Ctrl+Z','Undo'],['Ctrl+Shift+Z','Redo'],['F2','Rename focused page tab or selected device'],
    ['Shift+F10','Open context actions'],['F','Fit Diagram'],
  ]){
    const row=reference.getByText(shortcut!,{exact:true}).locator('../..');
    await expect(row.getByText(action!,{exact:true})).toBeVisible();
  }
});
