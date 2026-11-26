import { expect,test,type Page } from '@playwright/test';
const b=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});

test('approved Cinematic defaults, theme and all real offline fonts persist',async({page})=>{
  await page.goto('/');
  await b(page,'Settings').click();
  for(const [theme,value] of [['Midnight Grid','dark'],['Slate Light','light'],['Graphite Blue','graphite'],['Olive Tech','olive']] as const){
    await page.getByRole('radio',{name:theme,exact:true}).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme',value);
  }
  for(const font of ['Plus Jakarta Sans','Inter','Manrope']){
    await page.getByLabel('Font family').selectOption(font);
    await expect(page.locator('html')).toHaveAttribute('data-font',font);
    expect(await page.evaluate(async name=>(await document.fonts.load('500 14px "'+name+'"','Play Route test')).some(f=>f.status==='loaded'),font)).toBe(true);
  }
  await page.getByLabel('Font size').selectOption('Large');
  await page.getByLabel('UI density').selectOption('Comfortable');
  await b(page,'Motion & Visual Effects').click();
  await expect(page.getByLabel('Motion preset')).toHaveValue('cinematic');
  const slider=(name:string)=>page.getByRole('slider',{name,exact:true});
  for(const [name,value] of [['Intensity','100'],['Pulse speed','480'],['Glow','100'],['Trail length','108']] as const) await expect(slider(name)).toHaveValue(value);
  await expect(page.getByLabel('Navigation easing')).toHaveValue('glide');
  await expect(page.getByLabel('Endpoint emphasis')).toBeChecked();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-font','Manrope');
  await expect(page.locator('html')).toHaveAttribute('data-size','Large');
  await expect(page.locator('html')).toHaveAttribute('data-theme','olive');
});

test('Locate keeps the selected cable, centers exact anchors, and Fit Connection frames both devices',async({page})=>{
  await page.goto('/');
  await b(page,'Open Esports Lab sample').click();
  await page.locator('.wire-hit').first().press('Enter');
  const selected=page.locator('.wire-selected [data-wire-id]');
  const id=await selected.getAttribute('data-wire-id');
  for(const [role,edge] of [['source',0],['destination',1]] as const){
    await page.getByRole('button',{name:new RegExp('Locate '+role)}).click();
    await expect(stage(page)).toHaveAttribute('data-camera','idle');
    await expect(selected).toHaveAttribute('data-wire-id',id!);
    await expect(page.locator('[data-wire-flow-path]')).toHaveCount(1);
    await expect.poll(()=>selected.evaluate((element,target)=>{
      const wire=element as SVGPathElement, point=wire.getPointAtLength(target?wire.getTotalLength():0).matrixTransform(wire.getScreenCTM()!);
      const bounds=document.querySelector('.canvas-stage')!.getBoundingClientRect();
      return Math.hypot(point.x-bounds.x-bounds.width/2,point.y-bounds.y-bounds.height/2);
    },edge)).toBeLessThan(2);
    await expect(page.locator('.endpoint-card[data-located=true]')).toContainText('Locate '+role);
  }
  await b(page,'Fit Connection').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await expect(selected).toHaveAttribute('data-wire-id',id!);
  const good=await page.locator('.device-related').evaluateAll(cards=>{
    const stage=document.querySelector('.canvas-stage')!.getBoundingClientRect();
    return cards.every(card=>{const box=card.getBoundingClientRect();return box.left>=stage.left&&box.top>=stage.top&&box.right<=stage.right&&box.bottom<=stage.bottom;});
  });
  expect(good).toBe(true);
  await page.getByRole('button',{name:/Locate destination/}).click();
  const bounds=(await stage(page).boundingBox())!;
  await page.mouse.move(bounds.x+40,bounds.y+35);
  await page.mouse.wheel(0,-100);
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await expect(selected).toHaveAttribute('data-wire-id',id!);
});

test('Inspector collapsed groups preserve Full I/O and color wheel cancel/commit are transactional',async({page})=>{
  await page.goto('/');
  await b(page,'Open Esports Lab sample').click();
  await b(page,'Inspect ATEM Main ATEM').press('Enter');
  await expect(page.locator('.inspect-group-toggle[aria-expanded=true]')).toHaveCount(0);
  const ports=page.locator('.device-card').filter({has:b(page,'Inspect ATEM Main ATEM')}).locator('[data-patch-port]');
  const initial=await ports.count();
  expect(initial).toBeGreaterThan(40);
  await b(page,'Expand all').click();
  expect(await page.locator('.inspect-group-toggle[aria-expanded=true]').count()).toBeGreaterThan(2);
  await b(page,'Collapse all').click();
  await expect(ports).toHaveCount(initial);
  await page.getByLabel('Find port').fill('SDI IN 01');
  await expect(b(page,'Locate SDI IN 01')).toBeVisible();
  const revision=page.locator('[data-revision]');
  const prior=Number(await revision.getAttribute('data-revision'));
  await b(page,'Header color').click();
  const wheel=page.locator('.color-wheel');
  await wheel.click({position:{x:96,y:66}});
  await b(page,'Cancel').click();
  await expect(revision).toHaveAttribute('data-revision',String(prior));
  await b(page,'Header color').click();
  await page.getByLabel('HEX',{exact:true}).fill('#445599');
  await b(page,'Save header color').click();
  await expect(revision).toHaveAttribute('data-revision',String(prior+1));
  await b(page,'Undo').click();
  await expect(revision).toHaveAttribute('data-revision',String(prior+2));
});

test('existing Reduced accessibility preferences keep precedence over Cinematic defaults',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('play-route.motion',JSON.stringify({intensity:'reduced',flow:true})));
  await page.goto('/');
  await b(page,'Open Esports Lab sample').click();
  await page.locator('.wire-hit').first().press('Enter');
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(0);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
});
