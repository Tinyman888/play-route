import { useLayoutEffect, useRef, type ReactNode } from 'react';

export function EditorMenu({x,y,close,children}:{x:number;y:number;close:()=>void;children:ReactNode}){
  const box=useRef<HTMLDivElement>(null);
  const buttons=()=>Array.from(box.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]);
  useLayoutEffect(()=>{
    const menu=box.current!;
    const fit=()=>{
      menu.style.left=Math.max(4,Math.min(x,innerWidth-menu.offsetWidth-4))+'px';
      menu.style.top=Math.max(4,Math.min(y,innerHeight-menu.offsetHeight-4))+'px';
    };
    fit();
    buttons()[0]?.focus({preventScroll:true});
    window.addEventListener('resize',fit);
    return ()=>window.removeEventListener('resize',fit);
  },[x,y]);
  return <><div className="context-dismiss" onPointerDown={close} onContextMenu={event=>{event.preventDefault();close();}}/>
    <div ref={box} className="editor-context" role="group" aria-label="Context actions" onKeyDown={event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return;}
      const list=buttons(),i=list.indexOf(document.activeElement as HTMLButtonElement);
      if(!list.length||!['ArrowDown','ArrowUp','Home','End','Tab'].includes(event.key))return;
      event.preventDefault();
      const next=event.key==='Home'?0:event.key==='End'?list.length-1:(i+list.length+(event.key==='ArrowUp'||event.shiftKey?-1:1))%list.length;
      list[next]?.focus();
    }}>{children}</div></>;
}
