
import { expect,test,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { Device, Project } from '../../src/domain/model';

const stage=(page:Page)=>page.locator('.canvas-stage');
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const node=(page:Page,id:string)=>page.locator('[data-device-id="'+id+'"] .device-head');
const selected=(page:Page)=>page.locator('.device-head[aria-pressed=true]');
const device=(id:string,x:number,y:number):Device=>({
  id,name:'Station '+id,code:id,templateId:'test-station',category:'Computer',at:{x,y},
  ports:[
    {id:id+'-in',label:'HDMI IN',order:0,side:'left',role:'input',connector:'HDMI',capabilities:['hdmi'],capacity:1},
    {id:id+'-out',label:'HDMI OUT',order:0,side:'right',role:'output',connector:'HDMI',capabilities:['hdmi'],capacity:1,
      signalLabel:'Program '+id,notes:'Original port note'},
  ],
});
const wire=(from:string,to:string)=>({id:from+'-'+to,from:{deviceId:from,portId:from+'-out'},to:{deviceId:to,portId:to+'-in'},signal:'hdmi'});
async function open(page:Page,devices=[device('A',0,0),device('B',550,0),device('C',0,520),device('D',550,520)]){
  const fixture={schemaVersion:4,id:'stage-a-fixture',title:'Stage A fixture',revision:0,pages:[{id:'page',title:'Control',
    devices,
    cables:[wire('A','B'),wire('B','C'),wire('C','D')]}]};
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'stage-a.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(page.locator('.device-card[data-device-id]')).toHaveCount(4);
  await button(page,'Fit diagram').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
}
async function exported(page:Page):Promise<Project>{
  const download=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  return JSON.parse(await readFile((await (await download).path())!,'utf8'));
}
async function selectPair(page:Page){
  await node(page,'A').click();
  await node(page,'B').click({modifiers:['Shift']});
  await expect(selected(page)).toHaveCount(2);
}
async function startDrag(page:Page,id:string){
  const rect=await node(page,id).boundingBox();
  const x=rect!.x+rect!.width/2,y=rect!.y+rect!.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+75,y+45,{steps:8});
}

test('marquee combines with Shift selection and collective drag snaps without breaking pan, zoom or cable identity',async({page})=>{
  await open(page);
  await selectPair(page);
  await node(page,'B').click({modifiers:['Shift']});
  await expect(selected(page)).toHaveCount(1);

  await button(page,'Marquee').click();
  const a=await page.locator('[data-device-id=A]').boundingBox();
  const b=await page.locator('[data-device-id=B]').boundingBox();
  const base=await exported(page);
  await page.mouse.move(a!.x-6,a!.y-6);
  await page.mouse.down();
  await page.mouse.move(b!.x+b!.width+6,b!.y+b!.height+6,{steps:7});
  await expect(page.locator('.node-marquee')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('.node-selection-count')).toHaveText('2 devices selected');
  await expect(page.locator('.node-group-bounds')).toBeVisible();

  const c=await page.locator('[data-device-id=C]').boundingBox();
  await page.keyboard.down('Shift');
  await page.mouse.move(c!.x+c!.width/2,c!.y-12);
  await page.mouse.down();
  await page.mouse.move(c!.x+c!.width/2+24,c!.y+36,{steps:5});
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await expect(selected(page)).toHaveCount(3);
  await node(page,'C').click({modifiers:['Shift']});
  await expect(selected(page)).toHaveCount(2);
  await button(page,'Zoom in').click();
  const zoom=await stage(page).getAttribute('data-zoom');
  const view=await stage(page).getAttribute('data-view-x');
  const canvas=await stage(page).boundingBox();
  await stage(page).focus();
  await page.keyboard.down('Space');
  await page.mouse.move(canvas!.x+24,canvas!.y+24);
  await page.mouse.down();
  await page.mouse.move(canvas!.x+45,canvas!.y+30,{steps:4});
  await page.mouse.up();
  await page.keyboard.up('Space');
  await expect(stage(page)).not.toHaveAttribute('data-view-x',view!);
  await expect(stage(page)).toHaveAttribute('data-zoom',zoom!);
  await expect(selected(page)).toHaveCount(2);

  await startDrag(page,'A');
  await expect(page.locator('.device-lifted')).toHaveCount(2);
  await expect(page.locator('[data-route-state=provisional] [data-wire-id]')).toHaveCount(2);
  if(process.env.PLAY_ROUTE_STAGE_A_CAPTURE)await page.screenshot({path:process.env.PLAY_ROUTE_STAGE_A_CAPTURE});
  await page.keyboard.press('Escape');await page.mouse.up();
  expect((await exported(page)).revision).toBe(base.revision);
  await expect(selected(page)).toHaveCount(2);
  await startDrag(page,'A');await page.mouse.up();
  const after=await exported(page);
  const [movedA,movedB]=after.pages[0]!.devices;
  expect(after.revision).toBe(base.revision+1);
  expect(movedA!.at.x).toBeGreaterThan(0);
  expect(movedA!.at.x%24).toBe(0);
  expect(movedA!.at.y%24).toBe(0);
  expect(movedB!.at).toEqual({x:movedA!.at.x+550,y:movedA!.at.y});
  expect(after.pages[0]!.devices.slice(2)).toEqual(base.pages[0]!.devices.slice(2));
  expect(after.pages[0]!.cables).toEqual(base.pages[0]!.cables);
  await button(page,'Undo').click();
  expect((await exported(page)).pages).toEqual(base.pages);
  await button(page,'Redo').click();
  expect((await exported(page)).pages).toEqual(after.pages);
});

