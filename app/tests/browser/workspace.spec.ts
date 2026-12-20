import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { Project } from '../../src/domain/model';

test('arranges the studio graph in one undoable edit and keeps cables intact', async ({page}) => {
  const button = (name: string) => page.getByRole('button',{ name, exact:true });
  async function project(): Promise<Project> {
    const pending = page.waitForEvent('download');
    await button('Download project JSON').click();
    return JSON.parse(await readFile((await (await pending).path())!, 'utf8'));
  }
  await page.goto('/');
  await button('Open sample').click();
  const before = (await project()).pages[0]!;
  await button('Canvas tools').click();
  await button('Arrange signal flow').click();
  const after = (await project()).pages[0]!;
  expect(after.cables).toEqual(before.cables);
  expect(after.devices).not.toEqual(before.devices);
  const positions = new Map(after.devices.map(device => [device.id, device.at.x]));
  for (const cable of after.cables) {
    expect(positions.get(cable.from.deviceId)).toBeLessThan(positions.get(cable.to.deviceId)!);
  }
  await expect(page.locator('.wire[data-route-state=routed]')).toHaveCount(5);
  await button('Undo').click();
  expect((await project()).pages[0]).toEqual(before);
  await button('Toggle equipment panel').click();
  await button('Toggle inspector').click();
  await expect(page.getByRole('complementary',{name:'Equipment panel'})).toBeHidden();
  await expect(page.getByRole('complementary',{name:'Inspector panel'})).toBeHidden();
  await button('Toggle inspector').click();
  await expect(page.getByRole('complementary',{name:'Inspector panel'})).toBeVisible();
});
