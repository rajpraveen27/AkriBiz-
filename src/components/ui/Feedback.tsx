import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, Database, Inbox as InboxIcon, Info } from 'lucide-react';

export const Ic: React.FC<{ i: LucideIcon; c?: string }> = ({ i: I, c = 'h-4 w-4' }) => <I className={c} strokeWidth={2} aria-hidden="true" />;

export const PH: React.FC<{ title: string; sub: string; right?: React.ReactNode }> = ({ title, sub, right }) => (
  <div className="pg-head">
    <div><h1 className="h-main">{title}</h1><p className="sub">{sub}</p></div>
    {right}
  </div>
);

export const F: React.FC<{ id: string; label: string; help?: string; children: React.ReactNode }> = ({ id, label, help, children }) => (
  <div>
    <label htmlFor={id} className="fl">{label}</label>
    {children}
    {help && <p id={`${id}-help`} className="mt-1 meta">{help}</p>}
  </div>
);

export const DemoDataBadge: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <span className="nav-badge" title="Prototype using simulated local data. Dynamics NAV remains master record.">
    <Ic i={Database} c="h-3.5 w-3.5 text-teal" />
    <span>{compact ? 'Demo data' : 'Demo data · NAV master'}</span>
  </span>
);

const TONE_CLS = {
  error: 'border-[#C62F2F]/30 bg-[#FDECEC] text-[#8F1D1D]',
  success: 'border-[#1E7B45]/30 bg-[#E6F4EC] text-[#145831]',
  warning: 'border-[#F2A93B]/60 bg-[#FEF6E6] text-[#6B3E03]',
  info: 'border-[#0B7A6B]/30 bg-[#E6F4F1] text-[#085E52]',
};

export const InlineAlert: React.FC<{ tone: 'error' | 'success' | 'warning' | 'info'; title?: string; children: React.ReactNode }> = ({ tone, title, children }) => {
  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm leading-snug ${TONE_CLS[tone]}`}>
      <Ic i={Icon} c="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">{title && <p className="font-semibold">{title}</p>}<div>{children}</div></div>
    </div>
  );
};

export const EmptyState: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-cloud text-slate"><Ic i={InboxIcon} c="h-6 w-6" /></div>
    <h3 className="card-h">{title}</h3>
    <p className="mt-1 max-w-sm sub">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SkeletonCard: React.FC = () => (
  <div className="animate-pulse rounded-card border border-[#DCE3EC] bg-white p-4" aria-hidden="true">
    <div className="h-4 w-1/3 rounded bg-[#E5EAF1]" />
    <div className="mt-3 h-3 w-2/3 rounded bg-[#EEF2F7]" />
    <div className="mt-2 h-3 w-1/2 rounded bg-[#EEF2F7]" />
  </div>
);
