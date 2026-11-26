import { test,expect,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const b=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:Page)=>page.locator('.canvas-stage');
const inspect=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});
const hit=(page:Page,id:string)=>page.locator('[data-hit-wire="'+id+'"]');
const group=(page:Page,id:string)=>page.locator('.wire').filter({has:hit(page,id)});
const fixture={schemaVersion:4,id:'color-check',title:'Test signal colors',revision:0,pages:[{
  id:'color-page',title:'Production',devices:['hdmi','sdi3g','analog'].flatMap((signal,row)=>['output','input'].map((role,i)=>({
    id:signal+'-'+role,templateId:'test',code:signal+'-'+i,name:signal+' '+role,category:'Test',
    at:{x:i?640:90,y:90+row*200},ports:[{id:signal+'-port-'+i,label:signal+' socket',connector:row===0?'HDMI':row===1?'BNC':'TRS 6.35mm',
      side:i?'left':'right',role,order:0,capacity:1,capabilities:[signal]}],
  }))),
  cables:['hdmi','sdi3g','analog'].map(signal=>({id:'link-'+signal,from:{deviceId:signal+'-output',portId:signal+'-port-0'},to:{deviceId:signal+'-input',portId:signal+'-port-1'},signal})),
}]};

async function importFixture(page:Page,content=Buffer.from(JSON.stringify(fixture))){
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'signals.json',mimeType:'application/json',buffer:content});
  await expect(stage(page)).toBeVisible();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
}
async function clickWire(page:Page,id:string,shift=false){
  const point=await hit(page,id).evaluate(element=>{
    const path=element as SVGPathElement;
    for(let t=.2;t<.9;t+=.06){
      const loc=path.getPointAtLength(path.getTotalLength()*t).matrixTransform(path.getScreenCTM()!);
      const first=document.elementsFromPoint(loc.x,loc.y).find(e=>e.hasAttribute('data-hit-wire'));
      if(first===element)return {x:loc.x,y:loc.y};
    }
    throw Error('Wire has no clickable segment');
  });
  if(shift)await page.keyboard.down('Shift');
  await page.mouse.click(point.x,point.y);
  if(shift)await page.keyboard.up('Shift');
}
async function exportFixture(page:Page){
  const pending=page.waitForEvent('download');await b(page,'Download project JSON').click();
  const contents=await readFile((await (await pending).path())!);
  return {contents,cables:JSON.parse(contents.toString()).pages[0].cables};
}
test('Shift-click toggles cables, focus includes all endpoints, and only the primary has a luminous trail',async({page})=>{
  await importFixture(page);
  const revision=await page.locator('main').getAttribute('data-revision');
  await clickWire(page,'link-hdmi');
  await expect(inspect(page).getByRole('heading',{name:'HDMI',exact:true})).toBeVisible();
  await clickWire(page,'link-analog',true);
  await expect(inspect(page).getByRole('heading',{name:'Multiple Connections'})).toBeVisible();
  await expect(inspect(page).getByText('Mixed',{exact:true})).toHaveCount(2);
  await expect(inspect(page).getByText('Locate destination',{exact:true})).toHaveCount(0);
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(2);
  await expect(group(page,'link-analog')).toHaveClass(/wire-primary/);
  await expect(page.locator('.wire-glow')).toHaveCount(1);
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(1);
  await expect(page.locator('.device-related')).toHaveCount(4);
  await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();
  await page.getByLabel('Focus mode').check();
  await b(page,'Close dialog').click();
  await expect(page.locator('.device-card.scene-dim')).toHaveCount(2);
  await clickWire(page,'link-analog',true);
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(1);
  await expect(group(page,'link-hdmi')).toHaveClass(/wire-primary/);
  await hit(page,'link-sdi3g').press('Shift+Enter');
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(0);
  await clickWire(page,'link-hdmi');
  await stage(page).click({position:{x:24,y:24}});
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(0);
  await expect(page.locator('main')).toHaveAttribute('data-revision',revision!);
});

test('individual and mixed batch colors are atomic, keep signal identity, and round trip across themes',async({page})=>{
  test.setTimeout(45000);
  await importFixture(page);
  const initial=(await exportFixture(page)).cables;
  await hit(page,'link-hdmi').press('Enter');
  await b(page,'Edit cable color').click();
  const colorDialog=page.getByRole('dialog');
  await colorDialog.locator('.color-wheel').click({position:{x:35,y:52}});
  await expect(colorDialog.getByLabel('HEX')).not.toHaveValue('#75a7ff');
  await colorDialog.getByLabel('HEX').fill('#ee33aa');
  await b(page,'Save cable color').click();
  await expect(group(page,'link-hdmi')).toHaveCSS('--signal','#ee33aa');
  await hit(page,'link-analog').press('Shift+Enter');
  await expect(inspect(page).getByText('Mixed',{exact:true})).toHaveCount(2);
  await b(page,'Edit selected colors').click();
  await colorDialog.getByLabel('HEX').fill('#102332');
  await b(page,'Apply color').click();
  await expect(group(page,'link-hdmi')).toHaveCSS('--signal','#102332');
  await expect(group(page,'link-analog')).toHaveCSS('--signal','#102332');
  await expect(group(page,'link-sdi3g')).not.toHaveCSS('--signal','#102332');
  await b(page,'Undo').click();
  await expect(group(page,'link-hdmi')).toHaveCSS('--signal','#ee33aa');
  await expect(group(page,'link-analog')).not.toHaveCSS('--signal','#102332');
  await b(page,'Redo').click();
  for(const theme of ['Midnight Grid','Slate Light','Graphite Blue','Olive Tech']){
    await b(page,'Settings').click();
    await page.getByRole('radio',{name:theme,exact:true}).click();
    await b(page,'Close dialog').click();
    await expect(group(page,'link-hdmi')).toHaveCSS('--signal','#102332');
    await expect(group(page,'link-hdmi').locator('.wire-contrast')).toHaveCSS('stroke','rgb(255, 255, 255)');
  }
  await b(page,'Settings').click();await b(page,'Motion & Visual Effects').click();
  await page.getByRole('radio',{name:'Reduced',exact:true}).check();await b(page,'Close dialog').click();
  await expect(page.locator('[data-wire-flow-path]')).toHaveCount(0);
  await expect(page.locator('.wire-selected .wire-line')).toHaveCount(2);
  const edited=await exportFixture(page);
  expect(edited.cables.map(({color,...cable}:{color?:string})=>cable)).toEqual(initial);
  expect(edited.cables.map(({color}:{color?:string})=>color)).toEqual(['#102332',undefined,'#102332']);
  await page.reload();
  await expect(group(page,'link-hdmi')).toHaveCSS('--signal','#102332');
  await importFixture(page,edited.contents);
  await expect(group(page,'link-analog')).toHaveCSS('--signal','#102332');
  await hit(page,'link-hdmi').press('Enter');await hit(page,'link-analog').press('Shift+Enter');
  await b(page,'Reset selected colors').click();
  await expect(group(page,'link-hdmi')).not.toHaveCSS('--signal','#102332');
  await expect(group(page,'link-analog')).not.toHaveCSS('--signal','#102332');
  expect((await exportFixture(page)).cables).toEqual(initial);
});
