import { chromium, expect, test, type Locator, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { instantiate, socket, sockets, type HardwareProfile } from '../../src/domain/hardware';
import { manufacturerProfiles } from '../../src/domain/manufacturers';
import { newProject, type Port, type Project } from '../../src/domain/model';
import { createWorkstation, workstationProfile } from '../../src/domain/workstation';

const control=(where:Page|Locator,name:string)=>where.getByRole('button',{name,exact:true});
const card=(page:Page,id:string)=>page.locator('.device-card[data-device-id="'+id+'"]');
const stage=(page:Page)=>page.getByRole('region',{name:'Diagram canvas'});
const width=(node:Locator)=>node.evaluate(el=>Number.parseFloat((el as HTMLElement).style.width));
const height=(node:Locator)=>node.evaluate(el=>Number.parseFloat((el as HTMLElement).style.height));
const revision=(page:Page)=>page.getByRole('main',{name:'Play Route editor'});
const saved=(page:Page)=>expect(page.getByText('Saved locally',{exact:true})).toBeVisible();
const name='Studio A Graphics for International Broadcast and Replay Distribution';
const label='PRIMARY FILL FOR INTERNATIONAL PROGRAM AND REMOTE BROADCAST OPERATIONS';
const alias='International Program Split to the Graphics Control Room';

function fixture() {
  const project=newProject();
  const port=(id:string,direction:'input'|'output',side:Port['side'],order=0):Port=>({
    id,role:direction,side,order,label:'Physical '+id+' Main Production Connector',connector:'HDMI',capabilities:['hdmi'],capacity:1,
  });
  const sourcePorts=[port('input','input','left'),{...port('right-out','output','right'),signalLabel:label,alias},
    {...port('right-aux','output','right',1),alias},port('bottom-out','output','bottom')];
  project.pages[0]!.devices=[
    {id:'graphics',templateId:'test-converter',code:'GFX',category:'Computer',name,at:{x:0,y:0},ports:sourcePorts},
    {id:'program',templateId:'test-display',code:'PGM',category:'Monitor',name:'Program Monitor and Recording Distribution',
      at:{x:880,y:40},ports:[port('program-in','input','left'),port('top-in','input','top')]},
  ];
  project.pages[0]!.cables=[
    {id:'primary',from:{deviceId:'graphics',portId:'right-out'},to:{deviceId:'program',portId:'program-in'},signal:'hdmi',name:'Studio tie 104'},
    {id:'secondary',from:{deviceId:'graphics',portId:'bottom-out'},to:{deviceId:'program',portId:'top-in'},signal:'hdmi'},
  ];
  return project;
}

async function importProject(page:Page,project:Project|Buffer) {
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'fixture.json',mimeType:'application/json',
    buffer:Buffer.isBuffer(project)?project:Buffer.from(JSON.stringify(project))});
  await expect(stage(page)).toBeVisible();
  await saved(page);
}

async function beginDrag(handle:Locator) {
  await handle.scrollIntoViewIfNeeded();
  const box=(await handle.boundingBox())!;
  const at={x:box.x+box.width/2,y:box.y+box.height/2};
  await handle.page().mouse.move(at.x,at.y);
  await handle.page().mouse.down();
  return at;
}

async function anchorsAreAttached(page:Page) {
  const errors=await page.evaluate(()=>{
    return [['primary','right-out','program-in'],['secondary','bottom-out','top-in']].flatMap(([wireId,from,to])=>{
      const wire=document.querySelector<SVGPathElement>('[data-wire-id="'+wireId+'"]')!;
      return [from,to].map((id,index)=>{
        const path=wire.getPointAtLength(index?wire.getTotalLength():0).matrixTransform(wire.getScreenCTM()!);
        const box=document.querySelector('[data-port-id="'+id+'"]')!.getBoundingClientRect();
        return Math.hypot(path.x-box.x-box.width/2,path.y-box.y-box.height/2);
      });
    });
  });
  expect(Math.max(...errors)).toBeLessThan(1.1);
}

async function noTextOverlap(node:Locator) {
  const errors=await node.evaluate(root=>{
    const selectors='.device-head-copy strong,.patch-port-name,.patch-connector,.patch-label.assigned,.patch-references strong,.patch-references small';
    return [...root.querySelectorAll(selectors)].flatMap(el=>{
      const boundary=el.closest('.patch-row,.patch-edge-cell,.device-head')!.getBoundingClientRect();
      const column=el.closest('.patch-physical,.patch-references,.device-head-copy')!.getBoundingClientRect();
      const range=document.createRange();
      range.selectNodeContents(el);
      const text=range.getBoundingClientRect();
      return text.left<column.left-.8||text.right>column.right+.8||text.top<boundary.top-.8||text.bottom>boundary.bottom+.8
        ? [el.textContent] : [];
    });
  });
  expect(errors).toEqual([]);
}

