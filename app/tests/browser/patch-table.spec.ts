import { chromium,expect,test,type Locator,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const button=(where:Page|Locator,name:string)=>where.getByRole('button',{name,exact:true});
const canvas=(page:Page)=>page.getByRole('region',{name:'Diagram canvas',exact:true});
const inspector=(page:Page)=>page.getByRole('complementary',{name:'Inspector panel'});
const dialog=(page:Page)=>page.getByRole('dialog');
const project=(page:Page)=>page.getByRole('main',{name:'Play Route editor'});
const card=(page:Page,code:string)=>page.locator('.device-card').filter({has:page.getByRole('button',{name:new RegExp('^Inspect .+ '+code+'$')})});
const sample=async(page:Page)=>{await page.goto('/');await button(page,'Open Esports Lab sample').click();await expect(page.locator('.canvas-count')).toContainText(/16 devices.*22 cables/s);};
const label=(page:Page,code:string,port:string)=>button(page,'Edit Signal Label · '+code+' · '+port);
const saved=(page:Page)=>expect(page.getByText('Saved locally',{exact:true})).toBeVisible();

async function mapEndpoint(page:Page,code:string,pattern:RegExp){
  await card(page,code).locator('.node-mapping').getByRole('button',{name:pattern}).click();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
}
async function editInline(page:Page,control:Locator,value:string,key='Enter'){
  await control.dblclick();
  const field=page.getByRole('textbox',{name:'Signal Label',exact:true});
  await expect(field).toBeFocused();
  await field.fill(value);
  await field.press(key);
  await expect(field).toHaveCount(0);
}

test('DeckLink annotations update the four ATEM mappings while canvas captions show only custom cable labels',async({page})=>{
  await sample(page);
  const atem=card(page,'ATEM'),cg=card(page,'CG-MAIN');
  for(const [index,value] of ['KEY','FILL','BG LOOP','BACKUP'].entries()){
    await expect(cg.locator('.patch-label.assigned').filter({hasText:new RegExp('^'+value+'$')})).toHaveCount(1);
    await expect(atem.locator('.node-mapping').getByRole('button',{name:new RegExp('Source: PC CG Main.*SDI 0'+(index+1)+' OUT.*'+value+'$')})).toHaveCount(1);
  }
  const cableLabels=page.getByRole('checkbox',{name:'Cable Labels on Canvas'});
  await expect(cableLabels).toBeChecked();
  await expect(page.locator('[data-cable-label]')).toHaveCount(0);
  await mapEndpoint(page,'ATEM',/Source: PC CG Main.*SDI 01 OUT.*KEY$/);
  const id=(await page.locator('.wire-selected [data-wire-id]').getAttribute('data-wire-id'))!;
  await expect(page.locator('.wire-motion-layer [data-wire-flow-path]')).toHaveCount(1);
  await expect(page.locator('.wire-selected .wire-glow')).toHaveCount(1);
  const control=label(page,'CG-MAIN','DeckLink 1 · SDI 01 OUT');
  await editInline(page,control,'KEY CANCELLED','Escape');
  await expect(control).toHaveText('KEY');
  const startingRevision=Number(await project(page).getAttribute('data-revision'));
  await editInline(page,control,'GRAPHICS KEY');
  await expect(control).toHaveText('GRAPHICS KEY');
  await expect(project(page)).toHaveAttribute('data-revision',String(startingRevision+1));
  await expect(page.locator('[data-cable-label="'+id+'"]')).toHaveCount(0);
  await expect(atem.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*GRAPHICS KEY/})).toHaveCount(1);
  await expect(page.locator('.node-mapping').getByRole('button',{name:/Source: ATEM Main.*GRAPHICS KEY/})).toHaveCount(0);
  await button(inspector(page),'Edit Cable label').click();
  await dialog(page).getByRole('textbox',{name:'Cable label',exact:true}).fill('C-104');
  await button(dialog(page),'Save label').click();
  await expect(page.locator('[data-cable-label="'+id+'"] text')).toHaveText('C-104');
  await button(page,'Undo').click();
  await button(page,'Undo').click();
  await expect(control).toHaveText('KEY');
  await button(page,'Redo').click();
  await button(page,'Redo').click();
  await expect(control).toHaveText('GRAPHICS KEY');
  const revision=await project(page).getAttribute('data-revision');
  await cableLabels.uncheck();
  await expect(page.locator('[data-cable-label]')).toHaveCount(0);
  await expect(atem.locator('.node-mapping').getByRole('button',{name:/Source: PC CG Main.*GRAPHICS KEY/})).toHaveCount(1);
  await expect(project(page)).toHaveAttribute('data-revision',revision!);
  await saved(page);await page.reload();
  await expect(cableLabels).not.toBeChecked();
  await expect(page.locator('[data-cable-label]')).toHaveCount(0);
  await cableLabels.check();
  await expect(page.locator('[data-cable-label="'+id+'"] text')).toHaveText('C-104');
  await expect(page.locator('[data-cable-label] text').filter({hasText:/GRAPHICS KEY/})).toHaveCount(0);
  await expect(cg.locator('.patch-label.assigned').filter({hasText:/^GRAPHICS KEY$/})).toHaveCount(1);
});

