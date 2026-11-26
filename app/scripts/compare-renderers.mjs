import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.PLAY_ROUTE_BENCH_URL || 'http://127.0.0.1:4318';
const browser = await chromium.launch({channel:'chrome',headless:true});
const summaries = [];
try {
  for (const renderer of ['custom','xyflow']) {
    const measurements = [];
    for (const dpr of [1,2]) {
      const page = await browser.newPage({viewport:{width:1200,height:800},deviceScaleFactor:dpr,colorScheme:'dark'});
      for (const zoom of [.1,1,4]) {
        await page.goto(base + '/experiments/renderers.html?renderer=' + renderer + '&zoom=' + zoom);
        const visiblePort = page.locator('[data-device-id="node-0"] [data-port-id="p2"]');
        await visiblePort.waitFor({state:'attached',timeout:15000});
        await page.locator('[data-wire-id="link-0"]').waitFor({state:'attached',timeout:15000});
        const delta = await page.evaluate(() => {
          const button = document.querySelector('[data-device-id="node-0"] [data-port-id="p2"]');
          const edge = document.querySelector('[data-wire-id="link-0"]');
          const box = button.getBoundingClientRect();
          const point = edge.getPointAtLength(0).matrixTransform(edge.getScreenCTM());
          return Math.hypot(point.x - box.left - box.width / 2, point.y - box.top - box.height / 2);
        });
        measurements.push({ dpr,zoom,anchorErrorCssPx:Math.round(delta*1000)/1000 });
        if (dpr === 1 && zoom === 1) {
          await visiblePort.focus();
          await page.keyboard.press('Enter');
          const to = page.locator('[data-device-id="node-1"] [data-port-id="p0"]');
          await to.focus(); await page.keyboard.press('Enter');
          const hit = renderer === 'xyflow' ? page.locator('[data-wire-id="link-0"]') : page.getByRole('button',{name:'3G-SDI cable 1',exact:true});
          await hit.focus(); await page.keyboard.press('Enter');
          if (await page.locator('[data-ports]').getAttribute('data-ports') !== '2' ||
              await page.locator('[data-picked]').getAttribute('data-picked') !== 'link-0') throw new Error(renderer + ' failed keyboard port or wire interaction');
        }
      }
      await page.close();
    }
    const timings = [];
    for (const nodes of [100,250]) {
      const page = await browser.newPage({viewport:{width:1200,height:800},colorScheme:'dark'});
      await page.goto(base + '/experiments/renderers.html?renderer=' + renderer + '&zoom=0.45&nodes=' + nodes);
      await page.locator('[data-device-id="node-' + (nodes - 1) + '"]').waitFor({state:'attached',timeout:15000});
      await page.evaluate(() => {
        window.panSamples = [];
        window.addEventListener('pointermove', event => {
          if (event.buttons !== 1) return;
          const start = performance.now();
          requestAnimationFrame(() => requestAnimationFrame(() => window.panSamples.push(performance.now() - start)));
        },{capture:true});
      });
      for (let round=0; round<3; round++) {
        await page.mouse.move(32, 382+round*20); await page.mouse.down();
        await page.mouse.move(95, 413+round*20,{steps:12});
        await page.mouse.up();
      }
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const samples = (await page.evaluate(() => window.panSamples)).sort((a,b) => a-b);
      if (samples.length < 20) throw new Error('Insufficient pointer samples');
      timings.push({nodes,edges:nodes===250?400:150,samples:samples.length,p95TwoFrameMs:Math.round(samples[Math.ceil(.95*samples.length)-1]*10)/10});
      await page.close();
    }
    summaries.push({renderer,anchorAlignment:measurements,keyboardPortAndWire:true,syntheticPan:timings});
  }
  console.log(JSON.stringify(summaries,null,2));
  await writeFile('renderer-comparison.json', JSON.stringify({browser:browser.version(),method:'Local Vite development harness, real Chrome, two requestAnimationFrame callbacks after each pointer move; includes display scheduling. This is a relative smoke test, not a product latency claim.',renderers:summaries},null,2)+'\n');
} finally {
  await browser.close();
}
