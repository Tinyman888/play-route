import { expect, test, type Page } from '@playwright/test';
import { cables, cameraOver, easingAt, focusAt, home, roundedPath, type Easing } from '../src/scene';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const lab=(page:Page)=>page.locator('.lab');
const diagram=(page:Page)=>page.locator('.diagram');
const base=(page:Page,id:string)=>page.locator('[data-route="'+id+'"]');
const row=(page:Page,id:string)=>page.locator('[data-endpoint="'+id+'"]');
const world=(page:Page)=>page.locator('[data-world]');
const pathButton=(page:Page,name:string)=>button(page,'Select '+name+' cable');

test('route corner insets remain bounded and camera easing lands exactly',()=>{
  expect(roundedPath([[0,0],[10,0],[10,4],[25,4]],15)).toBe('M 0 0 L 8 0 Q 10 0 10 2 L 10 2 Q 10 4 12 4 L 25 4');
  for(const easing of ['Balanced','Glide','Quick'] as const satisfies Easing[]) {
    expect(easingAt(easing,0)).toBeCloseTo(0);
    expect(easingAt(easing,1)).toBeCloseTo(1);
    let last=0;
    for(let i=1;i<=100;i++){
      const value=easingAt(easing,i/100);
      expect(value).toBeGreaterThanOrEqual(last);
      last=value;
    }
  }
  const target=focusAt([619,192],1.34);
  expect(cameraOver(home,target,0)).toEqual(home);
  expect(cameraOver(home,target,1)).toEqual(target);
});

test('all presets change real effects on the diagram',async({page})=>{
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Motion Design Lab'})).toBeVisible();
  const presets=page.getByRole('group',{name:'Motion preset'});
  await expect(lab(page)).toHaveAttribute('data-preset','Premium');
  await expect(page.locator('.beam-trail')).toHaveCount(8);
  const settings=[['Technical',330,30,26],['Premium',280,64,62],['Cinematic',245,90,100]] as const;
  for(const [name,speed,glow,trail] of settings){
    const control=presets.getByRole('button',{name:new RegExp(name)});
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed','true');
    await expect(page.getByRole('slider',{name:'Pulse speed',exact:true})).toHaveValue(String(speed));
    await expect(page.getByRole('slider',{name:'Glow',exact:true})).toHaveValue(String(glow));
    await expect(page.getByRole('slider',{name:'Trail length',exact:true})).toHaveValue(String(trail));
    await expect(page.locator('.beam-head')).toHaveCount(1);
    await expect(page.locator('.beam-head')).toHaveCSS('animation-name','sweep');
  }
  await presets.getByRole('button',{name:/Reduced/}).click();
  await expect(page.locator('[data-flight]')).toHaveCount(0);
  await expect(page.locator('.port-halo')).toHaveCount(0);
  await expect(page.locator('.patch-row[data-emphasized=true]')).toHaveCount(2);
  await expect(page.getByRole('slider',{name:'Pulse speed',exact:true})).toBeDisabled();
});

test('each cable selects from its SVG hit area, selects only its own endpoints, and clears by keyboard',async({page})=>{
  await page.goto('/');
  await pathButton(page,'Replay Feed').press('Enter');
  await expect(pathButton(page,'Replay Feed')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('[data-flight]')).toHaveAttribute('data-flight','replay');
  await expect(row(page,'source-replay')).toHaveAttribute('data-emphasized','true');
  await expect(row(page,'destination-replay')).toHaveAttribute('data-emphasized','true');
  await expect(row(page,'source-key')).toHaveAttribute('data-emphasized','false');
  await expect(page.locator('.port-halo')).toHaveCount(2);
  await pathButton(page,'Replay Feed').press('Enter');
  await expect(page.locator('[data-flight]')).toHaveCount(0);
  await expect(page.locator('.patch-row[data-emphasized=true]')).toHaveCount(0);
  await expect(button(page,'Locate source')).toBeDisabled();
  await button(page,'Graphics Key').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-flight]')).toHaveCount(0);
});

test('speed, glow and trail controls modify visible rendering',async({page})=>{
  await page.goto('/');
  const oldDuration=await page.locator('.beam-head').evaluate(node=>parseFloat(getComputedStyle(node).animationDuration));
  await page.getByRole('slider',{name:'Pulse speed',exact:true}).press('End');
  await expect.poll(()=>page.locator('.beam-head').evaluate(node=>parseFloat(getComputedStyle(node).animationDuration))).toBeLessThan(oldDuration);
  await page.getByRole('slider',{name:'Trail length',exact:true}).press('Home');
  await expect(page.locator('.beam-trail')).toHaveCount(0);
  await expect(page.locator('.beam-head')).toHaveCount(1);
  await page.getByRole('slider',{name:'Glow',exact:true}).press('Home');
  await expect(page.locator('.wire[data-selected=true] .wire-aura')).toHaveCSS('opacity','0');
  await page.getByLabel('Endpoint emphasis').uncheck();
  await expect(page.locator('.patch-row[data-emphasized=true]')).toHaveCount(0);
  await expect(page.locator('.beam-head')).toHaveCount(1);
  await page.getByRole('slider',{name:'Intensity',exact:true}).press('Home');
  await expect(page.locator('[data-flight]')).toHaveCount(0);
  await expect(page.locator('.wire[data-selected=true]')).toHaveCount(1);
  await page.getByRole('slider',{name:'Intensity',exact:true}).press('End');
  await expect(page.locator('[data-flight]')).toHaveCount(1);
});