test('all four reviewed ATEMs and both Videohubs display every unique connector on Full without an internal viewport',async({page})=>{
  test.setTimeout(85000);
  for(const [name,count,code] of [
    ['ATEM 2 M/E Constellation HD',42,'ATEM'],['ATEM 2 M/E Constellation 4K',42,'ATEM'],
    ['ATEM 4 M/E Constellation HD',83,'ATEM'],['ATEM 4 M/E Constellation 4K',83,'ATEM'],
    ['Blackmagic Videohub 20x20 12G',45,'VH'],['Blackmagic Videohub 40x40 12G',86,'VH'],
  ] as const){
    await page.goto('/');
    await button(page,'New project').click();
    await page.getByLabel('Find equipment').fill(name);
    await button(page,'Inspect profile '+name).click();
    await button(dialog(page),'Place on canvas').click();
    await canvas(page).click({position:{x:310,y:155}});
    await button(inspector(page),'Full').click();
    const node=card(page,code);
    await expect(node.locator('[data-patch-port]')).toHaveCount(count);
    const includingInfo=node.locator('.device-port .port-target');
    await expect(includingInfo).toHaveCount(count);
    const unique=await includingInfo.evaluateAll(items=>new Set(items.map(item=>item.getAttribute('data-port-id'))).size);
    expect(unique).toBe(count);
    expect(await node.locator('[data-patch-column]').allTextContents()).toEqual(['INPUT','SOURCE','DESTINATION','OUTPUT']);
    const geometry=await node.evaluate(node=>{
      const box=node.getBoundingClientRect();
      const hits=[...node.querySelectorAll('.device-port')];
      return {height:box.height,overflow:getComputedStyle(node).overflowY,exact:hits.every(anchor=>{
        const r=anchor.getBoundingClientRect();
        const side=anchor.className.match(/port-(left|right|top|bottom)/)?.[1];
        return Math.abs(side==='left'?r.left-box.left:side==='right'?r.left-box.right:side==='top'?r.top-box.top:r.top-box.bottom)<1;
      })};
    });
    expect(geometry).toMatchObject({overflow:'visible',exact:true});
    expect(geometry.height).toBeGreaterThan(720);
    await expect(node.locator('.patch-edge-bottom [data-patch-port]').first()).toHaveCount(1);
    await expect(node.locator('.patch-unused').first()).toHaveText('—');
    await expect(page.getByLabel('Canvas port page')).toHaveCount(0);
  }
});

