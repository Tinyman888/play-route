import { expect,test,type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { audioEmbedder } from '../../src/domain/broadcast-equipment';
import { catalog,newDevice } from '../../src/domain/catalog';
import { instantiate } from '../../src/domain/hardware';
import { describeTrace } from '../../src/domain/interactive-trace';
import { manufacturerProfiles,videohubProfiles } from '../../src/domain/manufacturers';
import { newProject,type Device,type Point,type Project } from '../../src/domain/model';
import { collectSignalDiagnostics } from '../../src/domain/signal-diagnostics';
import { createSignalIndexCache } from '../../src/domain/signal-graph';
import { databaseName } from '../../src/persistence';

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const region=(page:Page,name:string)=>page.getByRole('region',{name,exact:true});
const endpoint=(device:Device,key:string)=>({deviceId:device.id,portId:device.ports.find(port=>port.key===key || port.label===key)!.id});
const wire=(id:string,source:Device,output:string,target:Device,input:string,signal='sdi3g')=>
  ({id,from:endpoint(source,output),to:endpoint(target,input),signal});
const open=(page:Page,project:Project)=>page.getByLabel('Import project file').setInputFiles({
  name:'synthetic-stage-d-regional-broadcast.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project)),
});
const node=(page:Page,device:Device)=>page.locator('[data-device-id="'+device.id+'"] .device-head');
const hit=(page:Page,id:string)=>page.locator('[data-hit-wire="'+id+'"]');
const lit=(page:Page,id:string)=>page.locator('.wire[data-signal-traced=true] [data-wire-id="'+id+'"]');

function integrationFixture() {
  const project={...newProject(),title:'Synthetic Regional Broadcast'};
  project.schemaVersion=6;
  const devices:Device[]=[];
  const register=(device:Device,name:string)=>{device.name=name;devices.push(device);return device;};
  const make=(id:string,name:string,at:Point)=>register(instantiate(manufacturerProfiles.find(profile=>profile.id===id)!,at,devices.map(d=>d.code)),name);
  const simple=(id:string,name:string,at:Point)=>register(newDevice(catalog.find(template=>template.id===id)!,at,devices.map(d=>d.code)),name);
  const field=make('studio-camera-4k-pro-g2','Field Camera',{x:0,y:0});
  const studio=make('studio-camera-4k-pro-g2','Studio Camera',{x:0,y:770});
  const hub=make(videohubProfiles[0]!.id,'Master Control Videohub',{x:680,y:320});
  const atem=make('atem-2me-constellation-hd','Production ATEM',{x:1380,y:270});
  const embed=register(instantiate(audioEmbedder,{x:2120,y:910},devices.map(d=>d.code)),'Program Audio Embedder');
  const audio=make('scarlett-2i2-gen3','Commentary Audio Interface',{x:1370,y:1480});
  const amp=make('mini-converter-sdi-distribution','Program Distribution',{x:2820,y:850});
  const convert=make('micro-converter-sdi-to-hdmi-3g','Streaming SDI to HDMI',{x:3500,y:1000});
  const stream=simple('hdmi-monitor','Streaming Encoder Input',{x:4170,y:1000});
  const regional=simple('monitor','Regional Production Return',{x:3500,y:650});
  const preview=simple('monitor','Regional Preview Monitor',{x:2110,y:20});
  const unmodeled=make('av-sc2030','Unverified Scaler Mode',{x:670,y:1250});
  const confidence=simple('monitor','Engineering Confidence Monitor',{x:2110,y:440});
  hub.internalRouting={kind:'crosspoints',assignments:[1,2,1].map((input,i)=>({
    inputKey:'sdi-input-'+input,outputKey:'sdi-output-'+(i+1),
  }))};
  atem.internalRouting={kind:'atem',buses:[
    {busKey:'me-1-program',inputKey:'sdi-input-1'},{busKey:'me-1-preview',inputKey:'sdi-input-2'},
  ],outputs:[
    {outputKey:'sdi-output-1',source:{kind:'bus',busKey:'me-1-program'}},
    {outputKey:'sdi-output-2',source:{kind:'bus',busKey:'me-1-preview'}},
    {outputKey:'sdi-output-3',source:{kind:'input',inputKey:'sdi-input-3'}},
  ]};
  const cables=[
    wire('field',field,'sdi-out',hub,'sdi-input-1'),wire('studio',studio,'sdi-out',hub,'sdi-input-2'),
    wire('hub-program',hub,'sdi-output-1',atem,'sdi-input-1'),
    wire('hub-preview',hub,'sdi-output-2',atem,'sdi-input-2'),
    wire('backup',hub,'sdi-output-3',embed,'sdi-alt'),
    wire('program',atem,'sdi-output-1',embed,'sdi-in'),
    wire('preview',atem,'sdi-output-2',preview,'SDI IN'),
    wire('audio',audio,'line-l',embed,'audio-in-1','analog'),
    wire('embedded',embed,'sdi-out',amp,'sdi-in'),
    wire('regional',amp,'sdi-output-2',regional,'SDI IN'),
    wire('stream-sdi',amp,'sdi-output-1',convert,'sdi-in'),
    wire('stream-hdmi',convert,'hdmi-out',stream,'HDMI IN','hdmi'),
    wire('unknown-mode',unmodeled,'sdi-out-1',atem,'sdi-input-3'),
    wire('confidence',atem,'sdi-output-3',confidence,'SDI IN'),
  ];
  Object.assign(project.pages[0]!,{devices,cables,equipmentGroups:[{
    id:'production-rack',name:'Production Rack',deviceIds:[hub.id,atem.id],color:'#347e90',
  }]});
  return {project,field,studio,hub,atem,embed,cables};
}

async function exported(page:Page):Promise<Project>{
  const pending=page.waitForEvent('download');
  await button(page,'Download project JSON').click();
  return JSON.parse(await readFile((await (await pending).path())!,'utf8'));
}

async function persisted(page:Page,id:string):Promise<Project>{
  return page.evaluate(({name,id})=>new Promise<Project>((resolve,reject)=>{
    const open=indexedDB.open(name);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const transaction=db.transaction('projects','readonly');
      const read=transaction.objectStore('projects').get(id);
      transaction.oncomplete=()=>{db.close();resolve(read.result as Project);};
      transaction.onabort=()=>{db.close();reject(transaction.error);};
    };
  }),{name:databaseName,id});
}

