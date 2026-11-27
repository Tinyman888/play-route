import { expect,test,type Locator } from '@playwright/test';
import { rehearsalDemo } from '../../src/domain/rehearsal-demo';

async function inspect(node:Locator){
  return node.evaluate(root=>{
    const errors:string[]=[];
    const bounds=(el:Element)=>el.getBoundingClientRect();
    const headers=[...root.querySelectorAll('[data-patch-column]')].map(bounds);
    const close=(a:number,b:number)=>Math.abs(a-b)<=1.5;
    const grip=root.querySelector('.node-resize-width');
    const code=root.querySelector('.device-code');
    if(grip&&code&&bounds(code).right>bounds(grip).left+1)errors.push('header grip overlaps code');
    for(const bank of root.querySelectorAll('.patch-bank')){
      const right=bank.classList.contains('patch-bank-right'),offset=right?headers.length-2:0;
      const physicalHeader=headers[offset+(right?1:0)]!,mappingHeader=headers[offset+(right?0:1)]!;
      for(const row of bank.querySelectorAll('.patch-row')){
        const physical=row.querySelector('.patch-physical')!,mapping=row.querySelector('.patch-references,.patch-unused')!;
        const p=bounds(physical),m=bounds(mapping),r=bounds(row);
        if(!close(p.left,physicalHeader.left)||!close(p.right,physicalHeader.right)||
          !close(m.left,mappingHeader.left)||!close(m.right,mappingHeader.right))errors.push('column boundary');
        const controls=[...physical.querySelectorAll('.patch-direction,.patch-note')].filter(e=>bounds(e).width);
        for(const content of [physical,mapping,...controls,...physical.querySelectorAll('.patch-port-name,.patch-label.assigned')]){
          const x=bounds(content);
          if(x.top<r.top-1.5||x.bottom>r.bottom+1.5)errors.push('port row overflow: '+content.textContent);
        }
        const meta=physical.querySelector('.patch-connector');
        const direction=physical.querySelector('.patch-direction');
        if(meta&&direction){
          const m=bounds(meta),d=bounds(direction);
          if(d.width&&m.left<d.right-1&&m.right>d.left+1&&m.top<d.bottom-1&&m.bottom>d.top+1)errors.push('metadata overlaps direction');
        }
      }
    }
    return errors;
  });
}

test('live workstation width sweep keeps headers, mapped cells and selected port anchors aligned',async({page})=>{
  const project=rehearsalDemo(),lab=project.pages.find(p=>p.title==='Interaction Refinement')!;
  const host=lab.devices.find(d=>d.code==='LAB-CG')!;
  host.code='CG-EN-GRAPHICS-CONTROL';host.name='CG EN Production Graphics and Replay';
  host.nodeSize={width:304};
  const screen=lab.devices.find(d=>d.code==='LAB-SCREEN')!;
  screen.name='ATEM 2 M/E Constellation 4K Confidence and Multiview';
  const deckPort=host.ports.find(p=>p.role==='output'&&p.modes)!;
  deckPort.signalLabel='INTERNATIONAL PROGRAM FILL';
  deckPort.alias='Long production graphics patch routed to the control room';
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'integrity.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...project,pages:[lab]}))});
  const node=page.locator('[data-device-id="'+host.id+'"]'), stage=page.locator('.canvas-stage');
  await expect(stage).toHaveAttribute('data-camera','idle');
  await page.locator('[data-hit-wire]').first().press('Enter');
  const handle=node.locator('.node-resize-width');
  const start=(await handle.boundingBox())!,x=start.x+start.width/2,y=start.y+start.height/2;
  let last=304;
  await page.mouse.move(x,y);await page.mouse.down();
  for(let i=0;i<=82;i++){
    await page.mouse.move(x+i*4,y);
    const observed=await node.evaluate(e=>parseInt(e.style.width));
    expect(await inspect(node),String(observed)).toEqual([]);
    expect(observed).toBeGreaterThanOrEqual(last);
    last=observed;
  }
  await page.mouse.up();
  expect(last).toBeGreaterThan(650);
  const cable=lab.cables[0]!,anchor=node.locator('[data-port-id="'+cable.from.portId+'"]');
  const error=await page.locator('[data-wire-id="'+cable.id+'"]').evaluate((element,port)=>{
    const path=element as unknown as SVGPathElement;
    const projected=path.getPointAtLength(0).matrixTransform(path.getScreenCTM()!);
    const rect=document.querySelector('[data-port-id="'+port+'"]')!.getBoundingClientRect();
    return Math.hypot(projected.x-rect.left-rect.width/2,projected.y-rect.top-rect.height/2);
  },cable.from.portId);
  expect(error).toBeLessThan(1.5);
  await expect(anchor).toHaveCount(1);
});

test('new equipment maintains Full column geometry across font sizes and compact transitions',async({page})=>{
  const project=rehearsalDemo(),board=project.pages.find(p=>p.title==='Camera, Audio & Spectrum Workshop')!;
  board.devices=board.devices.filter(d=>['WORK-CAM','WORK-EMB','WORK-TV'].includes(d.code));
  board.cables=[];
  board.devices.forEach((device,index)=>{
    device.at={x:index*510,y:40};device.nodeSize={width:device.code==='WORK-TV'?188:304};device.defaultMode='full';
  });
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'widths.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...project,pages:[board]}))});
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  const inspector=page.getByRole('complementary',{name:'Inspector panel'});
  const sizeGroups=[['Slate Light','Small'],['Graphite Blue','Default'],['Olive Tech','Large']];
  for(const [theme,font] of sizeGroups){
    await button('Settings').click();
    await page.getByRole('radio',{name:theme,exact:true}).click();
    await page.getByLabel('Font size').selectOption(font!);
    await button('Close dialog').click();
    for(const device of board.devices){
      const node=page.locator('[data-device-id="'+device.id+'"]');
      await node.locator('.device-head').press('Enter');
      const grip=node.locator('.node-resize-width');
      for(let i=0;i<3;i++){
        expect(await inspect(node)).toEqual([]);
        await grip.press('Shift+ArrowRight');
      }
      await inspector.getByRole('button',{name:'Compact',exact:true}).click();
      await expect(node.locator('.patch-columns')).toHaveCount(0);
      await inspector.getByRole('button',{name:'Full',exact:true}).click();
      await expect(node.locator('.patch-columns')).toHaveCount(1);
    }
  }
});
