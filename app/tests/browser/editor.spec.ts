import { chromium, expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const canvas = (page: Page) => page.getByRole('region', { name: 'Diagram canvas' });
const editor = (page: Page) => page.getByRole('main', { name: 'Play Route editor' });
const text = (name: string) => ({ name, exact: true } as const);
async function blank(page: Page) {
  await page.goto('/');
  await page.getByRole('button', text('New project')).click();
  await expect(canvas(page)).toBeVisible();
}
async function legacy(page: Page) {
  const list = page.locator('.legacy-equipment');
  if (await list.getAttribute('open') === null) await list.locator('summary').click();
}
async function place(page: Page, name: string, x: number, y: number) {
  await legacy(page);
  await page.getByRole('button', text('Place ' + name)).click();
  await canvas(page).click({ position: { x, y } });
}
async function menu(page: Page, name: string) {
  await page.getByRole('button', text('Project menu')).click();
  await page.getByRole('button', text(name)).click();
}

test('guest draws HDMI and SDI, rejects an invalid cable, then reloads both links', async ({ page }) => {
  const requested = new Set<string>();
  page.on('request', request => requested.add(new URL(request.url()).origin));
  await blank(page);
  await expect(page.locator('.canvas-count')).toContainText(/0 devices.*0 cables/s);
  await place(page, 'HDMI Source', 180, 180);
  await place(page, 'HDMI Display', 550, 180);
  await place(page, 'SDI Camera', 180, 370);
  await place(page, 'SDI Monitor', 550, 370);
  await page.getByRole('button', text('SRC-01 HDMI OUT')).click();
  await page.getByRole('button', text('MON-01 SDI IN')).click();
  const assistant=page.getByRole('dialog',{name:'Converter Required'});
  await expect(assistant).toContainText('cannot connect directly');
  await assistant.getByRole('button',text('Cancel')).click();
  await page.getByRole('button', text('DSP-01 HDMI IN')).click();
  await expect(page.getByText('Routed', { exact: true })).toBeVisible();
  await expect(page.getByRole('complementary',{name:'Inspector panel'}).getByText('Locate destination', { exact: true })).toBeVisible();
  await page.getByRole('button', text('CAM-01 SDI OUT')).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', text('MON-01 SDI IN')).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.canvas-count')).toContainText(/4 devices.*2 cables/s);
  await expect(editor(page)).toHaveAttribute('data-revision', '6');
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  const ids = await page.locator('[data-wire-id]').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-wire-id')));
  await page.reload();
  await expect(page.locator('.canvas-count')).toContainText(/4 devices.*2 cables/s);
  expect(await page.locator('[data-wire-id]').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-wire-id')))).toEqual(ids);
  expect([...requested]).toEqual([new URL(page.url()).origin]);
});

test('rename, second page and independent view survive navigating and reload', async ({ page }) => {
  await blank(page);
  const projectId = await editor(page).getAttribute('data-project-id');
  const firstPage = await editor(page).getAttribute('data-current-page');
  await page.getByRole('button', text('Edit project title')).click();
  await page.getByRole('textbox', text('Project title')).fill('界'.repeat(121));
  await page.getByRole('button', text('Save title')).click();
  await expect(page.getByRole('alert')).toContainText('120');
  await page.keyboard.press('Escape');
  await expect(editor(page)).toHaveAttribute('data-revision', '0');
  await page.getByRole('button', text('Edit project title')).click();
  await page.getByRole('textbox', text('Project title')).fill('Control Room B');
  await page.getByRole('button', text('Save title')).click();
  await place(page, 'SDI Camera', 180, 170);
  await page.getByRole('button', text('Zoom in')).click();
  const firstZoom = await canvas(page).getAttribute('data-zoom');
  await page.getByRole('button', text('CAM-01 SDI OUT')).click();
  await page.getByRole('button', text('Add page')).click();
  await expect(page.getByRole('button', text('Cancel canvas action'))).toHaveCount(0);
  await expect(page.locator('.canvas-count')).toContainText(/0 devices.*0 cables/s);
  await place(page, 'Audio Monitor', 220, 230);
  const secondPage = await editor(page).getAttribute('data-current-page');
  expect(secondPage).not.toBe(firstPage);
  await menu(page, 'Privacy');
  await expect(page.getByRole('dialog', text('Privacy in this preview'))).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(editor(page)).toHaveAttribute('data-current-page', secondPage!);
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  await page.reload();
  await expect(editor(page)).toHaveAttribute('data-current-page', secondPage!);
  await page.getByRole('button', text('Page 1')).click();
  await expect(canvas(page)).toHaveAttribute('data-zoom', firstZoom!);
  await expect(page.locator('.canvas-count')).toContainText(/1 device.*0 cables/s);
  await page.getByRole('link', text('Play Route home')).click();
  await page.getByRole('button', { name: /Control Room B/ }).click();
  await expect(editor(page)).toHaveAttribute('data-project-id', projectId!);
});

