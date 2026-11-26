import { createServer } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const folder=resolve(process.argv[2]||'test-results/catalog-register');
await mkdir(folder,{recursive:true});
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const spec='https://www.blackmagicdesign.com/products/';
const manual={
  miniconverters:'https://documents.blackmagicdesign.com/UserManuals/BlackmagicConvertersManual.pdf',
  umc202hd:'https://mediadl.musictribe.com/media/PLM/data/docs/UMC/QSG_BE_0805-AAR_U-PHORIA-Series_WW.pdf',
  'scarlett-2i2-gen3':'https://userguides.focusrite.com/hc/en-gb/articles/23031369212306-2i2-hardware-features',
  'scarlett-2i2-gen4':'https://userguides.focusrite.com/hc/en-gb/articles/19640363197458-Scarlett-2i2-4th-Gen-hardware-features',
};
const backlog=[
  ['A','Blackmagic Design','DeckLink','8K Pro G2, 8K Pro Mini, 4K Extreme 12G, Mini Recorder HD and Mini Monitor HD','Optional paired connector wire maps, breakout accessories, edition-specific modes.',spec+'decklink/techspecs'],
  ['A','AVMATRIX','Video converters','SC2030 / SC2031 / SC1221 and other model revisions','Verify connector maps and which clocking/format combinations each exact model allows.','https://www.avmatrixusa.com/'],
  ['B','Blackmagic Design','ATEM','Constellation 1 M/E, 4 M/E 4K Plus and other ATEM families','Do not reuse the 2 M/E or 4 M/E port template for other chassis.',spec+'atemconstellation/techspecs'],
  ['B','Blackmagic Design','Videohub','10x10, 80x80, 120x120, Mini and CleanSwitch','Input/output, REF, service and power inventory by exact chassis.',spec+'blackmagicvideohub/techspecs'],
  ['B','Blackmagic Design','HyperDeck','HD Plus, HD Pro, 4K Pro and Extreme','Confirm front/back media, power and network independently by exact SKU.',spec+'hyperdeckstudio/techspecs'],
  ['B','Blackmagic Design','Converters','UpDownCross HD, Mini HDMI to SDI 6G, Mini SDI to HDMI 6G, audio embedding, Optical Fiber 12G, Sync Generator','Separate exact panel and technical matrix verification.',spec+'miniconverters/techspecs'],
  ['B','Blackmagic Design','Monitoring, multiviewers and cameras','MultiView, SmartView, Video Assist and Studio Camera models','Verify by model. Demo monitor currently uses the generic SDI planner template.',spec],
  ['B','AVMATRIX','Multiview, monitoring, fiber, encoders and switchers','Model selection pending','Check official model-specific spec, connector panel and revision.','https://www.avmatrixusa.com/'],
  ['C','Blackmagic Design / AVMATRIX','Legacy and regional revisions','Expansion after Priority B','Preserve different connector inventories as separate profiles.',null],
].map(([priority,manufacturer,family,model,missing,specification])=>({priority,manufacturer,family,model,lifecycle:'unverified',verification:'pending',implementation:'not-started',missing,specification}));
try{
  const {manufacturerProfiles,softwareProfiles}=await server.ssrLoadModule('/src/domain/manufacturers.ts');
  const {productionDemo}=await server.ssrLoadModule('/src/domain/production-demo.ts');
  const {decodeProject}=await server.ssrLoadModule('/src/domain/portable.ts');
  const family=item=>item.id.startsWith('atem')?'ATEM Constellation':item.id.startsWith('blackmagic-videohub')?'Videohub 12G':item.id.startsWith('decklink')?'DeckLink':item.id.startsWith('micro-converter')?'Micro Converters':item.id.startsWith('mini-converter')?'Mini Converters':item.id.startsWith('scarlett')?'Scarlett 2i2':item.id.startsWith('hyperdeck')?'HyperDeck Studio':item.id==='umc202hd'?'U-PHORIA':item.category;
  const profiles=manufacturerProfiles.map(item=>{
    const state=item.id==='scarlett-2i2-gen3'?'earlier generation documented':item.manufacturer==='AVMATRIX'?'regional product specification published':'product specification published';
    return {id:item.id,manufacturer:item.manufacturer,model:item.model,family:family(item),variant:item.variant??null,physicalRevision:item.revision??null,sku:item.sku??null,
      lifecycle:state,verification:item.provenance.scope,implementation:'available-local',version:item.version,category:item.category,
      priority:item.id.startsWith('hyperdeck')?'B':'A',source:{...item.provenance,manual:manual[item.id]??(item.id.startsWith('mini-converter')?manual.miniconverters:null)},
      limits:item.designNotes??'Physical inventory and the exposed signal families are reviewed. Firmware-specific format, pinout, operating-mode and fit details may need independent checking.',
      portCount:item.sockets.length,groups:Object.fromEntries([...new Set(item.sockets.map(port=>port.group))].map(group=>[group,item.sockets.filter(port=>port.group===group).length])),
      sockets:item.sockets.map(port=>({...port,verification:'manufacturer documented / physical inventory reviewed'}))};
  });
  const evidence={schemaVersion:1,scope:'External sockets and supported planner signal families for the reviewed exact model. Null means no reviewed value was recorded.',date:'2026-11-26',profiles,backlog};
  await writeFile(resolve(folder,'manufacturer-source-register.json'),JSON.stringify(evidence,null,2)+'\n');
  await writeFile(resolve(folder,'m1-upgrade-catalog.json'),JSON.stringify({schemaVersion:1,manufacturerProfiles,softwareProfiles},null,2)+'\n');
  await writeFile(resolve(folder,'Control Room - contoh.btopo.json'),JSON.stringify(decodeProject(productionDemo()),null,2)+'\n');
  console.log(profiles.length+' exact model profiles, '+profiles.reduce((total,item)=>total+item.portCount,0)+' physical inventory entries.');
}finally{await server.close();}
