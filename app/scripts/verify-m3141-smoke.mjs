import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const [url, output, fixture] = process.argv.slice(2);
const project = JSON.parse(await readFile(fixture, 'utf8'));
const workshop = project.pages.find(page => page.title === 'Camera, Audio & Spectrum Workshop');
const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1760, height: 1080 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const button = name => page.getByRole('button', { name, exact: true });
const wireCount = count => page.waitForFunction(expected => document.querySelectorAll('[data-wire-id]').length === expected, count);

try {
  assert.equal(await (await context.request.get(new URL('__play-route-local', url).href)).text(), 'PLAY_ROUTE_M3141');
  await page.goto(url);
  await button('Open Arena Signal Rehearsal').click();
  await button(workshop.title).click();
  await wireCount(8);
  assert.equal(await page.locator('.device-card').count(), 10);
  assert.equal(await page.locator('[data-route-state=routed]').count(), 7);
  const blocked = page.locator('[data-route-state=blocked]');
  await blocked.locator('[data-hit-wire]').press('Enter');
  const pulse = page.locator('.canvas-stage [data-wire-flow-path][data-pulse-style=spectrum][data-unresolved=true]');
  await pulse.waitFor({state:'attached'});
  const layer = await pulse.evaluate(element => element.ownerSVGElement.getBoundingClientRect().toJSON());
  const stage = await page.locator('.canvas-stage').boundingBox();
  assert.equal(layer.width, stage.width);
  assert.equal(layer.height, stage.height);
  const line = blocked.locator('[data-wire-id]');
  assert.equal(await pulse.getAttribute('data-wire-flow-path'), await line.getAttribute('d'));
  assert.equal(await line.evaluate(el => getComputedStyle(el).strokeDasharray), '5px, 5px');
  await page.locator('[data-connection-route=blocked]').waitFor();

  const pairing = structuredClone(workshop);
  pairing.devices = pairing.devices.filter(device => ['WORK-ATEM','WORK-CAM'].includes(device.code));
  pairing.cables = [];
  for (const device of pairing.devices) {
    device.at = {x: device.code === 'WORK-CAM' ? 75 : 770,y: 90};
    device.defaultMode = 'full';
  }
  await page.getByLabel('Import project file').setInputFiles({
    name: 'm3141-smoke.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...project, pages: [pairing] })),
  });
  await wireCount(0);
  const port = (code, key) => {
    const id = pairing.devices.find(device => device.code === code).ports.find(entry => entry.key === key).id;
    return page.locator('button[data-port-id="' + id + '"]');
  };
  await port('WORK-CAM', 'sdi-out').press('Enter');
  await port('WORK-ATEM', 'sdi-input-1').press('Enter');
  await wireCount(1);
  await button('Undo').click();
  await wireCount(0);
  assert.deepEqual(errors, []);
  const result = { url, marker: 'PLAY_ROUTE_M3141', browser: browser.version(), isolated: true,
    workshop: { devices: 10, cables: 8, routed: 7, blocked: 1 },
    spectrumOnDashedCable: true, createdCompatibleCameraToAtemCable: true, undo: true, errors };
  await writeFile(output, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