test('Stage D integrates a synthetic regional broadcast from source to stream without persisting trace or diagnostics',async({page})=>{
  test.setTimeout(60000);
  const {project,field,studio,hub,atem,embed,cables}=integrationFixture();
  const diagram=project.pages[0]!;
  const index=createSignalIndexCache()(diagram);
  expect(index.cables.size).toBe(cables.length);
  const upstream=describeTrace(index,cables.find(cable=>cable.id==='stream-hdmi')!,'upstream');
  expect(upstream.focus.cables).toEqual(new Set(['stream-hdmi','stream-sdi','embedded','audio','program','backup','hub-program','field']));
  expect(upstream.edges.some(edge=>edge.kind==='fixed'&&edge.processing.kind==='conversion'&&
    edge.signals.some(pair=>pair.inputSignal==='sdi3g'&&pair.outputSignal==='hdmi'))).toBe(true);
  expect(upstream.edges.some(edge=>edge.kind==='fixed'&&edge.processing.kind==='embedding'&&edge.processing.contribution==='audio')).toBe(true);
  const downstream=describeTrace(index,endpoint(field,'sdi-out'),'downstream');
  expect(downstream.focus.cables).toEqual(new Set(['field','hub-program','backup','program','embedded','regional','stream-sdi','stream-hdmi']));
  const findings=collectSignalDiagnostics(diagram,index);
  expect(findings.every(finding=>finding.severity==='information')).toBe(true);
  expect(findings.map(finding=>finding.title)).toEqual(expect.arrayContaining([
    'Partial ATEM provenance','Conditional redundant input','Hardware processing not modeled',
  ]));

  await page.goto('/');
  await open(page,project);
  const canvas=region(page,'Diagram canvas'),trace=region(page,'Signal trace'),diagnostic=region(page,'Signal diagnostics');
  const ready=page.locator('[data-save]');
  await expect(ready).toHaveText('Saved locally');
  await expect(canvas.locator('[data-wire-id]')).toHaveCount(14);
  await expect(canvas.locator('.wire[data-route-state=routed]')).toHaveCount(14);
  const before=await exported(page);
  const disk=await persisted(page,before.id);
  expect(before.pages[0]?.cables).toEqual(diagram.cables);
  expect(disk.pages).toEqual(before.pages);
  const editor=page.getByRole('main',{name:'Play Route editor'});
  await button(page,'Zoom in').click();
  await expect(canvas).toHaveAttribute('data-camera','idle');
  await button(page,'Fit diagram').click();
  await expect(canvas).toHaveAttribute('data-camera','idle');
  await node(page,hub).press('Enter');
  await node(page,atem).press('Shift+Enter');
  await expect(canvas.locator('.device-head[aria-pressed=true]')).toHaveCount(2);
  await hit(page,'stream-hdmi').press('Enter');
  await button(page,'Trace Signal').click();
  await trace.getByLabel('Trace direction').selectOption('upstream');
  await expect(trace.getByRole('status')).toContainText('8 traced cables');
  await trace.getByText(/Processing and assignments/).click();
  await expect(trace).toContainText('Signal conversion');
  await expect(trace).toContainText('Conditional audio contribution');
  await trace.getByText(/Unknown and conditional states/).click();
  await expect(trace).toContainText('Partial provenance: bus composition unknown');
  await button(page,'Diagnostics').click();
  await expect(diagnostic.getByRole('status')).toContainText('0 errors');
  await diagnostic.getByLabel('Severity').selectOption('information');
  await diagnostic.getByRole('button',{name:/Hardware processing not modeled/}).click();
  await diagnostic.getByRole('button',{name:'Trace finding'}).click();
  await expect(lit(page,'unknown-mode')).toHaveCount(1);
  await expect(lit(page,'confidence')).toHaveCount(1);
  await expect(editor).toHaveAttribute('data-revision',String(before.revision));
  await expect(button(page,'Undo')).toBeDisabled();
  expect(await persisted(page,before.id)).toEqual(disk);
  expect(await exported(page)).toEqual(before);

  await node(page,field).press('Enter');
  await page.getByRole('textbox',{name:'Find port'}).fill('SDI OUT');
  await button(page,'Trace signal from SDI OUT').click();
  await trace.getByLabel('Trace direction').selectOption('downstream');
  await expect(lit(page,'regional')).toHaveCount(1);
  await expect(lit(page,'stream-hdmi')).toHaveCount(1);
  await expect(lit(page,'preview')).toHaveCount(0);
  await node(page,atem).press('Enter');
  await button(page,'Edit ATEM Routing').click();
  await page.getByRole('combobox',{name:'M/E 1 Program',exact:true}).selectOption('sdi-input-2');
  await button(page,'Apply routing').click();
  await expect(lit(page,'program')).toHaveCount(0);
  await expect(lit(page,'backup')).toHaveCount(1);
  await node(page,hub).press('Enter');
  await button(page,'Edit Videohub Routing').click();
  await page.getByRole('combobox',{name:'SDI OUT 02',exact:true}).selectOption('sdi-input-1');
  await button(page,'Apply routing').click();
  await expect(lit(page,'program')).toHaveCount(1);
  await expect(lit(page,'preview')).toHaveCount(1);
  await button(page,'Undo').click();
  await expect(lit(page,'program')).toHaveCount(0);
  await expect(lit(page,'preview')).toHaveCount(0);
  await button(page,'Undo').click();
  await expect(lit(page,'program')).toHaveCount(1);
  await button(page,'Redo').click();
  await expect(lit(page,'program')).toHaveCount(0);
  await button(page,'Redo').click();
  await expect(lit(page,'preview')).toHaveCount(1);
  await expect(ready).toHaveText('Saved locally');
  const edited=await exported(page);
  expect(edited.pages[0]?.cables).toEqual(before.pages[0]?.cables);
  expect(edited.pages[0]?.equipmentGroups).toEqual(before.pages[0]?.equipmentGroups);
  expect(edited.pages[0]?.devices.find(device=>device.id===hub.id)?.internalRouting).toMatchObject({
    assignments:expect.arrayContaining([{inputKey:'sdi-input-1',outputKey:'sdi-output-2'}]),
  });
  expect(edited.pages[0]?.devices.find(device=>device.id===atem.id)?.internalRouting).toMatchObject({
    buses:expect.arrayContaining([{busKey:'me-1-program',inputKey:'sdi-input-2'}]),
  });
  expect(edited.pages[0]?.devices.find(device=>device.id===embed.id)?.hardware).toEqual(
    before.pages[0]?.devices.find(device=>device.id===embed.id)?.hardware);
  await page.reload();
  await expect(ready).toHaveText('Saved locally');
  await expect(trace).toHaveCount(0);
  await expect(diagnostic).toHaveCount(0);
  expect((await exported(page)).pages).toEqual(edited.pages);
  await open(page,edited);
  await expect(editor).not.toHaveAttribute('data-project-id',edited.id);
  await expect(ready).toHaveText('Saved locally');
  const imported=await exported(page);
  expect(imported.id).not.toBe(edited.id);
  expect(imported.schemaVersion).toBe(6);
  expect(imported.pages).toEqual(edited.pages);
  expect((await persisted(page,edited.id)).pages).toEqual(edited.pages);
  expect(imported.pages[0]?.devices.some(device=>device.id===studio.id)).toBe(true);
});
