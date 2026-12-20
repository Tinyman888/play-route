import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('previews and downloads one schedule row per cable for the selected pages', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await button('Open Arena Signal Rehearsal').click();
  await button('Professional Routing Workshop').click();
  const editor = page.getByRole('main', { name: 'Play Route editor' });
  const revision = await editor.getAttribute('data-revision');
  await button('Project menu').click();
  await button('Cable schedule').click();

  const dialog = page.getByRole('dialog', { name: 'Cable schedule' });
  const table = dialog.getByRole('table', { name: 'Cable schedule' });
  const status = dialog.getByRole('status');
  await expect(status).toHaveText('31 physical cables');
  await expect(table.getByRole('row')).toHaveCount(32);

  async function csv() {
    const pending = page.waitForEvent('download');
    await button('Download CSV').click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('arena-signal-rehearsal-cable-schedule-r0.csv');
    return readFile((await download.path())!, 'utf8');
  }

  const current = await csv();
  expect(current.startsWith('\uFEFF"Project","Page","Cable ID"')).toBe(true);
  expect(current.trimEnd().split('\r\n')).toHaveLength(32);
  const firstCableId = await table.getByRole('row').nth(1).getByRole('cell').first().locator('small').innerText();
  expect(current).toContain(',"' + firstCableId + '",');
  expect(current).not.toContain('"Interaction Refinement"');

  await dialog.getByLabel('Pages').selectOption('all');
  await expect(status).toHaveText('77 physical cables');
  await expect(table.getByRole('row')).toHaveCount(78);
  const all = await csv();
  expect(all.trimEnd().split('\r\n')).toHaveLength(78);
  expect(all).toContain('"Interaction Refinement"');
  await button('Close dialog').click();
  await expect(editor).toHaveAttribute('data-revision', revision!);
});

test('shows an empty Cable schedule from read-only preview', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await button('New project').click();
  await button('Project menu').click();
  await button('Open read-only preview').click();
  await button('Project menu').click();
  await button('Cable schedule').click();
  await expect(page.getByText('No physical cables in the selected pages.')).toBeVisible();
  await expect(button('Download CSV')).toBeDisabled();
});
