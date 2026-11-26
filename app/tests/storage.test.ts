import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { LocalProjects } from '../src/persistence';
import { newProject } from '../src/domain/model';

it('saves a project and page view and reloads from a new connection', async () => {
  const factory = new IDBFactory(), project = newProject();
  const first = await LocalProjects.open(factory);
  await first.save(project, null);
  await first.saveWorkspace({ pages: { [project.id]: project.pages[0]!.id } });
  await first.saveWorkspace({ views: { page: { x: -150, y: 31, zoom: .55 } } });
  first.close();
  const second = await LocalProjects.open(factory);
  expect(await second.list()).toEqual([project]);
  expect((await second.workspace()).views.page?.zoom).toBe(.55);
  expect((await second.workspace()).pages[project.id]).toBe(project.pages[0]!.id);
  second.close();
});
it('allows only one transaction from the same starting revision', async () => {
  const factory = new IDBFactory(), project = newProject();
  const first = await LocalProjects.open(factory), other = await LocalProjects.open(factory);
  await first.save(project, null);
  const choices = await Promise.allSettled([first.save({ ...project, title: 'First', revision: 1 }, 0),
    other.save({ ...project, title: 'Second', revision: 1 }, 0)]);
  expect(choices.map(item => item.status).sort()).toEqual(['fulfilled', 'rejected']);
  expect((await first.list())[0]!.revision).toBe(1);
  first.close(); other.close();
});
