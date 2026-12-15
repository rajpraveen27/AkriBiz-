import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Database, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, InlineAlert } from '../../components/ui/Feedback';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';

export const AdminIntegrationPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  if (!currentUser) return null;
  const { navisionSync } = store;

  const handleSync = () => {
    const res = hrService.adminTriggerNavisionSync(currentUser.id);
    if (res.ok && res.data) setSyncMessage(`Simulated Dynamics NAV sync completed at ${res.data}.`);
  };

  const counts: [string, number][] = [
    ['Employee records', navisionSync.recordsSynced.employees],
    ['Leave balances', navisionSync.recordsSynced.leaveBalances],
    ['Payslip statements', navisionSync.recordsSynced.payslips],
    ['Attendance logs', navisionSync.recordsSynced.attendanceLogs],
  ];

  return (
    <div className="space-y-6">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Dynamics NAV Integration</h1>
          <p className="sub">Navision stays the master record. Monitor read-only sync status and diagnostic logs.</p>
        </div>
        <DemoDataBadge />
      </div>
      {syncMessage && <InlineAlert tone="success">{syncMessage}</InlineAlert>}
      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E6F4EC] text-success"><Database className="h-6 w-6" strokeWidth={2} aria-hidden="true" /></div>
            <div>
              <div className="flex items-center gap-2"><h2 className="text-lg font-semibold text-ink">Microsoft Dynamics NAV Connector (Simulated)</h2><StatusChip status="active" label={navisionSync.status} /></div>
              <p className="sub">Last sync: <strong className="text-ink">{navisionSync.lastSync}</strong></p>
            </div>
          </div>
          <Button variant="primary" onClick={handleSync}><RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Run simulated NAV sync</span></Button>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
          {counts.map(([l, v]) => (
            <div key={l} className="rounded-lg bg-cloud p-3.5"><p className="meta">{l}</p><p className="mt-1 h-main">{v}</p></div>
          ))}
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card padding="lg" className="space-y-3 lg:col-span-7">
          <h2 className="text-base font-semibold text-ink">Sync warnings & error log</h2>
          {navisionSync.errors.map((err) => (
            <div key={err.id} className="flex items-start gap-3 rounded-lg border border-[#F2A93B]/60 bg-[#FEF6E6] p-3.5 text-sm text-[#6B3E03]">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <div><p className="font-semibold">{err.code} · {err.timestamp}</p><p className="mt-0.5">{err.message}</p></div>
            </div>
          ))}
        </Card>
        <Card padding="lg" className="space-y-2.5 lg:col-span-5">
          <div className="flex items-center gap-2 text-navy"><CheckCircle2 className="h-5 w-5 text-teal" strokeWidth={2} aria-hidden="true" /><h2 className="text-base font-semibold">Adapter boundary</h2></div>
          <p className="sub">All data reads and writes route through <code className="text-ink">HrDataAdapter</code> in <code className="text-ink">src/services/hrService.ts</code>. To migrate from Navision to Business Central online (2027–2028), swap only the service implementation without changing UI screens.</p>
        </Card>
      </div>
    </div>
  );
};
