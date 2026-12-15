import React, { useMemo, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState } from '../../components/ui/Feedback';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';

export const HrAttendancePage: React.FC = () => {
  const { store } = useAuth();
  const [filter, setFilter] = useState<'All' | 'Present' | 'Remote' | 'On Leave'>('All');
  const rows = useMemo(() => (filter === 'All' ? store.teamRoster : store.teamRoster.filter((r) => r.status === filter)), [store.teamRoster, filter]);

  return (
    <div className="space-y-6">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Team Attendance</h1>
          <p className="sub">Daily Noida branch attendance monitor synced from biometric & Navision logs (demo).</p>
        </div>
        <DemoDataBadge />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[['Present today (Noida)', '34 / 40', 'text-success'], ['Remote / Client site', '2', 'text-teal'], ['On approved leave', '4', 'text-[#784504]']].map(([l, v, c]) => (
          <Card key={l} padding="md"><p className="meta font-medium">{l}</p><p className={`mt-1 font-heading text-2xl font-semibold ${c}`}>{v}</p></Card>
        ))}
      </div>

      <Card padding="lg">
        <h2 className="mb-3 text-base font-semibold text-ink">Weekly attendance trend (Mon–Fri)</h2>
        <div className="flex h-40 items-end justify-between gap-4 rounded-lg bg-cloud px-6 pb-3 pt-6">
          {store.weeklyTeamAttendance.map((bar) => (
            <div key={bar.day} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs font-semibold text-navy">{bar.present}/{bar.total}</span>
              <div className="flex h-24 w-full max-w-[44px] items-end rounded-md bg-white p-0.5"><div className="w-full rounded-sm bg-teal" style={{ height: `${Math.round((bar.present / bar.total) * 100)}%` }} /></div>
              <span className="meta font-medium">{bar.day}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-ink">Today&apos;s branch roster (sample)</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Present', 'Remote', 'On Leave'] as const).map((tab) => (
              <button key={tab} type="button" onClick={() => setFilter(tab)} className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold ${filter === tab ? 'pill-active' : 'pill-idle'}`}>{tab}</button>
            ))}
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No matching employees" description="Try another status filter." />
        ) : (
          <Card padding="none" className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-cloud text-xs font-semibold text-slate">
                  {['Employee', 'Department', 'Check-in', 'Location', 'Status'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3"><p className="font-semibold text-ink">{row.employeeName}</p><p className="meta">{row.employeeId}</p></td>
                    <td className="px-4 py-3 text-slate">{row.department}</td>
                    <td className="px-4 py-3 text-ink">{row.checkIn}</td>
                    <td className="px-4 py-3 text-slate">{row.location}</td>
                    <td className="px-4 py-3"><StatusChip status={row.status === 'Present' ? 'Approved' : row.status === 'Remote' ? 'Replied' : 'Pending'} label={row.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>
    </div>
  );
};
