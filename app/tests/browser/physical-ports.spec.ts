import { expect,test,type Page as BrowserPage } from '@playwright/test';
import { createWorkstation,newCapture,workstationProfile } from '../../src/domain/workstation';
import { instantiate } from '../../src/domain/hardware';
import { catalog,newDevice } from '../../src/domain/catalog';
import { newProject } from '../../src/domain/model';
import { deckGroups } from '../../src/domain/decklink-mode';

const b=(page:BrowserPage,name:string)=>page.getByRole('button',{name,exact:true});
const stage=(page:BrowserPage)=>page.locator('.canvas-stage');
async function fixture(page:BrowserPage,narrow=false){
  const config=createWorkstation('CG Main');
  config.cards=[{...newCapture(),modes:narrow?{'sdi-1':'output','sdi-2':'output','sdi-3':'output','sdi-4':'output'}:{'sdi-1':'output'}},newCapture(2)];
  const dev=instantiate(workstationProfile(config),{x:80,y:60},[]);
  dev.defaultMode='full';
  if(narrow)dev.nodeSize={width:330};
  const monitor=newDevice(catalog.find(template=>template.id==='monitor')!,{x:735,y:160},[]);
  const project=newProject();
  const card=deckGroups(dev)[0]!,out=card.ports[1]!.port;
  out.signalLabel='CG Fill';out.notes='Physical bracket test';
  project.pages[0]!.devices.push(dev,monitor);
  project.pages[0]!.cables.push({id:'physical-line',from:{deviceId:dev.id,portId:out.id},to:{deviceId:monitor.id,portId:monitor.ports[0]!.id},signal:'sdi3g',label:'CG FILL',color:'#f29abc'});
  await page.goto('/');
  await page.getByLabel('Import project file').setInputFiles({name:'physical.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  await b(page,'Inspect CG Main CG').press('Enter');
  await page.locator('.physical-port-map summary').click();
  return {dev,card,out,second:deckGroups(dev)[1]!};
}
test('inline direction review keeps the connected cable until confirmed and Undo restores it',async({page})=>{
  const {out,card}=await fixture(page);
  const map=page.locator('.physical-port-map').getByRole('region',{name:card.label,exact:true});
  await expect(map).toContainText('Software channel 3');
  await expect(map).toContainText('In use');
  const initial=(await stage(page).getAttribute('data-view-x'));
  await map.getByRole('button',{name:/SDI 01 OUT.*Software channel 1/}).click();
  await expect(stage(page)).toHaveAttribute('data-view-x',initial!);
  await b(page,'Reset zoom to 100%').click();
  await expect(stage(page)).toHaveAttribute('data-inline-ports','true');
  const first=()=>b(page,'Change direction for CG · DeckLink 1 · SDI 01 OUT');
  const cardNode=page.locator('.device-card').filter({has:first()});
  const movement=await cardNode.evaluateHandle(element=>{
    const records:{text:string;inert:boolean}[]=[];
    new MutationObserver(changes=>changes.forEach(change=>change.addedNodes.forEach(node=>{
      if(node instanceof HTMLElement&&node.classList.contains('node-transition-port')){
        records.push({text:node.textContent??'',inert:node.getAttribute('aria-hidden')==='true'&&getComputedStyle(node).pointerEvents==='none'});
      }
    }))).observe(element,{childList:true});
    return records;
  });
  await first().press('Enter');
  const review=page.getByRole('dialog',{name:'Change port direction?',exact:true});
  await expect(review).toContainText('CG Main · DeckLink 1 · SDI 01 OUT');
  await expect(review.locator('.port-impact-directions li')).toHaveCount(1);
  await expect(review.getByText('Review port differences')).toHaveCount(0);
  await expect(review.getByRole('button',{name:'Disconnect & Change'})).toBeDisabled();
  await review.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(page.locator('[data-wire-id="physical-line"]')).toHaveCount(1);
  expect(await movement.jsonValue()).toEqual([]);
  await first().press('Enter');
  await review.getByRole('checkbox',{name:'Disconnect 1 affected cable'}).check();
  await review.getByRole('button',{name:'Disconnect & Change'}).click();
  await expect(page.locator('[data-wire-id="physical-line"]')).toHaveCount(0);
  await expect(page.locator('[data-patch-port="'+out.id+'"]')).toContainText('CG Fill');
  expect(await movement.jsonValue()).toEqual([{text:'SDI 01 IN',inert:true}]);
  await b(page,'Undo').click();
  await expect(page.locator('[data-wire-id="physical-line"]')).toHaveCount(1);
  await b(page,'Redo').click();
  await expect(page.locator('[data-wire-id="physical-line"]')).toHaveCount(0);
  await expect(page.locator('.node-transition-port,.node-transition-outline')).toHaveCount(0);
  await expect(page.locator('[data-patch-port="'+out.id+'"]')).toHaveCount(1);
});

test('ports, channel numbers and direction controls fit inside every narrow row at large font size',async({page})=>{
  const {card}=await fixture(page,true);
  await b(page,'Reset zoom to 100%').click();
  await expect(stage(page)).toHaveAttribute('data-inline-ports','true');
  await expect(stage(page)).toHaveAttribute('data-camera','idle');
  const ids=card.ports.filter(({port})=>port.role==='output').map(({port})=>port.id);
  for(const [theme,fontsize] of [['Midnight Grid','Large'],['Slate Light','Small'],['Graphite Blue','Default'],['Olive Tech','Large']] as const){
    await b(page,'Settings').click();
    await page.getByRole('radio',{name:theme,exact:true}).click();
    await page.getByLabel('Font size').selectOption(fontsize);
    await b(page,'Close dialog').click();
    for(const id of ids){
      const row=page.locator('[data-patch-port="'+id+'"]');
      await expect(row.locator('.patch-direction')).toBeVisible();
      await expect.poll(()=>row.evaluate(element=>{
        const bounds=element.getBoundingClientRect(),physical=element.querySelector('.patch-physical')!.getBoundingClientRect();
        return [...element.querySelectorAll('.patch-port-name,.patch-port-meta,.patch-direction')].every(child=>{
          const item=child.getBoundingClientRect();
          return item.top>=bounds.top-1&&item.bottom<=bounds.bottom+1&&item.left>=physical.left-1&&item.right<=physical.right+1;
        });
      })).toBe(true);
    }
  }
});

test('a quick paired change applies to one installed card and preserves its physical row IDs',async({page})=>{
  const {second}=await fixture(page);
  const ids=second.ports.map(({port})=>port.id);
  const map=page.locator('.physical-port-map').getByRole('region',{name:second.label,exact:true});
  await map.getByRole('button',{name:'Configure ports for '+second.label}).click();
  const dialog=page.getByRole('dialog',{name:'Quick Port Configuration'});
  await dialog.getByLabel('Operating profile').selectOption('paired');
  await expect(dialog).toContainText('shares one software channel');
  await dialog.getByRole('button',{name:'Apply port configuration'}).click();
  await expect(dialog).toHaveCount(0);
  await expect(map).toContainText('Software channel 1');
  await expect(map).toContainText('DeckLink 2 · SDI 02 OUT');
  for(const id of ids)await expect(page.locator('[data-patch-port="'+id+'"]')).toHaveCount(1);
  await expect(page.locator('[data-wire-id="physical-line"]')).toHaveCount(1);
  await b(page,'Undo').click();
  await expect(map).toContainText('DeckLink 2 · SDI 02 IN');
});
