import type { HardwareProfile } from './hardware';
import { signals } from './model';
import { deckInfo } from './decklink-catalog';
import { cameraId,embedderId,televisionId } from './broadcast-equipment';

type Presentation = {title:string;subtitle:string;detail:string;categoryIcon:string;keywords:string[]};

const convention:Record<string,[string,string]> = {
  'Video Switchers':['Video Switcher','switcher'],
  'Video Routers':['SDI Video Router','router'],
  'Distribution Amplifiers':['SDI Distribution Amplifier','distribution'],
  'Audio Interfaces':['Audio Interface','audio'],
  'Recorders':['Broadcast Video Recorder','recorder'],
};
const specialConverters:Record<string,[string,string]> = {
  'mini-converter-optical-fiber-12g':['Bidirectional Fiber Converter','bidirectional'],
  'fe1121-tx':['SDI to Fiber Converter (TX)','transmitter'],
  'fe1121-12g-tx':['SDI to Fiber Converter (TX)','transmitter'],
  'fe1121-rx':['Fiber to SDI Converter (RX)','receiver'],
  'fe1121-12g-rx':['Fiber to SDI Converter (RX)','receiver'],
  'av-mini-sc1221':['HDMI to SDI Converter','converter'],
  'av-mini-sc1112':['SDI to HDMI Converter','converter'],
  'av-sc1221-12g':['HDMI to SDI Converter','converter'],
  'av-sc1112-12g':['SDI to HDMI Converter','converter'],
  'av-sc2020-12g':['Bidirectional HDMI/SDI Converter','bidirectional'],
  'av-sc2030':['HDMI/SDI Scaling Converter','bidirectional'],
  'av-sc2031':['HDMI to SDI Scaling Converter','converter'],
  'av-sc1120':['SDI to HDMI Scaling Converter','converter'],
  'sd2080':['SDI / HDMI Distribution Converter','converter'],
};
const presentations=new WeakMap<HardwareProfile,Presentation>();
export function equipmentPresentation(profile:HardwareProfile):Presentation {
  const cached=presentations.get(profile);
  if(cached)return cached;
  const value=describeEquipment(profile);
  presentations.set(profile,value);
  return value;
}

function describeEquipment(profile:HardwareProfile):Presentation {
  const amount=profile.sockets.length+' '+(profile.sockets.length===1?'connector':'connectors');
  if(profile.id===televisionId)return {title:'Television (TV)',subtitle:'Generic · Configurable Display',detail:amount,categoryIcon:'television',
    keywords:['TV','Television','Display','HDMI Display','Caster TV','Production TV','Confidence Monitor']};
  if(profile.kind!=='manufacturer')return {title:profile.name,subtitle:profile.manufacturer||profile.category,detail:amount,categoryIcon:profile.category,keywords:[]};

  const switcher=/^atem-([24])me-constellation-(hd|4k)$/.exec(profile.id);
  const inventory=profile.sockets.filter(port=>!port.informational&&!port.logical&&port.capabilities.some(signal=>signals[signal]?.domain==='video'||signal==='st2110'));
  const capture=inventory.some(port=>port.role!=='output');
  const playback=inventory.some(port=>port.role!=='input');
  const rate=inventory.some(port=>port.capabilities.includes('sdi12g'))?'12G-SDI':
    inventory.some(port=>port.capabilities.includes('sdi6g'))?'6G-SDI':
    inventory.some(port=>port.capabilities.includes('sdi3g')||port.capabilities.includes('sdi3ga'))?'3G-SDI':undefined;
  const keywords:string[]=[];
  let [title,categoryIcon]=convention[profile.category]??[profile.name,profile.category];
  if(profile.id===cameraId)[title,categoryIcon]=['Studio Camera','camera'];
  if(profile.id===embedderId)[title,categoryIcon]=['Audio to SDI Embedder','audio'];
  if(switcher)title='Video Switcher · '+switcher[1]+' M/E '+switcher[2]!.toUpperCase();
  const deck=deckInfo(profile.id);
  if(profile.category==='Capture and Playback'){
    title=deck?'Video '+deck.ability+' Card':capture&&playback?'Video Capture & Playback Card':capture?'Video Capture Card':'Video Playback Card';
    categoryIcon='capture card';
    if(deck?deck.ability!=='Playback':capture)keywords.push('capture card','recorder','ingest');
    if(deck?deck.ability!=='Capture':playback)keywords.push('playback card','monitor','playout');
    if(deck)keywords.push(deck.series,deck.channels);
    if(deck?.series==='IP')keywords.push('ST 2110','SMPTE 2110','Ethernet');
  }
  if(profile.category==='Video Converters'){
    const fixed=specialConverters[profile.id];
    if(fixed)[title,categoryIcon]=fixed;
    else if(profile.id.startsWith('micro-converter-bidirectional-'))[title,categoryIcon]=['Bidirectional HDMI/SDI Converter','bidirectional'];
    else if(profile.id.startsWith('micro-converter-hdmi-to-sdi-'))[title,categoryIcon]=['HDMI to SDI Converter','converter'];
    else if(profile.id.startsWith('micro-converter-sdi-to-hdmi-'))[title,categoryIcon]=['SDI to HDMI Converter','converter'];
    if(categoryIcon==='bidirectional'&&title.includes('HDMI'))keywords.push('HDMI to SDI','SDI to HDMI','bidirectional');
    if(profile.sockets.some(port=>port.optical)||profile.id==='mini-converter-optical-fiber-12g')keywords.push('fiber','fibre','optical','Optical SDI');
    if(categoryIcon==='transmitter')keywords.push('TX','transmitter');
    if(categoryIcon==='receiver')keywords.push('RX','receiver');
  }
  const configurable=inventory.some(port=>port.modes?.length);
  return {title,categoryIcon,keywords,subtitle:[profile.manufacturer,profile.model||profile.name].filter(Boolean).join(' · '),
    detail:[deck?.status==='Legacy'?'Legacy':deck?.series==='IP'?'ST 2110':undefined,rate,profile.variant&&profile.variant!==rate&&!switcher?profile.variant:undefined,configurable?'Configurable I/O':undefined,amount].filter(Boolean).join(' · ')};
}

export const searchWords=(value:string)=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[a-z0-9]+/g)??[];
const indices=new WeakMap<HardwareProfile,string[]>();
export function equipmentMatches(profile:HardwareProfile,query:string[]){
  if(!query.length)return true;
  let index=indices.get(profile);
  if(!index){
    const meta=equipmentPresentation(profile);
    index=searchWords([meta.title,meta.subtitle,meta.detail,...meta.keywords,profile.name,profile.model,profile.category,profile.sku,
      ...(profile.components??[]).flatMap(item=>[item.label,item.model]),
      ...profile.sockets.flatMap(port=>[port.label,port.group,port.connector,port.function,...port.capabilities.map(signal=>signals[signal]?.name)]),
    ].filter(Boolean).join(' '));
    indices.set(profile,index);
  }
  return query.every(word=>index!.some(term=>word==='tx'||word==='rx'?term===word:term.includes(word)));
}
