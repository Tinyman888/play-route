import { expect, test } from '@playwright/test';

test('prints a read-only patch list for the current page or the whole project', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute('data-print-requested', 'true');
  });
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Open Arena Signal Rehearsal').click();
  await button('Professional Routing Workshop').click();
  const editor = page.getByRole('main', { name: 'Play Route editor' });
  const revision = await editor.getAttribute('data-revision');
  await button('Project menu').click();
  await button('Print patch list').click();

  const dialog = page.getByRole('dialog', { name: 'Patch list' });
  const current = dialog.getByRole('table', { name: 'Patch list for Professional Routing Workshop' });
  await expect(current.getByRole('row')).toHaveCount(63);
  await expect(current.getByRole('row').nth(1).getByRole('cell').first()).toHaveText('From');
  await expect(current.getByRole('row').nth(2).getByRole('cell').first()).toHaveText('To');
  await expect(dialog.getByRole('table')).toHaveCount(1);

  await dialog.getByLabel('Pages').selectOption('all');
  await expect(dialog.getByRole('table', { name: 'Patch list for Interaction Refinement' })).toBeVisible();
  await button('Print / Save as PDF').click();
  await expect(page.locator('body')).toHaveAttribute('data-print-requested', 'true');
  const paper = page.locator('.patch-report-paper');
  await expect(paper).toBeHidden();
  await page.emulateMedia({ media: 'print' });
  await expect(paper).toBeVisible();
  await expect(paper).toHaveCSS('page', 'patch-list');
  await expect(editor).toBeHidden();
  await expect(paper.getByRole('table', { name: 'Patch list for Professional Routing Workshop' }).getByRole('row')).toHaveCount(63);
  await page.pdf({ path: testInfo.outputPath('patch-list.pdf'), format: 'A4', preferCSSPageSize: true });
  await page.emulateMedia({ media: 'screen' });

  await button('Close dialog').click();
  await expect(editor).toBeVisible();
  await expect(editor).toHaveAttribute('data-revision', revision!);
  await expect(paper).toHaveCount(0);
});

test('shows an empty patch list in read-only mode', async ({ page }) => {
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('New project').click();
  await button('Project menu').click();
  await button('Open read-only preview').click();
  await button('Project menu').click();
  await button('Print patch list').click();
  const dialog = page.getByRole('dialog', { name: 'Patch list' });
  await expect(dialog.getByText('No physical cables on this page.')).toBeVisible();
  await expect(dialog.getByRole('table')).toHaveCount(0);
});
