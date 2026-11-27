import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, ArrowRight, AudioLines, Cable, Camera, CircuitBoard, GitFork, Grid2X2, Monitor, Network, Radio, Server, SwitchCamera, Tv, Workflow, X } from 'lucide-react';

export function EquipmentIcon({ category, size = 17 }: { category: string; size?: number }) {
  const icons = { camera: Camera, switcher: Workflow, display: Monitor, television: Tv, recorder: Server, computer: Monitor, converter: ArrowRight, bidirectional: ArrowLeftRight, transmitter: Radio, receiver: Cable, router: Grid2X2, 'capture card': CircuitBoard, distribution: GitFork, audio: AudioLines, network: Network, sync: Radio, control: SwitchCamera };
  const Icon = icons[category.toLowerCase() as keyof typeof icons] ?? Server;
  return <Icon size={size} strokeWidth={1.65} aria-hidden="true" />;
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropStart=useRef(false);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return <dialog ref={ref} className="modal" aria-label={title} onCancel={event => { event.preventDefault(); close(); }}
    onPointerDown={event=>{backdropStart.current=event.button===0&&event.target===event.currentTarget;}}
    onPointerCancel={()=>{backdropStart.current=false;}}
    onClick={event=>{
      const dismiss=backdropStart.current&&event.target===event.currentTarget;
      backdropStart.current=false;
      if(dismiss)close();
    }}>
    <div className="modal-inner">
      <header className="panel-heading"><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={close}><X size={18}/></button></header>
      {children}
    </div>
  </dialog>;
}

export function Popover({ label, button, children, alignment = 'left' }: {
  label: string; button: ReactNode; children: (close: () => void) => ReactNode; alignment?: 'left' | 'right';
}) {
  const [open, setOpen] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !area.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);
  return <div className="popover-area" ref={area}
    onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(false); }}
    onKeyDown={event => { if (event.key === 'Escape' && open) { event.stopPropagation(); close(); } }}>
    <button className="button tool" type="button" title={label} aria-label={label} aria-expanded={open} ref={trigger}
      onClick={() => setOpen(value => !value)}>{button}</button>
    {open && <div className={'popover ' + alignment} aria-label={label}>{children(() => close())}</div>}
  </div>;
}
