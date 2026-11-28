import { expect, test } from '@playwright/test';

test('selected path animates its actual geometry and marks both endpoints, with persisted focus and reduced motion', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:/Open sample/}).click();
  const control = page.getByRole('button',{name:'Settings',exact:true});
  const openMotion=async()=>{await control.click();await page.getByRole('button',{name:'Motion & Visual Effects',exact:true}).click();};
  await openMotion();
  await page.getByRole('checkbox',{name:'Focus Mode'}).check();
  await page.getByRole('button',{name:'Close dialog'}).click();
  const hit = page.getByRole('button',{name:'3G-SDI cable 1',exact:true});
  await hit.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(1);
  expect(await page.locator('[data-wire-flow-path]').getAttribute('data-wire-flow-path')).toBe(await page.locator('.wire-selected .wire-line').getAttribute('d'));
  const offsets=await page.locator('.signal-core').evaluate(lead=>{
    const animation=lead.getAnimations()[0]!;
    animation.pause();
    const duration=Number(animation.effect!.getTiming().duration);
    animation.currentTime=duration/4;
    const first=parseFloat(getComputedStyle(lead).strokeDashoffset);
    animation.currentTime=duration*.75;
    const second=parseFloat(getComputedStyle(lead).strokeDashoffset);
    animation.play();
    return [first,second];
  });
  expect(offsets[0]).toBeGreaterThan(offsets[1]!);
  await expect(page.locator('.signal-spectrum-color')).toHaveCount(5);
  await expect(page.locator('.wire-selected .wire-endpoint-halo')).toHaveCount(2);
  await expect(page.locator('.device-related')).toHaveCount(2);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
  await expect(page.locator('.device-card.scene-dim')).toHaveCount(4);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(0);
  await expect(page.locator('.wire-endpoint-halo')).toHaveCount(0);
  await expect(page.locator('.endpoint-lit')).toHaveCount(2);
  await page.reload();
  await openMotion();
  await expect(page.getByRole('checkbox',{name:'Focus Mode'})).toBeChecked();
});

test('Spectrum, Original and Aurora retain the base cable color and stop in reduced motion',async({page})=>{
  await page.goto('/');
  const b=(name:string)=>page.getByRole('button',{name,exact:true});
  await b('Open Arena Signal Rehearsal').click();await b('Routing Exercises').click();
  const hit=page.locator('[data-route-state=blocked] .wire-hit').first();
  await hit.press('Enter');
  const wire=page.locator('.wire-primary .wire-line');
  const flow=page.locator('.canvas-stage [data-wire-flow-path]');
  const ownColor=await wire.evaluate(w=>getComputedStyle(w).stroke);
  const colors=()=>flow.locator('.signal-trail').evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n).stroke)).size);
  await expect(flow).toHaveAttribute('data-pulse-style','spectrum');
  const layer=await page.locator('.canvas-stage .wire-motion-layer').boundingBox();
  const stage=await page.locator('.canvas-stage').boundingBox();
  expect(layer?.width).toBe(stage?.width);
  expect(layer?.height).toBe(stage?.height);
  await expect(flow).toHaveAttribute('data-unresolved','true');
  await expect(flow.locator('.signal-spectrum-color')).toHaveCount(5);
  await expect(wire).toHaveCSS('stroke-dasharray','5px, 5px');
  expect(await wire.evaluate(w=>getComputedStyle(w).stroke)).toBe(ownColor);
  for(const style of ['original','aurora']){
    await b('Settings').click();await b('Motion & Visual Effects').click();
    await page.getByLabel('Pulse style').selectOption(style);
    await expect(page.getByRole('img',{name:'Cable pulse preview'}).locator('[data-pulse-style]')).toHaveAttribute('data-pulse-style',style);
    await b('Close dialog').click();
    await expect(flow).toHaveAttribute('data-pulse-style',style);
    expect(await colors()).toBe(style==='original'?1:8);
    expect(await wire.evaluate(w=>getComputedStyle(w).stroke)).toBe(ownColor);
    await expect(wire).toHaveCSS('stroke-dasharray','5px, 5px');
  }
  await page.reload();await hit.press('Enter');
  await expect(flow).toHaveAttribute('data-pulse-style','aurora');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(flow).toHaveCount(0);
  await expect(wire).toHaveCSS('stroke-dasharray','5px, 5px');
});

