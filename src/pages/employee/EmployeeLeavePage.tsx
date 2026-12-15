import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarPlus, Info } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, F, Ic, InlineAlert, PH } from '../../components/ui/Feedback';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { calculateLeaveDays, hrService } from '../../services/hrService';
import { LeaveStatus, LeaveType } from '../../types/hr';

const TYPES: LeaveType[] = ['Casual', 'Sick', 'Earned'];

export const EmployeeLeavePage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [sp, setSp] = useSearchParams();
  const [showForm, setShowForm] = useState(sp.get('apply') === '1');
  const [type, setType] = useState<LeaveType>('Casual');
  const [startDate, setStartDate] = useState('2026-12-29');
  const [endDate, setEndDate] = useState('2026-12-30');
  const [halfDay, setHalfDay] = useState(false);
  const [session, setSession] = useState<'First half' | 'Second half'>('First half');
  const [reason, setReason] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | LeaveStatus>('All');

  useEffect(() => { if (sp.get('apply') === '1') setShowForm(true); }, [sp]);

  const myLeaves = useMemo(() => (currentUser ? store.leaveRequests.filter((r) => r.userId === currentUser.id) : []), [store.leaveRequests, currentUser]);
  const filtered = useMemo(() => (filter === 'All' ? myLeaves : myLeaves.filter((r) => r.status === filter)), [myLeaves, filter]);
  if (!currentUser) return null;

  const endEff = halfDay ? startDate : endDate;
  const reqDays = calculateLeaveDays(startDate, endEff, halfDay);
  const pendSame = myLeaves.filter((r) => r.status === 'Pending' && r.type === type).reduce((s, r) => s + r.days, 0);
  const curBal = currentUser.leaveBalances[type];
  const uncomm = Math.max(0, Number((curBal - pendSame).toFixed(1)));
  const insuff = reqDays > uncomm;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(null); setOkMsg(null);
    const res = hrService.applyLeave(currentUser.id, { type, startDate, endDate: endEff, halfDay, halfDaySession: halfDay ? session : undefined, reason });
    if (!res.ok || !res.data) return setFormErr(res.error ?? 'Could not submit leave request.');
    setReason(''); setHalfDay(false); setShowForm(false); setSp({});
    setOkMsg(`Submitted ${res.data.days} day(s) of ${res.data.type} leave. Rohit Sharma (HR Manager) has been notified.`);
  };

  return (
    <div className="sp5">
      <PH
        title="Leave"
        sub="Balances sync with Navision (demo). Apply or track your leave status."
        right={<Button variant={showForm ? 'secondary' : 'primary'} onClick={() => { setShowForm((s) => !s); setFormErr(null); }}><Ic i={CalendarPlus} /><span>{showForm ? 'Close form' : 'Apply for leave'}</span></Button>}
      />
      {okMsg && <InlineAlert tone="success" title="Leave request sent">{okMsg}</InlineAlert>}

      <div className="grid grid-cols-3 gap-3">
        {TYPES.map((t) => {
          const pend = myLeaves.filter((r) => r.status === 'Pending' && r.type === t).reduce((s, r) => s + r.days, 0);
          return (
            <Card key={t} padding="sm" className="sm:p-4">
              <p className="meta font-medium">{t} leave</p>
              <p className="mt-1 h-main">{currentUser.leaveBalances[t]} <span className="font-sans text-xs font-normal text-slate">days</span></p>
              {pend > 0 && <p className="mt-0.5 text-[11px] font-medium text-[#784504]">{pend} pending</p>}
            </Card>
          );
        })}
      </div>

      {showForm && (
        <Card padding="lg">
          <h2 className="h-lg">Apply for leave</h2>
          <p className="mt-1 sub">Check your remaining balance below before submitting. Overlapping dates are blocked.</p>
          <form onSubmit={onSubmit} className="mt-4 space-y-4" noValidate>
            {formErr && <InlineAlert tone="error" title="Cannot submit request">{formErr}</InlineAlert>}
            <div className="g2">
              <F id="leave-type" label="Leave type">
                <select id="leave-type" value={type} onChange={(e) => setType(e.target.value as LeaveType)} className="fi">
                  {TYPES.map((t) => <option key={t} value={t}>{t} ({currentUser.leaveBalances[t]} days balance)</option>)}
                </select>
              </F>
              <div className="flex items-end">
                <label className="flex min-h-[48px] w-full cursor-pointer items-center gap-3 rounded-lg border border-[#CBD5E1] bg-cloud px-3.5">
                  <input type="checkbox" checked={halfDay} onChange={(e) => { const c = e.target.checked; setHalfDay(c); if (c && startDate) setEndDate(startDate); }} className="fc" />
                  <span className="text-sm font-medium text-ink">Half day request (0.5 day)</span>
                </label>
              </div>
            </div>

            <div className="g2">
              <F id="leave-start" label={halfDay ? 'Leave date' : 'Start date'}><input id="leave-start" type="date" value={startDate} onChange={(e) => { const n = e.target.value; setStartDate(n); if (halfDay || endDate < n) setEndDate(n); }} className="fi" /></F>
              {halfDay ? (
                <F id="half-day-session" label="Session"><select id="half-day-session" value={session} onChange={(e) => setSession(e.target.value as 'First half' | 'Second half')} className="fi"><option value="First half">First half (Morning)</option><option value="Second half">Second half (Afternoon)</option></select></F>
              ) : (
                <F id="leave-end" label="End date"><input id="leave-end" type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="fi" /></F>
              )}
            </div>

            <div className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${insuff ? 'border-[#C62F2F]/35 bg-[#FDECEC] text-[#8F1D1D]' : 'border-[#0B7A6B]/30 bg-[#E6F4F1] text-[#085E52]'}`}>
              <Ic i={Info} c="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Duration: {reqDays} day{reqDays === 1 ? '' : 's'} ({type})</p>
                <p className="text-xs">Balance: {curBal} days{pendSame > 0 ? ` · ${pendSame} pending approval` : ''} · Available to book: <strong>{uncomm} days</strong></p>
              </div>
            </div>

            <F id="leave-reason" label="Reason"><textarea id="leave-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Brief reason for your manager (minimum 5 characters)" className="ft p-3.5" /></F>
            <div className="f-end"><Button variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" variant="primary" disabled={reqDays <= 0}>Submit leave request</Button></div>
          </form>
        </Card>
      )}

      <section aria-labelledby="leave-history-heading" className="space-y-3">
        <div className="fjb flex-wrap">
          <h2 id="leave-history-heading" className="card-h">Leave history</h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter leave history">
            {(['All', 'Pending', 'Approved', 'Returned', 'Rejected'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setFilter(t)} className={`min-h-[40px] rounded-full px-3 text-xs font-semibold transition-colors ${filter === t ? 'bg-navy text-white' : 'pill-idle'}`}>{t}</button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState title="No matching leave requests" description="No leave requests match this status filter." />
        ) : filtered.map((l) => (
          <Card key={l.id} padding="md">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="text-sm font-semibold text-ink">{l.type} leave · {l.startDate}{l.startDate !== l.endDate ? ` to ${l.endDate}` : ''}</p><p className="mt-0.5 meta">{l.days} day{l.days === 1 ? '' : 's'}{l.halfDay && l.halfDaySession ? ` (${l.halfDaySession})` : ''}</p></div>
              <StatusChip status={l.status} />
            </div>
            <p className="mt-2.5 text-sm text-ink">{l.reason}</p>
            {l.reviewerNote && <p className="mt-2 rounded-lg bg-cloud px-3 py-2 meta"><strong className="text-ink">{l.reviewedBy ?? 'HR Manager'} note:</strong> {l.reviewerNote}</p>}
            {l.status === 'Returned' && (
              <div className="mt-3"><Button variant="secondary" compact onClick={() => { setType(l.type); setStartDate(l.startDate); setEndDate(l.endDate); setHalfDay(l.halfDay); if (l.halfDaySession) setSession(l.halfDaySession); setReason(l.reason); setFormErr(null); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit & resubmit</Button></div>
            )}
          </Card>
        ))}
      </section>
    </div>
  );
};