test('batch clipboard modes, duplicate and Alt-drag make independent internal links and confirmed deletion is atomic',async({page})=>{
  await open(page);
  const base=await exported(page);
  await selectPair(page);
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  const nodeOnly=await exported(page);
  expect(nodeOnly.pages[0]!.devices).toHaveLength(6);
  expect(nodeOnly.pages[0]!.cables).toEqual(base.pages[0]!.cables);
  await button(page,'Undo').click();

  async function checkCopies(){
    const next=(await exported(page)).pages[0]!;
    const [a,b]=next.devices.slice(4);
    const [internal]=next.cables.slice(3);
    expect(next.devices).toHaveLength(6);
    expect(next.cables.slice(0,3)).toEqual(base.pages[0]!.cables);
    expect(next.cables).toHaveLength(4);
    expect(b!.at.x-a!.at.x).toBe(550);
    expect(b!.at.y-a!.at.y).toBe(0);
    expect(internal!.id).not.toBe('A-B');
    expect(internal!.from).toEqual({deviceId:a!.id,portId:a!.ports.find(port=>port.role==='output')!.id});
    expect(internal!.to).toEqual({deviceId:b!.id,portId:b!.ports.find(port=>port.role==='input')!.id});
    expect(new Set(next.devices.flatMap(device=>device.ports.map(port=>port.id))).size).toBe(12);
    expect(a!.ports.every(port=>!port.signalLabel&&!port.notes)).toBe(true);
  }

  await page.keyboard.press('Control+Shift+v');await checkCopies();
  await button(page,'Undo').click();
  await selectPair(page);
  await page.keyboard.press('Control+d');await checkCopies();
  await button(page,'Undo').click();
  await selectPair(page);
  await page.keyboard.down('Alt');
  await startDrag(page,'A');
  await expect(page.locator('.duplication-ghost')).toHaveCount(2);
  await page.keyboard.press('Escape');await page.mouse.up();
  await expect(page.locator('.duplication-ghost')).toHaveCount(0);
  expect((await exported(page)).pages).toEqual(base.pages);
  await startDrag(page,'A');await page.mouse.up();await page.keyboard.up('Alt');
  await checkCopies();
  await button(page,'Undo').click();
  expect((await exported(page)).pages).toEqual(base.pages);

  await selectPair(page);
  await node(page,'A').click({button:'right'});
  await button(page,'Delete Selected Devices').click();
  const dialog=page.getByRole('dialog',{name:'Remove 2 devices?'});
  const connections=dialog.getByRole('list',{name:'Affected connections'});
  await expect(connections.getByRole('listitem')).toHaveCount(2);
  await expect(connections).toContainText('B · HDMI OUT → C · HDMI IN');
  await button(page,'Cancel').click();
  expect((await exported(page)).pages).toEqual(base.pages);
  await page.keyboard.press('Delete');
  await button(page,'Remove 2 devices').click();
  const removed=(await exported(page)).pages[0]!;
  expect(removed.devices.map(device=>device.id)).toEqual(['C','D']);
  expect(removed.cables.map(cable=>cable.id)).toEqual(['C-D']);
  await button(page,'Undo').click();
  expect((await exported(page)).pages).toEqual(base.pages);
  await button(page,'Redo').click();
  expect((await exported(page)).pages[0]).toEqual(removed);
  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  await page.reload();
  expect((await exported(page)).pages[0]).toEqual(removed);
});

