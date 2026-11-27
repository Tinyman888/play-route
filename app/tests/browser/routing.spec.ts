import { expect,test,type Page } from '@playwright/test';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:Page)=>page.locator('.canvas-stage');
const wires=(page:Page)=>page.locator('.wire[data-route-state]');
const picked=(page:Page)=>page.locator('.wire-primary .wire-line');
async function demo(page:Page){
  await page.goto('/');
  await button(page,'Open Arena Signal Rehearsal').click();
  await expect(page.locator('.canvas-count')).toContainText(/18 devices.*24 cables/s);
  await button(page,'Routing Exercises').click();
  await expect(wires(page)).toHaveCount(3);
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
}
async function hitsBodies(page:Page){
  return picked(page).evaluate(element=>{
    const path=element as SVGPathElement;
    const bodies=Array.from(document.querySelectorAll<HTMLElement>('.device-card[data-device-id]')).map(node=>({
      tag:node.querySelector('button')?.getAttribute('aria-label'),
      left:Number(node.dataset.worldX),top:Number(node.dataset.worldY),
      width:Number.parseFloat(node.style.width),height:Number.parseFloat(node.style.height),
    }));
    const hits=new Set<string|undefined|null>();
    const length=path.getTotalLength();
    for(let i=1;i<length;i+=1){
      const {x,y}=path.getPointAtLength(i);
      for(const b of bodies)if(x>b.left+.02&&x<b.left+b.width-.02&&y>b.top+.02&&y<b.top+b.height-.02)hits.add(b.tag);
    }
    return [...hits];
  });
}
test('reverse and forward routes in the rehearsal sample have rounded collision-free geometry and a matching pulse',async({page})=>{
  await demo(page);
  for(const [index,name] of [[0,'Return camera'],[1,'Stage camera']] as const){
    await page.locator('.wire-hit').nth(index).press('Enter');
    await expect(page.locator('[data-connection-route]')).toHaveAttribute('data-connection-route','routed');
    await expect(page.locator('.endpoint-card').first()).toContainText(name);
    await expect(picked(page)).toHaveAttribute('d',/ Q/);
    expect(await hitsBodies(page)).toEqual([]);
    const visiblePath=await picked(page).getAttribute('d');
    await expect(page.locator('[data-wire-flow-path]')).toHaveAttribute('data-wire-flow-path',visiblePath!);
    await expect(picked(page)).toHaveCSS('stroke-dasharray','none');
  }
  await page.locator('.wire-hit').first().press('Enter');
  await button(page,'Fit Connection').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  expect(await picked(page).evaluate(element=>{
    const p=element as SVGPathElement,m=p.getScreenCTM()!;
    const view=p.closest('.canvas-stage')!.getBoundingClientRect();
    const length=p.getTotalLength();
    return Array.from({length:40},(_,i)=>p.getPointAtLength(length*i/39).matrixTransform(m)).every(point=>point.x>=view.left&&point.x<=view.right&&point.y>=view.top&&point.y<=view.bottom);
  })).toBe(true);
});
test('obstructed exit visibly reports a blocked route and reroutes after moving the obstacle',async({page})=>{
  await demo(page);
  const hit=page.locator('.wire-hit').last();
  const cableId=(await hit.getAttribute('data-hit-wire'))!;
  await hit.press('Enter');
  await expect(page.locator('[data-connection-route]')).toHaveAttribute('data-connection-route','blocked');
  await expect(page.getByText(/Port clearance is blocked by/)).toBeVisible();
  await expect(picked(page)).toHaveCSS('stroke-dasharray','5px, 5px');
  await expect(page.locator('[data-wire-flow-path][data-unresolved=true]')).toHaveAttribute('data-wire-flow-path',(await picked(page).getAttribute('d'))!);
  const blocker=page.getByRole('button',{name:'Inspect Move this panel to clear the port TEST-BLOCK'});
  const box=(await blocker.boundingBox())!;
  const zoom=Number(await stage(page).getAttribute('data-zoom'));
  const x=box.x+22,y=box.y+box.height/2;
  await page.mouse.move(x,y);await page.mouse.down();
  await page.mouse.move(x,y-290*zoom,{steps:12});
  await page.mouse.up();
  await hit.press('Enter');
  await expect(page.locator('[data-connection-route]')).toHaveAttribute('data-connection-route','routed');
  await expect(hit).toHaveAttribute('data-hit-wire',cableId);
  await expect(picked(page)).toHaveCSS('stroke-dasharray','none');
  expect(await hitsBodies(page)).toEqual([]);
  await expect(wires(page)).toHaveCount(3);
  await button(page,'Undo').click();
  await expect(page.locator('[data-connection-route]')).toHaveAttribute('data-connection-route','blocked');
});
