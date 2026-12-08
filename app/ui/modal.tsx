'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, description, children, onClose, pending }: { title: string; description: string; children: ReactNode; onClose: () => void; pending: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const bodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]') || []);
    focusable()[1]?.focus();
    const listener = (event: KeyboardEvent) => { if (event.key === 'Escape' && !pending) onClose(); if (event.key === 'Tab') { const elements = focusable(); const first = elements[0]; const last = elements[elements.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } } };
    document.addEventListener('keydown', listener);
    return () => { document.body.style.overflow = bodyOverflow; document.removeEventListener('keydown', listener); previous?.focus(); };
  }, [onClose, pending]);
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !pending) onClose(); }}><div ref={ref} className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description"><div className="modal-header"><div><span className="eyebrow">SEU ESPAÇO DE OFERTAS</span><h2 id="modal-title">{title}</h2><p id="modal-description">{description}</p></div><button className="icon-button" aria-label="Fechar janela" onClick={onClose} disabled={pending}><X size={20} /></button></div>{children}</div></div>;
}