for(const theme of ['dark','light','graphite','olive']){
  test('active Shift marquee keeps the canvas visible in '+theme,async({page})=>{
    await page.addInitScript(theme=>localStorage.setItem('play-route.theme',theme),theme);
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
    const a=(await page.locator('[data-device-id=A]').boundingBox())!;
    const b=(await page.locator('[data-device-id=B]').boundingBox())!;
    await page.keyboard.down('Shift');
    await page.mouse.move(a.x-6,a.y-6);
    await page.mouse.down();
    await page.mouse.move(b.x+b.width+6,b.y+b.height+6,{steps:7});
    const overlay=page.locator('.node-marquee');
    await expect(overlay).toBeVisible();
    const render=await overlay.evaluate(element=>{
      const css=getComputedStyle(element);
      const ctx=document.createElement('canvas').getContext('2d')!;
      const rgba=(color:string)=>{
        ctx.clearRect(0,0,1,1);
        ctx.fillStyle=color;
        ctx.fillRect(0,0,1,1);
        return Array.from(ctx.getImageData(0,0,1,1).data);
      };
      const header=document.querySelector('[data-device-id=A] .device-head')!;
      const rect=header.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.x+20,rect.y+15);
      return {fillAlpha:rgba(css.backgroundColor)[3]!,border:rgba(css.borderTopColor),
        accent:rgba(css.getPropertyValue('--accent-text').trim()),opacity:css.opacity,
        pointerEvents:css.pointerEvents,underlying:header.contains(hit)};
    });
    expect(render.fillAlpha/255).toBeCloseTo(.11,2);
    expect(render.border).toEqual(render.accent);
    expect(render.border[3]).toBe(255);
    expect(render.opacity).toBe('1');
    expect(render.pointerEvents).toBe('none');
    expect(render.underlying).toBe(true);
    const capture=process.env.PLAY_ROUTE_MARQUEE_CAPTURE;
    if(capture&&theme==='dark')await page.screenshot({path:capture});
    await page.mouse.up();
    await page.keyboard.up('Shift');
    await expect(overlay).toHaveCount(0);
    await expect(selected(page)).toHaveCount(2);
  });
}


