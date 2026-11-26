import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const base = process.env.PLAY_ROUTE_TEST_URL || 'http://127.0.0.1:4317';
const directory = process.env.PLAY_ROUTE_SCREENSHOT_DIR || 'screenshots';
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const checks = [];
try {
  for (const mode of ['dark','light','mobile']) {
    const mobile = mode === 'mobile';
    const context = await browser.newContext({ viewport: mobile ? {width:390,height:850} : {width:1440,height:900},
      deviceScaleFactor:1,colorScheme:mode==='light'?'light':'dark',hasTouch:mobile,isMobile:mobile });
    const page = await context.newPage();
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    const started = performance.now();
    await page.goto(base);
    await page.getByRole('button',{name:/Open sample/}).waitFor();
    const homeMs = Math.round(performance.now()-started);
    if (mode === 'dark') await page.screenshot({path:path.join(directory,'beranda-m1.png'),animations:'disabled'});
    await page.getByRole('button',{name:/Open sample/}).click();
    await page.getByText('Saved locally',{exact:true}).waitFor();
    if (!mobile) {
      if (mode === 'dark') {
        await page.getByRole('button',{name:/Inspect Production Switcher/}).click();
      } else {
        await page.getByRole('button',{name:'3G-SDI cable 1',exact:true}).focus();
        await page.keyboard.press('Enter');
      }
    }
    await page.screenshot({path:path.join(directory,mobile?'ponsel-m1.png':mode==='dark'?'editor-m1.png':'inspektor-light-m1.png'),animations:'disabled'});
    const fit = await page.evaluate(() => ({
      screen: innerWidth, document: document.documentElement.scrollWidth,
      input: Boolean(document.querySelector('input[aria-label="Find equipment"]')),
    }));
    if (failures.length || fit.screen !== fit.document) throw new Error(mode + ': ' + JSON.stringify({failures,fit}));
    checks.push({mode, homeMs, viewport:page.viewportSize(), consoleErrors:failures, noHorizontalOverflow:true});
    await context.close();
  }
  await writeFile(path.join(directory,'visual-check.json'), JSON.stringify({ url:base, chrome:browser.version(),checks},null,2)+'\n');
  console.log(JSON.stringify(checks,null,2));
} finally { await browser.close(); }