test('drag previews attached cable, Escape cancels, release commits and Undo restores', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open sample/ }).click();
  const card = page.locator('article[data-device-id="dev-C1"]');
  const handle = page.getByRole('button', { name: /Inspect Studio Camera 1/ });
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  const oldPath = await page.locator('[data-wire-id]').first().getAttribute('d');
  const originalX = await card.getAttribute('data-world-x');
  await page.mouse.move(box.x + 24, box.y + 17);
  await page.mouse.down();
  for (const dx of [-20, -40, -60]) {
    await page.mouse.move(box.x + 24 + dx, box.y + 17 + dx / 2);
    const wired = await page.evaluate(() => {
      const edge = document.querySelector('path[data-wire-id]') as SVGPathElement;
      const button = document.querySelector('[data-port-id="C1-output-1"]')!;
      const coordinates = edge.getPointAtLength(0).matrixTransform(edge.getScreenCTM()!);
      const dom = button.getBoundingClientRect();
      return Math.hypot(coordinates.x - dom.x - dom.width / 2, coordinates.y - dom.y - dom.height / 2);
    });
    expect(wired).toBeLessThan(1);
  }
  await expect(page.locator('[data-wire-id]').first()).not.toHaveAttribute('d', oldPath!);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(editor(page)).toHaveAttribute('data-revision', '0');
  await expect(card).toHaveAttribute('data-world-x', originalX!);
  await page.mouse.move(box.x + 24, box.y + 17);
  await page.mouse.down();
  await page.mouse.move(box.x - 45, box.y + 12, { steps: 4 });
  await page.mouse.up();
  await expect(editor(page)).toHaveAttribute('data-revision', '1');
  expect(Number(await card.getAttribute('data-world-x'))).toBeLessThan(0);
  await page.getByRole('button', text('Undo')).click();
  await expect(card).toHaveAttribute('data-world-x', originalX!);
  await expect(editor(page)).toHaveAttribute('data-revision', '2');
});

test('zoom clamps, pan keeps world positions and Fit shows the full diagram', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open sample/ }).click();
  const stage = canvas(page);
  const bounds = (await stage.boundingBox())!;
  const card = page.locator('article[data-device-id="dev-C1"]');
  const x = await card.getAttribute('data-world-x');
  await page.getByRole('button', text('Pan')).click();
  await page.mouse.move(bounds.x + 300, bounds.y + 35);
  const before = Number(await stage.getAttribute('data-view-x'));
  await page.mouse.down();
  await page.mouse.move(bounds.x + 500, bounds.y + 35, { steps: 6 });
  await page.mouse.up();
  expect(Number(await stage.getAttribute('data-view-x')) - before).toBeCloseTo(200);
  await expect(card).toHaveAttribute('data-world-x', x!);
  for (let i=0; i<12; i++) await page.getByRole('button', text('Zoom in')).click();
  await expect(stage).toHaveAttribute('data-zoom', '4');
  await page.getByRole('button', text('Fit diagram')).click();
  await expect(stage).toHaveAttribute('data-camera', 'idle');
  for (const device of await page.locator('article[data-device-id]').all()) {
    const box = (await device.boundingBox())!;
    expect(box.x).toBeGreaterThan(bounds.x); expect(box.y).toBeGreaterThan(bounds.y);
    expect(box.x + box.width).toBeLessThan(bounds.x + bounds.width);
    expect(box.y + box.height).toBeLessThan(bounds.y + bounds.height);
  }
  await page.getByRole('button', text('Reset zoom to 100%')).click();
  await expect(stage).toHaveAttribute('data-zoom', '1');
});