test('modes, positions, cable endpoints and header color survive preferences, Undo and portable export',async({page})=>{
  await sample(page);
  const atem=card(page,'ATEM');
  await button(atem,'Inspect ATEM Main ATEM').click();
  const position=await atem.getAttribute('data-world-x');
  const cables=await page.locator('[data-wire-id]').evaluateAll(links=>links.map(link=>link.getAttribute('data-wire-id')));
  const revision=await project(page).getAttribute('data-revision');
  for(const [mode,count] of [['Compact',0],['Connected',15],['Full',83],['Connected',15],['Full',83]] as const) {
    await button(inspector(page),mode).click();
    await expect(atem).toHaveAttribute('data-display-mode',mode.toLowerCase());
    if(mode==='Connected') expect(await atem.locator('[data-patch-port]').count()).toBeGreaterThan(8);
    else await expect(atem.locator('[data-patch-port]')).toHaveCount(count);
    await expect(atem).toHaveAttribute('data-world-x',position!);
    expect(await page.locator('[data-wire-id]').evaluateAll(links=>links.map(link=>link.getAttribute('data-wire-id')))).toEqual(cables);
    const offset=await page.evaluate(()=>{
      const path=document.querySelector<SVGPathElement>('[data-wire-id]')!;
      const to=path.getPointAtLength(path.getTotalLength()).matrixTransform(path.getScreenCTM()!);
      const anchors=[...document.querySelectorAll('.device-card .port-target')].map(element=>{const b=element.getBoundingClientRect();return Math.hypot(b.x+b.width/2-to.x,b.y+b.height/2-to.y);});
      return Math.min(...anchors);
    });
    expect(offset).toBeLessThan(1.2);
  }
  await expect(project(page)).toHaveAttribute('data-revision',revision!);
  await button(inspector(page),'Header color').click();
  await button(dialog(page),'Orange').click();
  await button(dialog(page),'Save header color').click();
  const computed=()=>atem.locator('.device-head').evaluate(node=>getComputedStyle(node).backgroundColor);
  await expect.poll(computed).toBe('rgb(168, 68, 31)');
  await button(page,'Undo').click();
  await expect.poll(computed).toBe('rgb(36, 85, 128)');
  await button(page,'Redo').click();
  await expect.poll(computed).toBe('rgb(168, 68, 31)');
  await page.getByRole('button',{name:'Appearance'}).click();
  await page.getByRole('radio',{name:'Light',exact:true}).click();
  await expect.poll(computed).toBe('rgb(168, 68, 31)');
  await button(inspector(page),'Connected').click();
  await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).uncheck();
  await saved(page);await page.reload();
  await expect(atem).toHaveAttribute('data-display-mode','connected');
  await expect.poll(computed).toBe('rgb(168, 68, 31)');
  const downloadEvent=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  const bytes=await readFile((await (await downloadEvent).path())!);
  const exported=JSON.parse(bytes.toString());
  expect(exported.schemaVersion).toBe(4);
  expect(exported.presentation.cableLabels).toBe(false);
  expect(exported.pages[0].cables.map((link:{id:string})=>link.id)).toEqual(cables);
  await page.getByLabel('Import project file').setInputFiles({name:'esports.btopo.json',mimeType:'application/json',buffer:bytes});
  await expect(project(page)).not.toHaveAttribute('data-project-id',exported.id);
  await expect(atem).toHaveAttribute('data-display-mode','connected');
  await expect.poll(computed).toBe('rgb(168, 68, 31)');
  await button(atem,'Inspect ATEM Main ATEM').click();
  await button(inspector(page),'Header color').click();
  await button(dialog(page),'Reset to default').click();
  await button(dialog(page),'Save header color').click();
  await expect.poll(computed).toBe('rgb(36, 85, 128)');
});

test('keyboard inline editing and plain Port Notes support save, clear and reopening without editing the graph',async({page})=>{
  await sample(page);
  await mapEndpoint(page,'ATEM',/Source: PC CG Main.*SDI 01 OUT/);
  const end=label(page,'CG-MAIN','DeckLink 1 · SDI 01 OUT');
  await end.focus();await page.keyboard.press('Enter');
  const field=page.getByRole('textbox',{name:'Signal Label',exact:true});
  await expect(field).toBeFocused();
  const long='GRAPHICS KEY / PRIMARY ROLE DURING STAGE TRANSITIONS AND PLAYER INTROS';
  await field.fill(long);await field.press('Enter');
  await expect(end).toHaveText(long);
  const notes=button(page,'View Port Notes · CG-MAIN · DeckLink 1 · SDI 01 OUT');
  await notes.click();
  const detail=dialog(page).getByRole('textbox',{name:'Port Notes',exact:true});
  await detail.fill('Check <b>timing</b>.\nKeep this line as plain text.');
  await button(dialog(page),'Save notes').click();
  await saved(page);await page.reload();
  await notes.click();
  await expect(detail).toHaveValue('Check <b>timing</b>.\nKeep this line as plain text.');
  const noMarkup=await dialog(page).locator('b').count();
  expect(noMarkup).toBe(0);
  await button(dialog(page),'Clear notes').click();await button(dialog(page),'Save notes').click();
  await expect(notes).toHaveCount(0);
  await expect(page.locator('.canvas-count')).toContainText(/16 devices.*22 cables/s);
});