test('Spectrum adapts a fixed set of strokes to short and long rounded routes',async({page})=>{
  await page.goto('/');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Open Arena Signal Rehearsal').click();
  await button('Camera, Audio & Spectrum Workshop').click();
  const routes=await page.locator('[data-route-state=routed] path[data-wire-id]').evaluateAll(nodes=>nodes.map(node=>{
    const path=node as SVGPathElement;
    return {id:path.dataset.wireId!,d:path.getAttribute('d')!,length:path.getTotalLength()};
  }).sort((a,b)=>a.length-b.length));
  const short=routes[0]!;
  const long=[...routes].reverse().find(route=>route.d.includes('Q')&&route.length>short.length)!;
  expect(long).toBeDefined();
  const hit=(id:string)=>page.locator('[data-hit-wire="'+id+'"]');
  const overlay=page.locator('.canvas-stage [data-wire-flow-path]');
  const chain=overlay.locator('[data-spectrum-pulse-count]');

  await hit(short.id).press('Enter');
  await expect(overlay).toHaveAttribute('data-wire-flow-path',short.d);
  await expect(chain).toBeAttached();
  const shortCount=Number(await chain.getAttribute('data-spectrum-pulse-count'));
  expect(shortCount).toBeGreaterThanOrEqual(2);

  await hit(long.id).press('Shift+Enter');
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(2);
  await expect(overlay).toHaveCount(1);
  await expect(overlay).toHaveAttribute('data-wire-flow-path',long.d);
  await expect(overlay).toHaveAttribute('data-unresolved','false');
  await expect(page.locator('.wire-primary .wire-line')).toHaveCSS('stroke-dasharray','none');
  await expect(chain).toBeAttached();
  const longCount=Number(await chain.getAttribute('data-spectrum-pulse-count'));
  expect(longCount).toBeGreaterThan(shortCount);
  const metrics=await chain.locator('path').evaluateAll(nodes=>nodes.map(node=>{
    const css=getComputedStyle(node);
    const start=Number(css.getPropertyValue('--start'));
    const end=Number(css.getPropertyValue('--end'));
    return {d:node.getAttribute('d'),stroke:css.stroke,start,end,seconds:parseFloat(css.animationDuration),
      dash:css.strokeDasharray.split(/[, ]+/).map(parseFloat),filter:css.filter};
  }));
  expect(metrics).toHaveLength(7);
  const colors=metrics.slice(1,6);
  expect(new Set(colors.map(track=>track.stroke)).size).toBe(5);
  const spacing=long.length/longCount;
  for(const [index,track] of colors.entries()){
    expect(track.d).toBe(long.d);
    expect(track.start).toBeCloseTo(-index*spacing,3);
    expect(track.dash[0]).toBeGreaterThan(0);
    expect(track.dash[0]).toBeLessThan(spacing);
    expect((track.start-track.end)/track.seconds).toBeCloseTo(480,1);
    expect(track.filter).toBe('none');
  }
  expect(metrics[0]!.dash.reduce((a,b)=>a+b)).toBeCloseTo(spacing,2);
  expect(metrics[6]!.dash.reduce((a,b)=>a+b)).toBeCloseTo(spacing,2);

  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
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

test('finished and reduced device motion release their transient canvas elements',async({page})=>{
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await button('New project').click();
  await page.addStyleTag({content:'.device-enter,.device-exit { animation-duration: 30s !important; }'});
  await page.locator('.legacy-equipment summary').click();
  await button('Add HDMI Source at center').click();

  const card=page.locator('.device-card[data-device-id]');
  await expect(card).toHaveClass(/device-enter/);
  await card.evaluate(node=>node.getAnimations().find(animation=>animation instanceof CSSAnimation&&animation.animationName==='device-in')!.finish());
  await expect(card).not.toHaveClass(/device-enter/);

  await button('Undo').click();
  const exit=page.locator('.device-exit');
  await expect(exit).toHaveCount(1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(exit).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(exit).toHaveCount(0);
  await expect(card).toHaveCount(0);
});