test('keyboard theme, project menu and read-only view preserve the graph', async ({ page }) => {
  await blank(page);
  await page.getByRole('button', text('Settings')).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('radio', text('Slate Light')).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', text('Settings')).click();
  await page.getByRole('radio', text('System')).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.+/);
  await page.keyboard.press('Escape');
  expect(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme)).toBe('dark');
  await page.getByRole('button', text('Project menu')).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', text('Rename project'))).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', text('Project menu'))).toBeFocused();
  await menu(page, 'Open read-only preview');
  await expect(page.getByText('Read-only preview', { exact:true })).toBeVisible();
  await expect(page.getByRole('button', text('Connect'))).toHaveCount(0);
  await expect(page.getByRole('button', text('Add page'))).toHaveCount(0);
  await menu(page, 'Back to editing');
  await expect(editor(page)).toHaveAttribute('data-revision', '0');
});

test('downloads a portable draft and imports it separately while leaving original intact', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open sample/ }).click();
  const originalId = await editor(page).getAttribute('data-project-id');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', text('Download project JSON')).click()]);
  const file = testInfo.outputPath('snapshot.btopo.json');
  await download.saveAs(file);
  const graph = JSON.parse(await readFile(file, 'utf8'));
  expect(graph.pages[0].cables).toHaveLength(5);
  await page.getByLabel('Import project file',{exact:true}).setInputFiles(file);
  await expect(page.getByText('Project imported as a local copy.')).toBeVisible();
  await expect(editor(page)).not.toHaveAttribute('data-project-id', originalId!);
  await expect(page.locator('.canvas-count')).toContainText(/6 devices.*5 cables/s);
  await page.getByRole('link', text('Play Route home')).click();
  await expect(page.getByRole('button', { name: /Studio A \/ Live Production/ })).toHaveCount(2);
});

test('shows memory-only mode and keeps a downloadable copy when storage writes fail', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'projects') throw new DOMException('Disk quota exceeded', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await blank(page);
  await expect(page.getByText('Memory only', { exact: true })).toBeVisible();
  await expect(page.getByText('Saved locally', { exact: true })).toHaveCount(0);
  await place(page, 'Audio Mixer', 240, 180);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', text('Download recovery copy')).click()]);
  const file = testInfo.outputPath('recovery.json');
  await download.saveAs(file);
  expect(JSON.parse(await readFile(file, 'utf8')).pages[0].devices[0].name).toBe('Audio Mixer');
});

test('reports blocked browser storage before editing', async ({ page }) => {
  await page.addInitScript(() => { IDBFactory.prototype.open = function () { throw new DOMException('Blocked', 'SecurityError'); }; });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Browser storage is unavailable');
  await page.getByRole('button', text('New project')).click();
  await expect(page.getByText('Memory only', { exact:true })).toBeVisible();
});

