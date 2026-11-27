import { expect,test,type Page } from '@playwright/test';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const port=(page:Page,id:string)=>page.locator('button[data-port-id="'+id+'"]');
const stage=(page:Page)=>page.locator('.canvas-stage');
const indicators=(page:Page)=>page.locator('[data-adapter-indicator]');
const cable=(page:Page)=>page.locator('[data-hit-wire]').first();
const physical=(page:Page)=>page.getByRole('region',{name:'Physical connection'});
async function open(page:Page){
  const device=(id:string,name:string,x:number,y:number,role:'input'|'output',connector:string,signal='sdi3g')=>({
    id,templateId:'adapter-fixture',code:id.toUpperCase(),name,category:'Workshop',at:{x,y},ports:[{
      id:id+'-port',label:name+' socket',role,side:role==='input'?'left':'right',order:0,connector,capabilities:[signal],capacity:1,format:'1080p60',
    }],
  });
  const project={schemaVersion:4,id:'adapter-workshop',title:'Adapter workshop test',revision:0,pages:[{
    id:'lab',title:'Adapter tests',devices:[
      device('out','DIN source',70,85,'output','Mini-DIN SDI'),
      device('bnc','BNC destination',635,70,'input','BNC'),
      device('din','Matching DIN',635,260,'input','DIN 1.0/2.3'),
      device('monitor','HDMI monitor',1030,78,'input','HDMI','hdmi'),
    ],cables:[],
  }]};
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'adapters.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
}
async function patch(page:Page){
  await port(page,'out-port').click();
  await port(page,'bnc-port').click();
  await expect(cable(page)).toHaveCount(1);
  await cable(page).press('Enter');
}
test('DIN SDI drag to BNC creates one cable with passive adaptation',async({page})=>{
  await open(page);
  const center=async(id:string)=>{
    const rect=(await port(page,id).boundingBox())!;
    return [rect.x+rect.width/2,rect.y+rect.height/2] as const;
  };
  await page.mouse.move(...await center('out-port'));await page.mouse.down();
  await page.mouse.move(...await center('bnc-port'),{steps:12});await page.mouse.up();
  await expect(cable(page)).toHaveCount(1);
  await expect(physical(page)).toContainText('Passive adaptation · DIN → BNC');
  await expect(indicators(page)).toHaveCount(1);
});

test('adapted SDI cable follows routed endpoints and preferences, reconnection and reload',async({page})=>{
  await open(page);await patch(page);
  await expect(physical(page)).toContainText('Passive adaptation · DIN → BNC');
  await expect(physical(page)).toContainText('75 Ω DIN to BNC');
  await expect(indicators(page)).toHaveCount(1);
  await expect(page.locator('.device-card')).toHaveCount(4);
  const id=(await cable(page).getAttribute('data-hit-wire'))!;
  await button(page,'Edit Cable label').click();
  await page.getByRole('dialog').getByLabel('Cable label').fill('STAGE FEED');
  await button(page,'Save label').click();
  await expect(page.locator('[data-cable-label]')).toContainText('STAGE FEED');
  await button(page,'Settings').click();await button(page,'Canvas & Interaction').click();
  await page.getByLabel('Show Adapter Indicators').uncheck();
  await button(page,'Close dialog').click();
  await expect(indicators(page)).toHaveCount(0);
  await expect(page.locator('[data-cable-label]')).toHaveCount(1);
  await expect(physical(page)).toContainText('DIN → BNC');
  await page.reload();await expect(cable(page)).toHaveCount(1);
  await expect(indicators(page)).toHaveCount(0);
  await cable(page).press('Enter');
  await button(page,'Settings').click();await button(page,'Canvas & Interaction').click();
  await page.getByLabel('Show Adapter Indicators').check();await button(page,'Close dialog').click();
  await button(page,'Change Destination').click();
  await page.getByLabel('Find equipment or port').fill('Matching DIN');
  await page.getByRole('button',{name:/Matching DIN socket.*Available/}).click();
  await expect(cable(page)).toHaveAttribute('data-hit-wire',id);
  await expect(physical(page)).not.toContainText('Passive adaptation');
  await expect(indicators(page)).toHaveCount(0);
  await button(page,'Undo').click();await expect(indicators(page)).toHaveCount(1);
  await button(page,'Redo').click();await expect(indicators(page)).toHaveCount(0);
});
test('Converter Assist and Fiber Link add only verified devices with adapted electrical cables',async({page})=>{
  await open(page);
  await port(page,'out-port').click();await port(page,'monitor-port').click();
  const converter=page.getByRole('dialog',{name:'Converter Required'});
  await converter.getByRole('radio',{name:/Blackmagic Design.*SDI to HDMI 3G/}).check();
  await expect(converter).toContainText('Passive connection · DIN → BNC');
  await button(page,'Insert converter').click();
  await expect(page.locator('[data-hit-wire]')).toHaveCount(2);
  await expect(page.locator('.device-card')).toHaveCount(5);
  await cable(page).press('Enter');await expect(physical(page)).toContainText('DIN → BNC');
  await button(page,'Undo').click();await expect(page.locator('[data-hit-wire]')).toHaveCount(0);
  await patch(page);
  await button(page,'Convert to Fiber Link').click();
  const fiber=page.getByRole('dialog',{name:'Convert to Fiber Link'});
  await fiber.getByRole('radio',{name:/AVMATRIX.*FE1121 TX/}).first().check();
  await expect(fiber).toContainText('Passive connection · DIN → BNC');
  await fiber.getByLabel('Planned fiber length (metres)').fill('400');
  await button(page,'Insert fiber link').click();
  await expect(page.locator('[data-hit-wire]')).toHaveCount(3);
  await expect(page.locator('.wire.wire-media')).toHaveCount(1);
  await expect(page.locator('.device-card')).toHaveCount(6);
  await button(page,'Undo').click();
  await expect(page.locator('.device-card')).toHaveCount(4);
  await expect(page.locator('[data-hit-wire]')).toHaveCount(1);
});