test('resize follows the live pointer at non-unit zoom with wrapped columns, attached routes and one undoable change',async({page})=>{
  await importProject(page,fixture());
  const node=card(page,'graphics'), target=card(page,'program');
  const start=await width(node);
  const zoom=Number(await stage(page).getAttribute('data-zoom'));
  expect(zoom).not.toBe(1);
  const oldRev=Number(await revision(page).getAttribute('data-revision'));
  await page.locator('[data-hit-wire="primary"]').press('Enter');
  const pulse=page.locator('[data-wire-flow-path]');
  await expect(pulse).toHaveCount(1);
  await pulse.evaluate(el=>Object.assign(el,{originalFlight:el.querySelector('.signal-core')?.getAnimations()[0]}));
  const handle=control(node,'Resize width · GFX');
  const at=await beginDrag(handle);
  await page.mouse.move(at.x+96,at.y,{steps:8});
  await expect.poll(()=>width(node)).toBeGreaterThan(start+70);
  expect(Math.abs(await width(node) - Math.round(start+96/zoom))).toBeLessThan(2);
  await anchorsAreAttached(page);
  await expect(revision(page)).toHaveAttribute('data-revision',String(oldRev));
  expect(await pulse.evaluate(el=>el.querySelector('.signal-core')?.getAnimations()[0]===Object.getOwnPropertyDescriptor(el,'originalFlight')?.value)).toBe(true);
  await expect(page.locator('.wire-selected [data-wire-id]')).toHaveAttribute('data-wire-id','primary');
  await page.mouse.up();
  await expect(revision(page)).toHaveAttribute('data-revision',String(oldRev+1));
  const savedWidth=await width(node);

  const abortAt=await beginDrag(handle);
  await page.mouse.move(abortAt.x-70,abortAt.y,{steps:6});
  await expect.poll(()=>width(node)).toBeLessThan(savedWidth);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect.poll(()=>width(node)).toBe(savedWidth);
  await expect(revision(page)).toHaveAttribute('data-revision',String(oldRev+1));
  await control(page,'Undo').click();
  await expect.poll(()=>width(node)).toBe(start);
  await control(page,'Redo').click();
  await expect.poll(()=>width(node)).toBe(savedWidth);

  const corner=control(node,'Resize width and height · GFX');
  const firstHeight=await height(node);
  const cornerAt=await beginDrag(corner);
  await page.mouse.move(cornerAt.x-180,cornerAt.y+80,{steps:8});
  await expect.poll(()=>height(node)).toBeGreaterThan(firstHeight);
  await anchorsAreAttached(page);
  await page.mouse.up();
  const customSize=[await width(node),await height(node)];
  await noTextOverlap(node);
  await noTextOverlap(target);
  await expect(node.locator('.patch-label.assigned')).toHaveText(label);
  await expect(target.locator('.patch-references button').filter({hasText:label})).toHaveCount(1);
  await expect(page.locator('[data-cable-label="primary"] text')).toHaveText('Studio tie 104');
  await expect(page.locator('[data-cable-label="secondary"]')).toHaveCount(0);
  await saved(page);
  await page.reload();
  await expect.poll(async()=>[await width(node),await height(node)]).toEqual(customSize);
  await anchorsAreAttached(page);
  await control(node,'Inspect '+name+' GFX').press('Enter');
  const panel=page.getByRole('complementary',{name:'Inspector panel'});
  await control(panel,'Compact').click();
  await expect(node).toHaveAttribute('data-display-mode','compact');
  expect(await width(node)).toBe(customSize[0]);
  await control(panel,'Full').click();
  await expect(node.locator('[data-patch-port]')).toHaveCount(4);

  await control(page,'Project menu').click();
  const [download]=await Promise.all([page.waitForEvent('download'),control(page,'Download project').click()]);
  const exported=await readFile((await download.path())!);
  const record=JSON.parse(exported.toString());
  expect((record.project??record).pages[0].devices[0].nodeSize).toMatchObject({width:customSize[0],height:customSize[1]});
  await importProject(page,exported);
  await expect.poll(async()=>[await width(node),await height(node)]).toEqual(customSize);
  await anchorsAreAttached(page);
  await control(node,'Inspect '+name+' GFX').press('Enter');
  await control(panel,'Reset Size').click();
  await expect.poll(()=>width(node)).toBe(start);
  await anchorsAreAttached(page);
});

