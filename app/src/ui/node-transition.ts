import { useLayoutEffect, useRef, type RefObject } from 'react';
import { animate } from 'motion/react';
import type { Device } from '../domain/model';
import { physicalText, type PatchLayout } from '../domain/patch-layout';

const easing=[.22,.7,.25,1] as const;

export function useNodeTransition(node:RefObject<HTMLElement|null>,device:Device,layout:PatchLayout|undefined,suspended:boolean){
  const previous=useRef<{device:Device;layout?:PatchLayout}>(undefined);
  const stop=useRef<()=>void>(undefined);
  useLayoutEffect(()=>()=>stop.current?.(),[]);
  useLayoutEffect(()=>{
    const before=previous.current;
    previous.current={device,layout};
    if(suspended){stop.current?.();return;}
    const card=node.current,old=before?.layout;
    if(!card||!before||!old||!layout||before.device.projection?.scale!==device.projection?.scale)return;

    const dimensions=old.width!==layout.width||old.height!==layout.height;
    const structure=before.device.ports!==device.ports||before.device.projection?.mode!==device.projection?.mode||
      old.visible.size!==layout.visible.size;
    const identity=before.device.name!==device.name||before.device.code!==device.code;
    if(!structure&&!dimensions&&!identity)return;
    stop.current?.();

    const stage=card.closest('.canvas-stage')?.getBoundingClientRect(),rect=card.getBoundingClientRect();
    if(!stage||rect.right<stage.left||rect.left>stage.right||rect.bottom<stage.top||rect.top>stage.bottom)return;
    const layers=Array.from(card.querySelectorAll<HTMLElement>(
      structure||dimensions?'.patch-table,.patch-columns,.patch-summary,.patch-edge,.device-head-copy':'.device-head-copy',
    ));
    const effects=[animate(layers,{opacity:[.58,1]},{duration:.2,ease:easing})];
    const temporary:HTMLElement[]=[];
    card.dataset.nodeTransition='active';
    function addLayer(className:string){
      const layer=document.createElement('span');
      layer.className=className;
      layer.setAttribute('aria-hidden','true');
      card!.append(layer);
      temporary.push(layer);
      return layer;
    }

    // The content cues move while the live shell, port handles and cable anchors use the same final geometry.
    if(dimensions){
      const outline=addLayer('node-transition-outline');
      const sx=Math.max(.35,Math.min(1.35,old.width/layout.width));
      const sy=Math.max(.35,Math.min(1.35,old.height/layout.height));
      effects.push(animate(outline,{scaleX:[sx,1],scaleY:[sy,1],opacity:[.68,0]},{duration:.24,ease:easing}));
    }
    if(before.device.ports!==device.ports){
      const prior=new Map(before.device.ports.map(port=>[port.id,port]));
      let movingPorts=0;
      for(const port of device.ports){
        const from=old.anchors.get(port.id),to=layout.anchors.get(port.id);
        if(!from||!to||!old.visible.has(port.id)||!layout.visible.has(port.id)||
          prior.get(port.id)?.role===port.role||prior.get(port.id)?.side===port.side)continue;
        const label=addLayer('node-transition-port');
        label.dataset.direction=port.role;
        label.textContent=physicalText(port).name;
        label.style.left=Math.max(38,Math.min(layout.width-38,to.x+(port.side==='left'?52:-52)))+'px';
        label.style.top=to.y+'px';
        effects.push(animate(label,{x:[from.x-to.x+(port.side==='left'?-86:86),0],y:[from.y-to.y,0],opacity:[.35,1,0]},
          {duration:.26,ease:easing,times:[0,.48,1]}));
        if(++movingPorts===4)break;
      }
    }
    let cleaned=false;
    function clear(){
      if(cleaned)return;
      cleaned=true;
      effects.forEach(effect=>effect.stop());
      layers.forEach(layer=>layer.style.removeProperty('opacity'));
      temporary.forEach(layer=>layer.remove());
      delete card!.dataset.nodeTransition;
      if(stop.current===clear)stop.current=undefined;
    }
    stop.current=clear;
    void Promise.all(effects).then(clear,clear);
  },[device,layout,node,suspended]);
}