test('renaming and reconnecting a source updates the destination reference without replacing its own label',async({page})=>{
  await page.goto('/');await button(page,'New project').click();
  await page.locator('.legacy-equipment summary').click();
  for(const [name,x,y] of [['HDMI Source',165,210],['HDMI Display',625,210],['HDMI Display',625,440]] as const) {
    await button(page,'Place '+name).click();
    await canvas(page).click({position:{x,y}});
  }
  await button(card(page,'SRC-01'),'Inspect HDMI Source SRC-01').click();
  await button(inspector(page),'Edit Signal Label for HDMI OUT').click();
  await dialog(page).getByRole('textbox',{name:'Signal Label',exact:true}).fill('PGM');
  await button(dialog(page),'Save label').click();
  await button(page,'SRC-01 HDMI OUT').click();await button(page,'DSP-01 HDMI IN').click();
  await button(card(page,'DSP-02'),'Inspect HDMI Display DSP-02').click();
  await button(inspector(page),'Edit Signal Label for HDMI IN').click();
  await dialog(page).getByRole('textbox',{name:'Signal Label',exact:true}).fill('LOCAL MONITOR ASSIGNMENT');
  await button(dialog(page),'Save label').click();
  await button(card(page,'SRC-01'),'Inspect HDMI Source SRC-01').click();
  await button(inspector(page),'Edit identity').click();
  await dialog(page).getByRole('textbox',{name:'Device name',exact:true}).fill('Primary CG');
  await button(dialog(page),'Save changes').click();
  await button(inspector(page),'Edit alias HDMI OUT').click();
  await dialog(page).getByRole('textbox',{name:'Port alias',exact:true}).fill('Graphics Output');
  await button(dialog(page),'Save changes').click();
  const inbound=(code:string)=>card(page,code).locator('.node-mapping').getByRole('button',{name:/Source: Primary CG.*Graphics Output.*PGM/});
  await expect(inbound('DSP-01')).toHaveCount(1);
  await mapEndpoint(page,'DSP-01',/Source: Primary CG/);
  await button(inspector(page),'Remove cable').click();
  await button(dialog(page),'Remove cable').click();
  await expect(inbound('DSP-01')).toHaveCount(0);
  await button(page,'Fit diagram').click();
  await expect(canvas(page)).toHaveAttribute('data-camera','idle');
  await button(page,'SRC-01 HDMI OUT').click();
  await button(page,'Choose port').click();
  await dialog(page).getByRole('button',{name:/^DSP-02 · HDMI IN/}).click();
  await expect(inbound('DSP-02')).toHaveCount(1);
  await expect(label(page,'DSP-02','HDMI IN')).toHaveText('LOCAL MONITOR ASSIGNMENT');
  await button(page,'Undo').click();
  await expect(inbound('DSP-02')).toHaveCount(0);
  await button(page,'Redo').click();
  await expect(inbound('DSP-02')).toHaveCount(1);
});

test('annotated project, custom color and visibility reopen in the same Chrome profile',async({baseURL},info)=>{
  const profile=info.outputPath('m14-persistent');
  const config={channel:'chrome' as const,headless:true,viewport:{width:1440,height:900}};
  const first=await chromium.launchPersistentContext(profile,config);
  let address='';
  try{
    const page=first.pages()[0]!;
    await page.goto(baseURL!);
    await button(page,'Open Esports Lab sample').click();
    await saved(page);
    address=page.url();
    await mapEndpoint(page,'ATEM',/Source: PC CG Main.*SDI 01 OUT/);
    const edit=label(page,'CG-MAIN','DeckLink 1 · SDI 01 OUT');
    await edit.focus();await page.keyboard.press('Enter');
    await page.getByRole('textbox',{name:'Signal Label',exact:true}).fill('KEY FROM LAST SESSION');
    await page.keyboard.press('Enter');
    await button(card(page,'CG-MAIN'),'Inspect PC CG Main CG-MAIN').click();
    await button(inspector(page),'Header color').click();
    await dialog(page).locator('input[type=color]').fill('#82aef0');
    await button(dialog(page),'Save header color').click();
    await button(inspector(page),'Compact').click();
    await page.getByRole('checkbox',{name:'Cable Labels on Canvas'}).uncheck();
    await saved(page);
  }finally{await first.close();}
  const second=await chromium.launchPersistentContext(profile,config);
  try{
    const page=second.pages()[0]!;
    await page.goto(address);
    await expect(card(page,'CG-MAIN')).toHaveAttribute('data-display-mode','compact');
    await expect(page.getByRole('checkbox',{name:'Cable Labels on Canvas'})).not.toBeChecked();
    await expect.poll(()=>card(page,'CG-MAIN').locator('.device-head').evaluate(node=>getComputedStyle(node).backgroundColor)).toBe('rgb(130, 174, 240)');
    await expect(card(page,'ATEM').locator('.node-mapping').getByRole('button',{name:/Inherited|KEY FROM LAST SESSION/})).toHaveCount(1);
  }finally{await second.close();}
});