test('display transitions keep the live anchors attached and stop immediately in reduced motion',async({page})=>{
  await importProject(page,fixture());
  const node=card(page,'graphics'),panel=page.getByRole('complementary',{name:'Inspector panel'});
  await control(node,'Inspect '+name+' GFX').press('Enter');
  const captures=await node.evaluateHandle(element=>{
    const modes:string[]=[];
    new MutationObserver(events=>events.forEach(change=>{
      if(change.attributeName==='data-node-transition'&&(element as HTMLElement).dataset.nodeTransition){
        modes.push((element as HTMLElement).dataset.displayMode??'');
      }
    })).observe(element,{attributes:true});
    return modes;
  });
  for(const mode of ['Compact','Connected','Full']){
    await control(panel,mode).click();
    await expect(node).toHaveAttribute('data-display-mode',mode.toLowerCase());
    await anchorsAreAttached(page);
  }
  expect(await captures.jsonValue()).toEqual(expect.arrayContaining(['compact','connected','full']));
  await page.emulateMedia({reducedMotion:'reduce'});
  expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await expect(page.locator('.node-transition-port,.node-transition-outline')).toHaveCount(0);
  const count=(await captures.jsonValue()).length;
  await control(panel,'Compact').click();
  await anchorsAreAttached(page);
  expect((await captures.jsonValue()).length).toBe(count);
});

test('ATEM, Videohub, workstation, converter, distributor and 80-port custom device resize in Full',async({page})=>{
  const required=['atem-2me-constellation-hd','atem-4me-constellation-hd','blackmagic-videohub-40x40-12g',
    'micro-converter-hdmi-to-sdi-3g','mini-converter-sdi-distribution'];
  const builtIn=required.map(id=>manufacturerProfiles.find(item=>item.id.endsWith(id))!);
  expect(builtIn.every(Boolean)).toBe(true);
  const config=createWorkstation('Main graphics');
  config.cards=[{id:'c1',label:'DeckLink Primary Feed',profileId:'decklink-duo-2',modes:{'sdi-1':'output'}},
    {id:'c2',label:'DeckLink Replay Backup',profileId:'decklink-duo-2',modes:{'sdi-1':'output'}}];
  const custom:HardwareProfile={id:'custom-m141-router',name:'Custom Production Router',code:'CPR',model:'',manufacturer:'',category:'Router',
    version:1,kind:'custom',domain:'video',sockets:[...sockets(40,'input','Input','input','BNC',['sdi12g'],'Inputs'),
      ...sockets(40,'output','Output','output','BNC',['sdi12g'],'Outputs'),socket('power','Mains','input','IEC',[],'Power',{side:'bottom',informational:true})]};
  const profiles=[...builtIn,workstationProfile(config),custom];
  for (const profile of profiles) {
    const project=newProject();
    const device=instantiate(profile,{x:0,y:0},[]);
    project.pages[0]!.devices=[device];
    project.presentation={modes:{[device.id]:'full'}};
    await importProject(page,project);
    const node=card(page,device.id);
    await expect(node.locator('[data-patch-port]')).toHaveCount(device.ports.length);
    await control(node,'Inspect '+device.name+' '+device.code).press('Enter');
    const handle=control(node,'Resize width · '+device.code);
    const before=await width(node);
    await handle.press('Shift+ArrowRight');
    await expect.poll(()=>width(node)).toBeGreaterThan(before+20);
    await expect(node.locator('[data-port-id]')).toHaveCount(device.ports.length);
    await noTextOverlap(node);
    await control(page.getByRole('complementary',{name:'Inspector panel'}),'Reset Size').click();
    await expect.poll(()=>width(node)).toBe(before);
  }
});

test('manual width survives closing and reopening an isolated Chrome profile',async({baseURL},testInfo)=>{
  const profile=testInfo.outputPath('size-profile');
  const options={channel:'chrome' as const,viewport:{width:1440,height:900}};
  const first=await chromium.launchPersistentContext(profile,options);
  let address='', size=0;
  try {
    const page=first.pages()[0]!;
    await page.goto(baseURL!);
    await control(page,'Open Esports Lab sample').click();
    const head=page.getByRole('button',{name:'Inspect PC CG Main CG-MAIN',exact:true});
    const node=page.locator('.device-card').filter({has:head});
    await head.press('Enter');
    const before=await width(node);
    await control(node,'Resize width · CG-MAIN').press('Shift+ArrowRight');
    await expect.poll(()=>width(node)).toBeGreaterThan(before+20);
    size=await width(node);
    await saved(page);
    address=page.url();
  } finally { await first.close(); }
  const second=await chromium.launchPersistentContext(profile,options);
  try {
    const page=second.pages()[0]!;
    await page.goto(address);
    const node=page.locator('.device-card').filter({has:page.getByRole('button',{name:'Inspect PC CG Main CG-MAIN',exact:true})});
    await expect.poll(()=>width(node)).toBe(size);
    await saved(page);
  } finally { await second.close(); }
});
