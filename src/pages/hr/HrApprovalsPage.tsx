import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, RotateCcw, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { LeaveRequest, LeaveStatus } from '../../types/hr';

export const HrApprovalsPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<'Pending' | 'All' | LeaveStatus>('Pending');
  const [fb, setFb] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [target, setTarget] = useState<{ leave: LeaveRequest; mode: 'Rejected' | 'Returned' } | null>(null);
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const q = (searchParams.get('q') ?? '').trim().toLowerCase();
  const filtered = useMemo(() => store.leaveRequests.filter((r) => (filter === 'All' || r.status === filter) && (!q || `${r.employeeName} ${r.employeeId} ${r.type}`.toLowerCase().includes(q))), [store.leaveRequests, filter, q]);
  if (!currentUser) return null;

  const approve = (l: LeaveRequest) => {
    const res = hrService.decideLeave(currentUser.id, l.id, 'Approved');
    setFb(res.ok ? { tone: 'success', text: `Approved ${l.employeeName}'s ${l.type} leave (${l.days} day(s)). Notification sent.` } : { tone: 'error', text: res.error ?? 'Could not approve request.' });
  };
  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setErr(null);
    const res = hrService.decideLeave(currentUser.id, target.leave.id, target.mode, note);
    if (!res.ok) return setErr(res.error ?? 'Please enter a note.');
    setFb({ tone: 'success', text: `${target.mode} ${target.leave.employeeName}'s leave request. Employee notified.` });
    setTarget(null); setNote('');
  };

  return (
    <div className="space-y-5">
      <div><h1 className="h-main">Leave approvals</h1><p className="sub">Approve in one click, or Reject / Return with a clear note for the employee.</p></div>
      {fb && <InlineAlert tone={fb.tone}>{fb.text}</InlineAlert>}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter leave requests">
        {(['Pending', 'Approved', 'Returned', 'Rejected', 'All'] as const).map((t) => (
          <button key={t} type="button" onClick={() => setFilter(t)} className={`pill-tab ${filter === t ? 'pill-active' : 'pill-idle'}`}>{t}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No pending requests" description="You are all caught up on leave requests for this filter." />
      ) : filtered.map((l) => (
        <Card key={l.id} padding="md">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-ink">{l.employeeName}</p>
                <span className="meta">{l.employeeId} · {l.branch}</span>
                <StatusChip status={l.status} />
              </div>
              <p className="text-sm font-medium text-navy">{l.type} leave · {l.startDate}{l.startDate !== l.endDate ? ` to ${l.endDate}` : ''} ({l.days} day{l.days === 1 ? '' : 's'})</p>
              <p className="sub">{l.reason}</p>
              {l.reviewerNote && <p className="meta"><strong className="text-ink">Note:</strong> {l.reviewerNote}</p>}
            </div>
            {l.status === 'Pending' && (
              <div className="flex flex-wrap gap-2">
                <Button variant="teal" compact onClick={() => approve(l)}><Ic i={Check} /><span>Approve</span></Button>
                <Button variant="secondary" compact onClick={() => { setErr(null); setNote(''); setTarget({ leave: l, mode: 'Rejected' }); }}><Ic i={X} c="h-4 w-4 text-danger" /><span>Reject</span></Button>
                <Button variant="secondary" compact onClick={() => { setErr(null); setNote(''); setTarget({ leave: l, mode: 'Returned' }); }}><Ic i={RotateCcw} c="h-4 w-4 text-navy" /><span>Return</span></Button>
              </div>
            )}
          </div>
        </Card>
      ))}

      <Modal open={target !== null} title={target?.mode === 'Rejected' ? 'Reject leave request' : 'Return leave request'} onClose={() => setTarget(null)}>
        {target && (
          <form onSubmit={confirm} className="space-y-4">
            <p className="sub">{target.mode === 'Rejected' ? `Provide a reason for rejecting ${target.leave.employeeName}'s ${target.leave.type} leave.` : `Explain what ${target.leave.employeeName} should update before resubmitting.`}</p>
            {err && <InlineAlert tone="error">{err}</InlineAlert>}
            <div><label htmlFor="hr-decision-note" className="fl">{target.mode === 'Rejected' ? 'Rejection reason (required)' : 'Return note (required)'}</label><textarea id="hr-decision-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Enter clear guidance for the employee..." className="ft" /></div>
            <div className="f-end"><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button type="submit" variant={target.mode === 'Rejected' ? 'danger' : 'primary'}>{target.mode === 'Rejected' ? 'Confirm reject' : 'Confirm return'}</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
};
