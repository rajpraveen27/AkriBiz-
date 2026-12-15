import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CalendarCheck2, ChevronRight, ClipboardCheck, Clock, IndianRupee, Mail, TrendingUp } from 'lucide-react';
import { openNotificationsPanel } from '../../components/layout/AppShell';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState, Ic } from '../../components/ui/Feedback';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';

function fmtRange(sStr: string, eStr: string): string {
  const s = new Date(`${sStr}T00:00:00Z`), e = new Date(`${eStr}T00:00:00Z`);
  const sd = s.getUTCDate(), sm = s.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const ed = e.getUTCDate(), em = e.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  return sStr === eStr ? `${sd} ${sm}` : sm === em ? `${sd}–${ed} ${sm}` : `${sd} ${sm}–${ed} ${em}`;
}

const QA = [
  ['Leave', '/employee/leave?apply=1', CalendarCheck2],
  ['Attend.', '/employee/attendance', Clock],
  ['Payslip', '/employee/payslips', IndianRupee],
  ['Ask HR', '/employee/inbox?tab=queries&ask=1', Mail],
] as const;

export const EmployeeHomePage: React.FC = () => {
  const { currentUser, store, unreadNotificationsCount } = useAuth();
  const navigate = useNavigate();
  const myLeaves = useMemo(() => (currentUser ? store.leaveRequests.filter((r) => r.userId === currentUser.id).slice(0, 3) : []), [store.leaveRequests, currentUser]);
  const latestAnn = useMemo(() => (currentUser && store.announcements.length ? store.announcements.find((a) => !a.readBy.includes(currentUser.id)) ?? store.announcements[0] : null), [store.announcements, currentUser]);
  if (!currentUser) return null;

  const isUnread = latestAnn !== null && !latestAnn.readBy.includes(currentUser.id);
  const myOnb = store.onboardingItems.filter((i) => i.userId === currentUser.id);
  const onbDone = myOnb.filter((i) => i.completed).length;

  return (
    <div className="sp5">
      <div className="bg-navy px-5 pb-6 pt-5 text-white sm:hidden">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="mb-2"><span className="inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white">Demo data</span></div>
            <h1 className="font-heading text-xl font-semibold text-white">Good morning, {currentUser.fullName}</h1>
            <p className="mt-0.5 text-sm text-white/80">Employee · {currentUser.branch} branch</p>
          </div>
          <button type="button" onClick={openNotificationsPanel} aria-label={`Open notifications (${unreadNotificationsCount} unread)`} className="flex h-12 min-w-[48px] items-center justify-center rounded-full bg-white px-3 font-heading text-base font-bold text-navy shadow-sm">
            <Ic i={Bell} c="mr-1 h-4 w-4 text-teal" /><span>{unreadNotificationsCount}</span>
          </button>
        </div>
      </div>

      <div className="hidden items-center justify-between gap-4 sm:flex">
        <div><h1 className="h-main">Good morning, {currentUser.fullName}</h1><p className="mt-0.5 sub">{currentUser.designation} · {currentUser.branch} branch ({currentUser.employeeId})</p></div>
        <DemoDataBadge />
      </div>

      <div className="sp5 px-4 sm:px-0">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
          <section aria-labelledby="leave-balances-heading" className="lg:col-span-6">
            <div className="fjb mb-2.5"><h2 id="leave-balances-heading" className="card-h">Leave balance (days)</h2><Link to="/employee/leave" className="text-xs font-semibold text-teal hover:underline">View history</Link></div>
            <div className="grid grid-cols-3 gap-3">
              {(['Casual', 'Sick', 'Earned'] as const).map((t) => (
                <Card key={t} padding="sm" className="text-center sm:p-4"><p className="meta font-medium">{t}</p><p className="mt-1 h-main">{currentUser.leaveBalances[t]}</p></Card>
              ))}
            </div>
          </section>

          <section aria-labelledby="quick-actions-heading" className="lg:col-span-6">
            <h2 id="quick-actions-heading" className="mb-2.5 card-h">Quick actions</h2>
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {QA.map(([label, to, Icon]) => (
                <button key={label} type="button" onClick={() => navigate(to)} className="qa-tile"><Ic i={Icon} c="h-6 w-6 text-teal" /><span className="text-xs font-medium text-ink">{label}</span></button>
              ))}
            </div>
          </section>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
          <section aria-labelledby="my-requests-heading" className="lg:col-span-7">
            <div className="fjb mb-2.5"><h2 id="my-requests-heading" className="card-h">My requests</h2><Link to="/employee/leave" className="text-xs font-semibold text-teal hover:underline">See all</Link></div>
            {myLeaves.length === 0 ? (
              <EmptyState title="No leave requests yet" description="Use the Leave quick action above to submit a leave request in under a minute." />
            ) : (
              <div className="space-y-2.5">
                {myLeaves.map((l) => (
                  <Link key={l.id} to="/employee/leave" className="block">
                    <Card padding="sm" className="fjb min-h-[68px] transition-colors hover:border-teal/50">
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">Leave · {fmtRange(l.startDate, l.endDate)}</p><p className="meta">{l.type} leave · {l.days} day{l.days === 1 ? '' : 's'}</p></div>
                      <StatusChip status={l.status} />
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="announcements-heading" className="space-y-4 lg:col-span-5">
            <div>
              <div className="fjb mb-2.5"><h2 id="announcements-heading" className="card-h">Announcements</h2><Link to="/employee/inbox" className="text-xs font-semibold text-teal hover:underline">Open Inbox</Link></div>
              {latestAnn ? (
                <Link to="/employee/inbox" className="block">
                  <Card padding="md" className="transition-colors hover:border-teal/50">
                    <div className="fjb">{isUnread ? <StatusChip status="NEW" /> : <span className="meta font-medium">Latest update</span>}<Ic i={ChevronRight} c="h-4 w-4 text-slate" /></div>
                    <p className="mt-2 text-sm font-semibold text-ink">{latestAnn.title}</p>
                    <p className="mt-1 line-clamp-2 meta">{latestAnn.body}</p>
                  </Card>
                </Link>
              ) : (
                <EmptyState title="No announcements" description="HR branch notices will appear here." />
              )}
            </div>
            {([
              ['/employee/performance', 'Annual review 2026–27', 'Step 1 of 3 · Self-assessment due 31 Mar', TrendingUp, 'bg-[#E6F4F1] text-teal'],
              ['/employee/onboarding', 'Onboarding checklist', `${onbDone} of ${myOnb.length || 5} tasks completed`, ClipboardCheck, 'bg-[#EEF3F8] text-navy'],
            ] as const).map(([to, title, desc, Icon, bg]) => (
              <Link key={to} to={to} className="block">
                <Card padding="sm" className="fjb min-h-[60px] border-[#DCE3EC] bg-[#FAFBFD] hover:border-teal/50">
                  <div className="flex items-center gap-3"><div className={`flex h-10 w-10 items-center justify-center rounded-lg ${bg}`}><Ic i={Icon} c="h-5 w-5" /></div><div><p className="text-sm font-semibold text-ink">{title}</p><p className="meta">{desc}</p></div></div>
                  <Ic i={ChevronRight} c="h-4 w-4 text-slate" />
                </Card>
              </Link>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
};
