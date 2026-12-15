import React, { useMemo, useState } from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState, Ic } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { AttendanceDay, AttendanceStatus } from '../../types/hr';

const MONTHS = [
  { code: '2026-12', label: 'December 2026', year: 2026, monthIndex: 11, days: 31 },
  { code: '2026-11', label: 'November 2026', year: 2026, monthIndex: 10, days: 30 },
];

const ST: Record<AttendanceStatus, [string, string, string, string]> = {
  Present: ['bg-[#E6F4EC] text-[#1E7B45]', 'border-[#1E7B45]/25 bg-[#F2FAF5] text-[#1E7B45]', 'Present', 'P'],
  Remote: ['bg-[#E6F4F1] text-[#0B7A6B]', 'border-[#0B7A6B]/25 bg-[#EFF9F7] text-[#0B7A6B]', 'Remote / Client', 'WFH'],
  Leave: ['bg-[#FEF3C7] text-[#784504]', 'border-[#F2A93B]/50 bg-[#FEF8E7] text-[#784504]', 'Leave', 'L'],
  Holiday: ['bg-[#EEF3F8] text-navy', 'border-navy/25 bg-[#EEF3F8] text-navy', 'Holiday', 'H'],
  Weekend: ['bg-cloud text-slate', 'border-[#E2E8F0] bg-cloud text-slate', 'Weekend', ''],
};

export const EmployeeAttendancePage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [mCode, setMCode] = useState('2026-12');
  const [selDate, setSelDate] = useState('2026-12-15');

  const mCfg = MONTHS.find((m) => m.code === mCode) ?? MONTHS[0];
  const userAtt = useMemo(() => (currentUser ? (store.attendanceByUser[currentUser.id]?.length ? store.attendanceByUser[currentUser.id] : store.attendanceByUser['usr-sagun'] ?? []) : []), [store.attendanceByUser, currentUser]);
  const map = useMemo(() => new Map<string, AttendanceDay>(userAtt.filter((d) => d.date.startsWith(mCfg.code)).map((d) => [d.date, d])), [userAtt, mCfg.code]);
  const stats = useMemo(() => {
    const vals = Array.from(map.values());
    const cnt = (s: AttendanceStatus) => vals.filter((v) => v.status === s).length;
    return [['Present (office)', cnt('Present'), 'text-success'], ['Remote / Client', cnt('Remote'), 'text-teal'], ['Approved leave', cnt('Leave'), 'text-[#784504]'], ['Branch holidays', cnt('Holiday'), 'text-navy']] as const;
  }, [map]);

  if (!currentUser) return null;

  const lead = (new Date(Date.UTC(mCfg.year, mCfg.monthIndex, 1)).getUTCDay() + 6) % 7;
  const cells = Array.from({ length: mCfg.days }, (_, i) => {
    const dStr = `${mCfg.code}-${String(i + 1).padStart(2, '0')}`;
    return { dNum: i + 1, dStr, rec: map.get(dStr) };
  });
  const active = map.get(selDate);

  return (
    <div className="space-y-5">
      <div className="fjb flex-wrap gap-3">
        <div><h1 className="h-main">Attendance</h1><p className="sub">Monthly biometric & remote check-ins synced from Navision (demo).</p></div>
        <div className="flex items-center gap-2">
          <DemoDataBadge compact />
          <label htmlFor="att-month-select" className="sr-only">Select month</label>
          <select id="att-month-select" value={mCode} onChange={(e) => { setMCode(e.target.value); setSelDate(`${e.target.value}-02`); }} className="fi mt-0 w-auto font-medium">
            {MONTHS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([l, v, c]) => (
          <Card key={l} padding="md"><p className="meta font-medium">{l}</p><p className={`mt-1 font-heading text-2xl font-semibold ${c}`}>{v}</p></Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card padding="md" className="lg:col-span-8">
          <div className="mb-3 fjb flex-wrap gap-2">
            <h2 className="text-base font-semibold text-ink">{mCfg.label}</h2>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              {(['Present', 'Remote', 'Leave', 'Holiday'] as AttendanceStatus[]).map((st) => <span key={st} className={`rounded-full px-2 py-0.5 ${ST[st][0]}`}>{st}</span>)}
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate sm:gap-1.5">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1.5">{d}</div>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 sm:gap-1.5">
            {Array.from({ length: lead }).map((_, i) => <div key={`e-${i}`} className="min-h-[48px]" aria-hidden="true" />)}
            {cells.map(({ dNum, dStr, rec }) => {
              const s = rec ? ST[rec.status] : null;
              return (
                <button key={dStr} type="button" onClick={() => setSelDate(dStr)} aria-label={`${dStr}: ${rec ? rec.status : 'Upcoming'}`} className={`flex min-h-[48px] flex-col items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${s ? s[1] : 'border-[#E2E8F0] bg-white text-slate hover:bg-cloud'} ${selDate === dStr ? 'ring-2 ring-navy ring-offset-1' : ''}`}>
                  <span>{dNum}</span>
                  {s?.[3] && <span className="mt-0.5 text-[10px] font-medium leading-none">{s[3]}</span>}
                </button>
              );
            })}
          </div>
        </Card>

        <Card padding="lg" className="lg:col-span-4">
          <div className="flex items-center gap-2 text-navy"><Ic i={Calendar} c="h-5 w-5 text-teal" /><h2 className="text-base font-semibold">Day log: {selDate}</h2></div>
          {active ? (
            <div className="mt-4 space-y-3">
              <div className="inline-flex rounded-full border border-[#DCE3EC] bg-cloud px-3 py-1 text-xs font-semibold text-ink">Status: {ST[active.status][2]}</div>
              {active.checkIn && (
                <div className="space-y-2 rounded-lg bg-cloud p-3 text-sm">
                  <div className="fjb"><span className="flex items-center gap-1.5 text-slate"><Ic i={Clock} />Check-in</span><strong className="text-ink">{active.checkIn}</strong></div>
                  <div className="fjb"><span className="text-slate">Check-out</span><strong className="text-ink">{active.checkOut ?? '—'}</strong></div>
                  <div className="fjb"><span className="text-slate">Logged hours</span><strong className="text-teal">{active.hours ?? '—'}</strong></div>
                </div>
              )}
              <div className="flex items-center gap-2 meta"><Ic i={MapPin} c="h-4 w-4 text-teal" /><span>{active.note ?? `${currentUser.branch} branch biometric log`}</span></div>
            </div>
          ) : (
            <div className="mt-4"><EmptyState title="Upcoming workday" description="Attendance logs appear after daily Navision sync." /></div>
          )}
        </Card>
      </div>
    </div>
  );
};
