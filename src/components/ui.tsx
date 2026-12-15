import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { ArrowUpRight, Check, ChevronRight, Info, X } from 'lucide-react';

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function SectionCard({ title, description, icon, extra, children, className = '' }: { title: string; description?: string; icon?: ReactNode; extra?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}><div className="card-heading"><div className="card-heading-left">{icon && <span className="card-icon">{icon}</span>}<div><h2>{title}</h2>{description && <p>{description}</p>}</div></div>{extra}</div>{children}</section>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <header className="page-heading"><div><div className="eyebrow"><span />{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</header>;
}

export function Notice({ children, tone = 'green' }: { children: ReactNode; tone?: 'green' | 'amber' }) {
  return <div className={`notice ${tone}`}><Info size={16} /><div>{children}</div></div>;
}

export function NextStep({ label, onClick }: { label: string; onClick: () => void }) {
  return <div className="next-step"><span>每一步，都让你的价值更清晰。</span><button className="btn primary" onClick={onClick}>{label}<ChevronRight size={16} /></button></div>;
}

export function BulletList({ items, checked = false }: { items: string[]; checked?: boolean }) {
  return <ul className={`bullet-list ${checked ? 'checked' : ''}`}>{items.map((item, i) => <li key={`${i}-${item}`}>{checked ? <Check size={15} /> : <span className="list-dot" />}<span>{item}</span></li>)}</ul>;
}

export function Modal({ title, children, onClose, actions }: { title: string; children: ReactNode; onClose: () => void; actions?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const elements = () => el?.querySelectorAll<HTMLElement>('button, textarea, input, [tabindex="0"]');
    elements()?.[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      const all = elements();
      if (!all?.length) return;
      const first = all[0], last = all[all.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [onClose]);
  return <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div className="modal" ref={ref} role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="modal-header"><h2 id="dialog-title">{title}</h2><button className="icon-btn" onClick={onClose} aria-label="关闭弹窗"><X size={20} /></button></div><div className="modal-body">{children}</div>{actions && <div className="modal-actions">{actions}</div>}</div></div>;
}

export function SmallLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button className="text-link" onClick={onClick}>{children}<ArrowUpRight size={13} /></button>;
}