test('committed local draft persists across closing and reopening Chrome', async ({ baseURL }, testInfo) => {
  const profile = testInfo.outputPath('persistent-profile');
  const first = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 900 } });
  let url = '';
  try {
    const page = first.pages()[0]!;
    await page.goto(baseURL!);
    await page.getByRole('button', { name: /Open sample/ }).click();
    await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
    url = page.url();
  } finally { await first.close(); }
  const second = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 900 } });
  try {
    const page = second.pages()[0]!;
    await page.goto(url);
    await expect(page.locator('.canvas-count')).toContainText(/6 devices.*5 cables/s);
    await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();
  } finally { await second.close(); }
});

test('filters audio and video without creating graph revisions', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Open sample/ }).click();
  const bounds = (await canvas(page).boundingBox())!;
  for (const [name, x] of [['Audio Mixer', 260], ['Audio Monitor', 650]] as const) {
    await legacy(page);
  await page.getByRole('button', text('Place ' + name)).click();
    await canvas(page).click({ position: { x, y: Math.round(bounds.height - 65) } });
  }
  await page.getByRole('button', text('MIX-01 LINE OUT')).click();
  await page.getByRole('button', text('AUD-01 LINE IN')).click();
  const revision = await editor(page).getAttribute('data-revision');
  const signalFilters = page.locator('.signal-inline');
  await signalFilters.getByRole('button', text('Video')).click();
  await expect(page.locator('[data-wire-id]')).toHaveCount(1);
  await signalFilters.getByRole('button', text('Audio')).click();
  await expect(page.locator('[data-wire-id]')).toHaveCount(0);
  await expect(editor(page)).toHaveAttribute('data-revision', revision!);
});

for (const width of [390, 768]) {
  test('touch at ' + width + ' px can add, connect, inspect, and switch pages without overflow', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ viewport: { width, height: 850 }, hasTouch: true, isMobile: true, colorScheme: 'dark' });
    const page = await context.newPage();
    await page.goto(baseURL!);
    if (width === 390) {
      await page.getByRole('button', text('Menu')).tap();
      await expect(page.getByRole('button', text('Play Route help'))).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', text('Play Route help'))).toHaveCount(0);
    }
    await page.getByRole('button', text('New project')).tap();
    await expect(canvas(page)).toBeVisible();
    for (const [name, x, y] of [['HDMI Source', 113, 140], ['HDMI Display', width === 390 ? 269 : 490, 342]] as const) {
      await page.getByRole('button', text('Equipment')).tap();
      await legacy(page);
  await page.getByRole('button', text('Place ' + name)).tap();
      await canvas(page).tap({ position: { x, y } });
    }
    await page.getByRole('button', text('SRC-01 HDMI OUT')).tap();
    await page.getByRole('button', text('Choose port')).tap();
    await page.getByRole('dialog').getByRole('button', { name: /DSP-01 · HDMI IN/ }).tap();
    await expect(page.locator('.canvas-count')).toContainText(/2 devices.*1 cable/s);
    await page.getByRole('button', text('Inspector')).tap();
    await expect(page.getByRole('complementary',{name:'Inspector panel'}).getByText('Locate destination', { exact: true })).toBeVisible();
    if (width === 768) {
      const stage = canvas(page), bounds = (await stage.boundingBox())!;
      const x = bounds.x + 35, y = bounds.y + bounds.height - 120;
      const before = Number(await stage.getAttribute('data-view-x'));
      const session = await context.newCDPSession(page);
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 0 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 80, y, id: 0 }] });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await expect.poll(async () => Number(await stage.getAttribute('data-view-x')) - before).toBeCloseTo(80);
      await expect(page.getByRole('complementary',{name:'Inspector panel'}).getByText('Locate destination', { exact: true })).toBeVisible();
      await session.detach();
    }
    await page.getByRole('button', text('Close inspector')).tap();
    await page.getByRole('button', text('Add page')).tap();
    await expect(page.locator('.canvas-count')).toContainText(/0 devices.*0 cables/s);
    await page.getByRole('button', text('Page 1')).tap();
    await expect(page.locator('.canvas-count')).toContainText(/2 devices.*1 cable/s);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await context.close();
  });
}

