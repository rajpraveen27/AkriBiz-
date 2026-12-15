import React from 'react';
import { CheckCircle2, Clock, Info, Lock, Pin, RotateCcw, XCircle } from 'lucide-react';

export type ChipTone = 'Approved' | 'Pending' | 'Rejected' | 'Returned' | 'Awaiting HR' | 'Replied' | 'Resolved' | 'NEW' | 'PINNED' | 'active' | 'pending' | 'rejected' | 'locked';

const OK = 'bg-[#E6F4EC] text-[#1E7B45] border-[#1E7B45]/25';
const WARN = 'bg-[#FEF3C7] text-[#784504] border-[#F2A93B]/50';
const ERR = 'bg-[#FDECEC] text-[#C62F2F] border-[#C62F2F]/25';
const INFO = 'bg-[#E6F4F1] text-[#0B7A6B] border-[#0B7A6B]/25';
const RET = 'bg-[#EAF0F7] text-[#1F3A5F] border-[#1F3A5F]/25';

const TONE_MAP: Record<ChipTone, [string, string, typeof CheckCircle2 | null]> = {
  Approved: [OK, 'Approved', CheckCircle2],
  Pending: [WARN, 'Pending', Clock],
  Rejected: [ERR, 'Rejected', XCircle],
  Returned: [RET, 'Returned', RotateCcw],
  'Awaiting HR': [WARN, 'Awaiting HR', Clock],
  Replied: [INFO, 'Replied', Info],
  Resolved: [OK, 'Resolved', CheckCircle2],
  NEW: [WARN, 'NEW', null],
  PINNED: [INFO, 'PINNED', Pin],
  active: [OK, 'Active', CheckCircle2],
  pending: [WARN, 'Pending approval', Clock],
  rejected: [ERR, 'Rejected', XCircle],
  locked: [ERR, 'Locked', Lock],
};

export const StatusChip: React.FC<{ status: ChipTone; label?: string }> = ({ status, label }) => {
  const [cls, defLabel, Icon] = TONE_MAP[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none ${cls}`}>
      {Icon && <Icon className={status === 'PINNED' ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" strokeWidth={2} />}
      <span>{label ?? defLabel}</span>
    </span>
  );
};