test('layout controls use rendered node bounds at any zoom, keep selection and commit one connected edit',async({page})=>{
  const layoutDevices=[
    {...device('A',10.125,17.25),nodeSize:{width:335,height:210}},
    {...device('B',485.875,245.625),nodeSize:{width:425,height:260}},
    {...device('C',1120.25,720.875),nodeSize:{width:370,height:295}},
    device('D',1650,1060),
  ];
  await open(page,layoutDevices);
  const toolbar=stage(page).getByRole('group',{name:'Arrange selected devices'});
  await node(page,'A').press('Enter');
  await expect(toolbar).toHaveCount(0);
  await node(page,'B').press('Shift+Enter');
  const distribute=toolbar.getByRole('button',{name:'Distribute Horizontally',exact:true});
  await expect(distribute).toBeDisabled();
  await expect(distribute).toHaveAttribute('title',/at least three/);
  await node(page,'C').press('Shift+Enter');
  await expect(selected(page)).toHaveCount(3);
  const base=await exported(page);
  const bounds=await page.locator('.device-card[data-device-id]').evaluateAll(nodes=>nodes.map(node=>{
    const {width,height}=getComputedStyle(node);
    return {width:parseFloat(width),height:parseFloat(height)};
  }));
  expect(new Set(bounds.slice(0,3).map(box=>box.width)).size).toBe(3);
  expect(new Set(bounds.slice(0,3).map(box=>box.height)).size).toBe(3);
  await button(page,'Zoom in').click();
  await toolbar.getByRole('button',{name:'Align Right',exact:true}).click();
  await expect(selected(page)).toHaveCount(3);
  const aligned=await exported(page);
  const right=Math.max(...base.pages[0]!.devices.slice(0,3).map((device,index)=>device.at.x+bounds[index]!.width));
  for(const [index,device] of aligned.pages[0]!.devices.slice(0,3).entries()){
    expect(device.at.x+bounds[index]!.width).toBeCloseTo(right,4);
    expect(device.at.y).toBe(base.pages[0]!.devices[index]!.at.y);
  }
  expect(aligned.revision).toBe(base.revision+1);
  expect(aligned.pages[0]!.cables).toEqual(base.pages[0]!.cables);
  await button(page,'Undo').click();
  expect((await exported(page)).pages).toEqual(base.pages);
  await expect(selected(page)).toHaveCount(3);
  await button(page,'Redo').click();
  expect((await exported(page)).pages).toEqual(aligned.pages);
  await button(page,'Undo').click();
  await button(page,'Fit diagram').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await node(page,'A').press('Shift+F10');
  const menu=page.getByRole('group',{name:'Context actions'});
  await menu.getByRole('button',{name:'Distribute Vertically',exact:true}).click();
  const spaced=(await exported(page)).pages[0]!;
  const [a,b,c]=spaced.devices;
  expect(a!.at.y).toBe(base.pages[0]!.devices[0]!.at.y);
  expect(c!.at.y).toBe(base.pages[0]!.devices[2]!.at.y);
  expect(b!.at.y-a!.at.y-bounds[0]!.height).toBeCloseTo(c!.at.y-b!.at.y-bounds[1]!.height,4);
  expect(spaced.devices.map(node=>node.at.x)).toEqual(base.pages[0]!.devices.map(node=>node.at.x));
  expect(spaced.cables).toEqual(base.pages[0]!.cables);
  await expect(selected(page)).toHaveCount(3);
});