test('path, normalized stroke and hardware anchors stay aligned on short and long cables',async({page})=>{
  await page.goto('/');
  const sizes=[];
  for(const cable of cables) {
    await pathButton(page,cable.title).press('Enter');
    if(await pathButton(page,cable.title).getAttribute('aria-pressed')==='false') await pathButton(page,cable.title).press('Enter');
    const stats=await base(page,cable.id).evaluate((el,id)=>{
      const wire=el as SVGPathElement;
      const distance=wire.getTotalLength();
      const first=wire.getPointAtLength(0), last=wire.getPointAtLength(distance);
      const anchor=(side:string)=>document.querySelector<SVGCircleElement>('[data-anchor="'+side+'-'+id+'"]')!;
      const start=anchor('source'),finish=anchor('destination');
      const beam=document.querySelector('.beam-head')!;
      return {
        distance, curve:wire.getAttribute('d'),beam:beam.getAttribute('d'),
        start:Math.hypot(first.x-start.cx.baseVal.value,first.y-start.cy.baseVal.value),
        end:Math.hypot(last.x-finish.cx.baseVal.value,last.y-finish.cy.baseVal.value),
      };
    },cable.id);
    expect(stats.start).toBeLessThan(.02);
    expect(stats.end).toBeLessThan(.02);
    expect(stats.curve).toMatch(/ Q /);
    expect(stats.beam).toBe(stats.curve);
    sizes.push(stats.distance);
  }
  expect(sizes[2]!).toBeGreaterThan(sizes[0]!*1.48);
});

test('the two UI engines visibly scale the same content and preserve the physical anchor',async({page})=>{
  await page.goto('/');
  const anchor=page.locator('[data-anchor="source-replay"]');
  const midpoint=async()=>{const box=(await anchor.boundingBox())!;return [box.x+box.width/2,box.y+box.height/2];};
  const before=await midpoint();
  await button(page,'Replay Feed').click();
  const content=row(page,'source-replay').locator('.patch-content');
  await expect(content).toHaveAttribute('data-engine','Native CSS');
  await expect.poll(()=>content.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.07,2);
  await page.getByLabel('UI transitions').selectOption('Motion for React');
  await button(page,'Graphics Fill').click();
  await button(page,'Replay Feed').click();
  await expect(content).toHaveAttribute('data-engine','Motion for React');
  await expect(page.locator('[data-panel-engine="Motion for React"]').filter({hasText:'Replay Feed'})).toBeVisible();
  await expect.poll(()=>content.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.07,2);
  const after=await midpoint();
  expect(Math.hypot(after[0]!-before[0]!,after[1]!-before[1]!)).toBeLessThan(.02);
  await page.getByLabel('Cable pulse').selectOption('M1.4.1 reference');
  await expect(page.locator('.reference-flight animateMotion')).toHaveCount(3);
  await expect(page.locator('.beam')).toHaveCount(0);
});

test('Locate and Fit settle exactly, and pointer pan interrupts the camera',async({page})=>{
  await page.goto('/');
  await page.getByLabel('Navigation easing').selectOption('Quick');
  await button(page,'Locate destination').click();
  await expect(diagram(page)).toHaveAttribute('data-navigating','true');
  await expect(diagram(page)).toHaveAttribute('data-navigating','false');
  await expect(page.getByLabel('Current zoom')).toHaveText('134%');
  const actual=await world(page).evaluate(el=>{
    const m=(el as SVGGElement).transform.baseVal.consolidate()!.matrix;
    return {x:m.e,y:m.f,zoom:m.a};
  });
  const target=focusAt([619,192],1.34);
  for(const component of ['x','y','zoom'] as const) expect(actual[component]).toBeCloseTo(target[component],3);
  await button(page,'Fit diagram').click();
  await expect(diagram(page)).toHaveAttribute('data-navigating','true');
  const bounds=(await page.locator('.stage').boundingBox())!;
  await page.mouse.move(bounds.x+24,bounds.y+20);
  await page.mouse.down();
  await page.mouse.move(bounds.x+95,bounds.y+52,{steps:8});
  await page.mouse.up();
  await expect(diagram(page)).toHaveAttribute('data-navigating','false');
  const interrupted=await world(page).getAttribute('transform');
  await page.waitForTimeout(560);
  await expect(world(page)).toHaveAttribute('transform',interrupted!);
  await button(page,'Fit diagram').click();
  await expect(world(page)).toHaveAttribute('transform','translate(0 0) scale(1)');
  await expect(page.getByLabel('Current zoom')).toHaveText('100%');
});

test('OS Reduced Motion overrides the preset, and the lab stays local at a narrow viewport',async({page})=>{
  const origins=new Set<string>();
  page.on('request',request=>origins.add(new URL(request.url()).origin));
  await page.setViewportSize({width:390,height:850});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.getByText('System Reduced Motion is active.')).toBeVisible();
  await expect(page.locator('[data-flight]')).toHaveCount(0);
  await expect(page.locator('.patch-row[data-emphasized=true]')).toHaveCount(2);
  await button(page,'Locate source').click();
  await expect(diagram(page)).toHaveAttribute('data-navigating','false');
  await expect(page.getByLabel('Current zoom')).toHaveText('134%');
  await button(page,'Light').click();
  await expect(lab(page)).toHaveAttribute('data-theme','light');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  const state=await page.evaluate(async()=>({local:localStorage.length,databases:(await indexedDB.databases()).length}));
  expect(state).toEqual({local:0,databases:0});
  expect(origins).toEqual(new Set([new URL(page.url()).origin]));
});
