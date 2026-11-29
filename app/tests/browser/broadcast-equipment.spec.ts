import { expect,test } from '@playwright/test';
import { audioEmbedder } from '../../src/domain/broadcast-equipment';
import { instantiate } from '../../src/domain/hardware';
import { manufacturerProfiles } from '../../src/domain/manufacturers';
import { newProject } from '../../src/domain/model';

test('Television is discoverable, places by drag and keeps its declared metadata after reload',async({page})=>{
  const b=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/');await b('New project').click();
  const search=page.getByLabel('Find equipment');
  await search.fill('Caster TV');
  const tile=b('Inspect profile Television (TV)'), canvas=page.locator('.canvas-stage');
  await tile.dragTo(canvas,{targetPosition:{x:460,y:200}});
  await page.getByLabel('HDMI inputs').selectOption('3');
  await page.getByLabel('Screen size').fill('55-inch');
  await page.getByLabel('Intended use').fill('Caster');
  await b('Place on canvas').click();
  const tv=page.locator('.device-card');
  await expect(tv.locator('[data-patch-port]')).toHaveCount(4);
  await expect(page.getByRole('complementary',{name:'Inspector panel'})).toContainText('55-inch');
  await page.reload();
  await expect(tv).toHaveCount(1);
  await tv.locator('.device-head').press('Enter');await b('Configure hardware').click();
  await expect(page.getByLabel('HDMI inputs')).toHaveValue('3');
  await expect(page.getByLabel('Screen size')).toHaveValue('55-inch');
  await expect(page.getByLabel('Supported resolution')).toHaveValue('');
  await b('Close dialog').click();
  await search.fill('Studio Camera 4K Pro G2');
  await expect(page.locator('[data-profile-id="studio-camera-4k-pro-g2"]')).toContainText('Blackmagic Design · Studio Camera 4K Pro G2');
});

test('Audio to SDI 4K modes review cable impact, preserve jack identities and undo in one step',async({page})=>{
  const project=newProject(),item=project.pages[0]!;
  const clip=instantiate(audioEmbedder,{x:600,y:65},[]);
  clip.defaultMode='full';
  const analog=instantiate(manufacturerProfiles.find(row=>row.id==='scarlett-2i2-gen3')!,{x:30,y:70},[]);
  const cable={id:'audio-feed',from:{deviceId:analog.id,portId:analog.ports.find(p=>p.key==='line-l')!.id},
    to:{deviceId:clip.id,portId:clip.ports[0]!.id},signal:'analog'};
  item.devices=[analog,clip];item.cables=[cable];
  const b=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'embedder.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  const node=page.locator('[data-device-id="'+clip.id+'"]');
  await node.locator('.device-head').press('Enter');
  const inspector=page.getByRole('complementary',{name:'Inspector panel'});
  await expect(inspector).toContainText('Up to 4 analog input channels');
  await expect(inspector).toContainText('Alternate SDI is backup only');
  await b('Configure hardware').click();await page.getByLabel('Audio operating mode').selectOption('AES/EBU Digital');
  await expect(page.getByRole('dialog')).toContainText('AES/EBU channels 7 and 8');
  await b('Review changes').click();
  const current=page.locator('[data-wire-id="audio-feed"]');
  await expect(current).toHaveCount(1);
  await expect(b('Apply hardware changes')).toBeDisabled();
  await page.getByRole('checkbox',{name:'Disconnect 1 affected cable'}).check();
  await b('Apply hardware changes').click();
  await expect(current).toHaveCount(0);
  await expect(node.locator('[data-port-id="'+clip.ports[0]!.id+'"]')).toHaveCount(1);
  await expect(inspector).toContainText('Up to 8 AES/EBU input channels');
  await b('Undo').click();await expect(current).toHaveCount(1);
  await expect(inspector).toContainText('Up to 4 analog input channels');
  await b('Redo').click();await expect(current).toHaveCount(0);
  await expect(inspector).toContainText('Up to 8 AES/EBU input channels');
});

test('workshop opens offline with independent camera feed, return and a controlled blocked route',async({page,context})=>{
  const b=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.goto('/');
  await b('Open Arena Signal Rehearsal').click();
  await context.route('**/*',route=>route.abort());
  await b('Camera, Audio & Spectrum Workshop').click();
  await expect(page.locator('[data-wire-id]')).toHaveCount(8);
  await expect(page.locator('[data-route-state=routed]')).toHaveCount(7);
  await expect(page.locator('[data-route-state=blocked]')).toHaveCount(1);
  await page.locator('[data-route-state=blocked] [data-hit-wire]').press('Enter');
  await expect(page.locator('.canvas-stage [data-pulse-style=spectrum][data-unresolved=true]')).toHaveCount(1);
  await expect(page.locator('[data-connection-route=blocked]')).toBeVisible();
});