test('persistent group editing, drag, duplication and safe removal preserve equipment and links',async({page})=>{
  await open(page);
  const groupFrame=page.locator('[data-equipment-group]');
  const header=(name:string)=>button(page,'Select group '+name);
  const menu=(name:string)=>header(name).press('Shift+F10');
  const panel=page.locator('.node-layout-bar');
  await node(page,'A').press('Enter');
  await expect(panel.getByRole('button',{name:'Group',exact:true})).toHaveCount(0);
  await node(page,'B').press('Shift+Enter');
  const base=(await exported(page)).pages[0]!;
  await panel.getByRole('button',{name:'Group',exact:true}).click();
  await expect(header('Group 1')).toBeVisible();
  await expect(groupFrame).toContainText('2 devices');

  await menu('Group 1');
  await button(page,'Edit Group').click();
  await page.getByLabel('Group name').fill('Studio');
  await page.getByRole('checkbox',{name:'Station C · C'}).check();
  await button(page,'Save Group').click();
  await expect(groupFrame).toContainText('3 devices');
  await button(page,'Undo').click();
  await expect(header('Group 1')).toBeVisible();
  await button(page,'Redo').click();
  await menu('Studio');
  await button(page,'Edit Group').click();
  await page.getByRole('checkbox',{name:'Station C · C'}).uncheck();
  await button(page,'Save Group').click();
  await menu('Studio');
  await button(page,'Edit Group Color').click();
  await page.getByLabel('HEX',{exact:true}).fill('#337966');
  await button(page,'Save Group Color').click();
  await expect(groupFrame).toHaveAttribute('style',/#337966/);
  if(process.env.PLAY_ROUTE_GROUP_CAPTURE)await page.screenshot({path:process.env.PLAY_ROUTE_GROUP_CAPTURE});

  const drag=async(box:{x:number;y:number;width:number;height:number},x:number,y:number)=>{
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();await page.mouse.move(box.x+box.width/2+x,box.y+box.height/2+y,{steps:7});await page.mouse.up();
  };
  const before=await exported(page);
  await drag((await header('Studio').boundingBox())!,40,30);
  const moved=await exported(page);
  expect(moved.revision).toBe(before.revision+1);
  const [a,b]=moved.pages[0]!.devices;
  expect(a!.at).not.toEqual(base.devices[0]!.at);
  expect(b!.at.x-a!.at.x).toBe(550);
  expect(b!.at.y-a!.at.y).toBe(0);
  expect(moved.pages[0]!.cables).toEqual(base.cables);
  await drag((await node(page,'A').boundingBox())!,24,18);
  const individual=await exported(page);
  expect(individual.pages[0]!.devices[0]!.at).not.toEqual(a!.at);
  expect(individual.pages[0]!.devices[1]!.at).toEqual(b!.at);
  await button(page,'Undo').click();
  await button(page,'Fit diagram').click();
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await menu('Studio');
  await button(page,'Duplicate Group').click();
  const copied=(await exported(page)).pages[0]!;
  expect(copied.equipmentGroups).toHaveLength(2);
  expect(copied.equipmentGroups![1]).toMatchObject({name:'Studio Copy',color:'#337966'});
  expect(copied.equipmentGroups![1]!.id).not.toBe(copied.equipmentGroups![0]!.id);
  expect(copied.cables).toHaveLength(4);
  expect(copied.cables.slice(0,3)).toEqual(base.cables);
  const cloneIds=copied.equipmentGroups![1]!.deviceIds;
  expect([copied.cables[3]!.from.deviceId,copied.cables[3]!.to.deviceId]).toEqual(cloneIds);
  expect(copied.cables[3]!.id).not.toBe(base.cables[0]!.id);
  await button(page,'Undo').click();
  await expect(groupFrame).toHaveCount(1);

  await expect(page.locator('[data-save]')).toHaveText('Saved locally');
  await page.reload();
  await expect(header('Studio')).toBeVisible();
  expect((await exported(page)).pages[0]!.equipmentGroups).toEqual(moved.pages[0]!.equipmentGroups);
  await menu('Studio');
  await button(page,'Delete Group Members…').click();
  const dialog=page.getByRole('dialog',{name:'Remove 2 devices?'});
  await expect(dialog.getByRole('listitem')).toHaveCount(2);
  await button(page,'Cancel').click();
  await menu('Studio');
  await button(page,'Delete Group').click();
  await expect(groupFrame).toHaveCount(0);
  expect((await exported(page)).pages[0]!.cables).toEqual(base.cables);
  await button(page,'Undo').click();
  await menu('Studio');
  await button(page,'Delete Group Members…').click();
  await button(page,'Remove 2 devices').click();
  expect((await exported(page)).pages[0]!.devices.map(device=>device.id)).toEqual(['C','D']);
  await button(page,'Undo').click();
  await header('Studio').press('Enter');
  await panel.getByRole('button',{name:'Ungroup',exact:true}).click();
  await expect(groupFrame).toHaveCount(0);
  expect((await exported(page)).pages[0]!.devices).toEqual(moved.pages[0]!.devices);
});
