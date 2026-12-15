import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MapPin, Megaphone, RotateCcw, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState, F, Ic, InlineAlert, PH } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { LeaveRequest } from '../../types/hr';

export const HrDashboardPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [branch, setBranch] = useState('Noida branch');
  const [fb, setFb] = useState<string | null>(null);
  const [target, setTarget] = useState<{ leave: LeaveRequest; mode: 'Rejected' | 'Returned' } | null>(null);
  const [note, setNote] = useState('');
  const [noteErr, setNoteErr] = useState<string | null>(null);
  const [annOpen, setAnnOpen] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPinned, setAnnPinned] = useState(false);
  const [annErr, setAnnErr] = useState<string | null>(null);

  const pending = useMemo(() => store.leaveRequests.filter((l) => l.status === 'Pending'), [store.leaveRequests]);
  const openQ = useMemo(() => store.queries.filter((q) => q.status === 'Awaiting HR').length, [store.queries]);
  const revDue = useMemo(() => store.performanceReviews.filter((r) => r.step !== 'Completed' && r.step !== 'Final').length + 10, [store.performanceReviews]);
  if (!currentUser) return null;

  const kpis = [
    ['/hr/approvals', 'Pending leave requests', pending.length],
    ['/hr/attendance', 'Present today', '34 / 40'],
    ['/hr/announcements', 'Open HR queries', openQ],
    ['/hr/performance', 'Reviews due', revDue],
  ] as const;

  const quickApprove = (l: LeaveRequest) => {
    if (hrService.decideLeave(currentUser.id, l.id, 'Approved').ok) setFb(`Approved ${l.employeeName}'s ${l.type} leave (${l.days}d).`);
  };
  const confirmDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setNoteErr(null);
    const res = hrService.decideLeave(currentUser.id, target.leave.id, target.mode, note);
    if (!res.ok) return setNoteErr(res.error ?? 'Note is required.');
    setFb(`${target.mode} ${target.leave.employeeName}'s leave request.`);
    setTarget(null); setNote('');
  };
  const publishAnn = (e: React.FormEvent) => {
    e.preventDefault(); setAnnErr(null);
    const res = hrService.publishAnnouncement(currentUser.id, { title: annTitle, body: annBody, pinned: annPinned, branch: 'Noida' });
    if (!res.ok) return setAnnErr(res.error ?? 'Could not publish.');
    setAnnTitle(''); setAnnBody(''); setAnnPinned(false); setAnnOpen(false);
    setFb('Announcement published to Noida branch employees.');
  };

  return (
    <div className="sp6">
      <PH
        title="HR Dashboard"
        sub="Overview of approvals, branch attendance, HR queries, and review cycle"
        right={(
          <div className="fw gap-2.5">
            <DemoDataBadge compact />
            <label htmlFor="hr-branch-select" className="sr-only">Select branch</label>
            <div className="relative flex items-center">
              <Ic i={MapPin} c="pointer-events-none absolute left-3 h-4 w-4 text-teal" />
              <select id="hr-branch-select" value={branch} onChange={(e) => setBranch(e.target.value)} className="min-h-[44px] rounded-lg border border-[#DCE3EC] bg-white pl-9 pr-4 text-sm font-medium text-ink focus:border-teal focus:outline-none">
                <option value="Noida branch">Noida branch</option>
                <option value="All branches (Pilot)">Noida pilot (40 staff)</option>
              </select>
            </div>
          </div>
        )}
      />

      {fb && <InlineAlert tone="success">{fb}</InlineAlert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([to, label, value]) => (
          <Link key={label} to={to} className="block"><Card padding="md" className="transition-colors hover:border-teal/50"><p className="meta font-medium">{label}</p><p className="mt-2 h-main">{value}</p></Card></Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card padding="lg" className="lg:col-span-7">
          <div className="fjb mb-4">
            <h2 className="h-lg">Pending leave requests</h2>
            <Link to="/hr/approvals" className="inline-flex items-center gap-1 text-sm font-semibold text-teal hover:underline"><span>View all {pending.length} requests</span><Ic i={ArrowRight} /></Link>
          </div>
          {pending.length === 0 ? (
            <EmptyState title="No pending requests" description="All submitted leave requests have been reviewed." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left text-sm">
                <thead><tr className="border-b border-[#E2E8F0] text-xs font-semibold text-slate"><th className="pb-2.5 pr-3">Employee</th><th className="pb-2.5 pr-3">Type</th><th className="pb-2.5 pr-3">Dates</th><th className="pb-2.5 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-[#EEF2F7]">
                  {pending.slice(0, 4).map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 pr-3 font-medium text-ink">{l.employeeName}</td>
                      <td className="py-3 pr-3 text-slate">{l.type}</td>
                      <td className="py-3 pr-3 text-slate">{l.startDate}{l.days > 1 ? ` (${l.days}d)` : ''}</td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="teal" compact onClick={() => quickApprove(l)}><Ic i={Check} /><span>Approve</span></Button>
                          <Button variant="secondary" compact onClick={() => { setNoteErr(null); setNote(''); setTarget({ leave: l, mode: 'Rejected' }); }}><Ic i={X} c="h-4 w-4 text-danger" /><span>Reject</span></Button>
                          <Button variant="ghost" compact aria-label={`Return ${l.employeeName}'s request`} title="Return for revision" onClick={() => { setNoteErr(null); setNote(''); setTarget({ leave: l, mode: 'Returned' }); }}><Ic i={RotateCcw} c="h-4 w-4 text-navy" /><span className="sr-only">Return</span></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="sp6 lg:col-span-5">
          <Card padding="lg">
            <div className="fjb mb-4"><h2 className="h-lg">Attendance · this week</h2><Link to="/hr/attendance" className="text-xs font-semibold text-teal hover:underline">Details</Link></div>
            <div className="flex h-40 items-end justify-between gap-3 rounded-lg bg-cloud px-4 pb-3 pt-6" role="img" aria-label="Weekly attendance bar chart Monday to Friday out of 40 employees">
              {store.weeklyTeamAttendance.map((bar) => {
                const pct = Math.round((bar.present / bar.total) * 100);
                return (
                  <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-semibold text-navy">{bar.present}</span>
                    <div className="flex h-24 w-full max-w-[36px] items-end rounded-md bg-white p-0.5"><div className="w-full rounded-sm bg-teal transition-all" style={{ height: `${pct}%` }} title={`${bar.day}: ${bar.present}/${bar.total} (${pct}%)`} /></div>
                    <span className="meta font-medium">{bar.day}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="fjb"><h2 className="h-lg">Announcements</h2><Link to="/hr/announcements" className="text-xs font-semibold text-teal hover:underline">Manage & queries</Link></div>
            <Button variant="teal" fullWidth onClick={() => { setAnnErr(null); setAnnOpen(true); }}><Ic i={Megaphone} /><span>+ New announcement</span></Button>
            <ul className="space-y-2 border-t border-[#EEF2F7] pt-3 text-sm">
              {store.announcements.slice(0, 3).map((a) => (
                <li key={a.id} className="fjb text-ink"><span className="truncate">• {a.title}</span><span className="shrink-0 meta">{new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Modal open={target !== null} title={target?.mode === 'Rejected' ? 'Reject leave request' : 'Return leave request'} onClose={() => setTarget(null)}>
        {target && (
          <form onSubmit={confirmDecision} className="space-y-4">
            <p className="sub">Provide guidance for <strong>{target.leave.employeeName}</strong> regarding {target.leave.type} leave ({target.leave.startDate}).</p>
            {noteErr && <InlineAlert tone="error">{noteErr}</InlineAlert>}
            <F id="hr-dash-note" label={target.mode === 'Rejected' ? 'Rejection reason (required)' : 'Return note (required)'}><textarea id="hr-dash-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="ft" /></F>
            <div className="f-end"><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button type="submit" variant={target.mode === 'Rejected' ? 'danger' : 'primary'}>{target.mode === 'Rejected' ? 'Confirm reject' : 'Confirm return'}</Button></div>
          </form>
        )}
      </Modal>

      <Modal open={annOpen} title="Publish branch announcement" onClose={() => setAnnOpen(false)}>
        <form onSubmit={publishAnn} className="space-y-4">
          {annErr && <InlineAlert tone="error">{annErr}</InlineAlert>}
          <F id="dash-ann-title" label="Title"><input id="dash-ann-title" type="text" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="e.g. Year-end biometric reminder" className="fi" /></F>
          <F id="dash-ann-body" label="Message"><textarea id="dash-ann-body" rows={4} value={annBody} onChange={(e) => setAnnBody(e.target.value)} className="ft" /></F>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-ink"><input type="checkbox" checked={annPinned} onChange={(e) => setAnnPinned(e.target.checked)} className="fc" /><span>Pin to top of Employee Inbox</span></label>
          <div className="f-end"><Button variant="secondary" onClick={() => setAnnOpen(false)}>Cancel</Button><Button type="submit" variant="teal">Publish announcement</Button></div>
        </form>
      </Modal>
    </div>
  );
};
