import React, { useMemo, useState } from 'react';
import { Download, ScrollText, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { downloadCsvFile } from '../../utils/pdfGenerator';

type AuditCategory = 'All' | 'Auth & Security' | 'Users & Roles' | 'Leave & HR' | 'Navision Sync';
const CATS: AuditCategory[] = ['All', 'Auth & Security', 'Users & Roles', 'Leave & HR', 'Navision Sync'];
const AUTH_K = ['LOGIN', 'LOGOUT', 'LOCKED', 'UNLOCKED', 'OTP'];
const USER_K = ['USER_', 'ROLE_', 'SETTINGS'];

function matchesCategory(action: string, cat: AuditCategory): boolean {
  if (cat === 'All') return true;
  if (cat === 'Auth & Security') return AUTH_K.some((k) => action.includes(k));
  if (cat === 'Users & Roles') return USER_K.some((k) => action.includes(k));
  if (cat === 'Navision Sync') return action.includes('NAVISION');
  return ['LEAVE', 'QUERY', 'ANNOUNCEMENT', 'PERF', 'PROFILE', 'ONBOARDING'].some((k) => action.includes(k));
}

export const AdminAuditLogsPage: React.FC = () => {
  const { store } = useAuth();
  const [category, setCategory] = useState<AuditCategory>('All');
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.auditLogs.filter((e) => matchesCategory(e.action, category) && (!q || `${e.actorName} ${e.action} ${e.target} ${e.details}`.toLowerCase().includes(q)));
  }, [store.auditLogs, category, search]);

  return (
    <div className="space-y-5">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Audit Logs</h1>
          <p className="sub">Chronological security log of sign-ins, lockouts, approvals, and role changes.</p>
        </div>
        <div className="flex items-center gap-2">
          <DemoDataBadge compact />
          <Button variant="secondary" compact onClick={() => downloadCsvFile('akribiz-audit-logs.csv', ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Details'], filteredLogs.map((l) => [l.timestamp, l.actorName, l.actorRole, l.action, l.target, l.details]))}>
            <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Export CSV</span>
          </Button>
        </div>
      </div>

      <div className="pg-head">
        <div className="flex flex-wrap gap-1.5">
          {CATS.map((cat) => (
            <button key={cat} type="button" onClick={() => setCategory(cat)} className={`min-h-[40px] rounded-full px-3 text-xs font-semibold ${category === cat ? 'bg-navy text-white' : 'pill-idle'}`}>{cat}</button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" strokeWidth={2} aria-hidden="true" />
          <label htmlFor="audit-search" className="sr-only">Filter audit logs</label>
          <input id="audit-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, action, or ID..." className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white pl-9 pr-3 text-sm text-ink focus:border-teal focus:outline-none" />
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <EmptyState title="No matching audit entries" description="Adjust the category filter or search phrase." />
      ) : (
        <Card padding="none" className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-cloud text-xs font-semibold text-slate">
                {['Time', 'Actor', 'Action', 'Target', 'Details'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F7]">
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-4 py-3 meta">{new Date(log.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="px-4 py-3"><span className="font-semibold text-ink">{log.actorName}</span> <span className="meta">({log.actorRole})</span></td>
                  <td className="px-4 py-3"><span className="inline-flex items-center gap-1 rounded-md bg-[#EEF3F8] px-2 py-0.5 font-mono text-xs font-semibold text-navy"><ScrollText className="h-3 w-3" strokeWidth={2} aria-hidden="true" />{log.action}</span></td>
                  <td className="px-4 py-3 font-medium text-ink">{log.target}</td>
                  <td className="px-4 py-3 text-slate">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};
