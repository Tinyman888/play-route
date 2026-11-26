import type { Device } from './model';

export const headerPresets=[
  {name:'Blue',hex:'#245580'},{name:'Purple',hex:'#5b4285'},{name:'Amber',hex:'#ad710d'},
  {name:'Gold',hex:'#cba044'},{name:'Orange',hex:'#a8441f'},{name:'Green',hex:'#287452'},
  {name:'Cyan',hex:'#236776'},{name:'Gray',hex:'#596774'},{name:'Red',hex:'#9b3e47'},
];
export function categoryHeader(device:Device) {
  const category=device.category.toLowerCase();
  if(category.includes('switcher'))return headerPresets[0]!.hex;
  if(category.includes('router'))return headerPresets[1]!.hex;
  if(category.includes('workstation'))return headerPresets[2]!.hex;
  if(category.includes('audio'))return headerPresets[4]!.hex;
  if(category.includes('distribution')||category.includes('converter'))return headerPresets[6]!.hex;
  if(category.includes('recorder'))return headerPresets[5]!.hex;
  return undefined;
}
export function headerColorFor(device:Device) {
  const template=device.hardware?.profile.color;
  return device.headerColor||(/^#[a-f\d]{6}$/i.test(template??'')?template:categoryHeader(device));
}
export function contrastInk(color:string) {
  const linear=[1,3,5].map(i=>{
    const channel=parseInt(color.slice(i,i+2),16)/255;
    return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;
  });
  const luminance=.2126*linear[0]!+.7152*linear[1]!+.0722*linear[2]!;
  return luminance>.179?'#000000':'#ffffff';
}
