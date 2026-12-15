import React, { useMemo, useState } from 'react';
import { Download, FileText, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState, InlineAlert } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { downloadPayslipPdf } from '../../utils/pdfGenerator';

export const EmployeePayslipsPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const myPayslips = useMemo(() => {
    if (!currentUser) return [];
    const own = store.payslips.filter((p) => p.userId === currentUser.id);
    return own.length > 0 ? own : store.payslips.filter((p) => p.userId === 'usr-sagun');
  }, [store.payslips, currentUser]);

  const [selectedId, setSelectedId] = useState<string>(myPayslips[0]?.id ?? '');
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);
  if (!currentUser) return null;

  const active = myPayslips.find((p) => p.id === selectedId) ?? myPayslips[0] ?? null;

  return (
    <div className="space-y-5">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Payslips</h1>
          <p className="sub">Read-only monthly statements synced from Dynamics NAV (demo).</p>
        </div>
        <DemoDataBadge />
      </div>

      <InlineAlert tone="info" title="Navision remains master payroll record">
        Payslips are read-only statements imported from Microsoft Dynamics NAV (demo). HR Connect never calculates or alters payroll amounts.
      </InlineAlert>
      {downloadMsg && <InlineAlert tone="success">{downloadMsg}</InlineAlert>}

      {myPayslips.length === 0 || !active ? (
        <EmptyState title="No payslips available" description="Your monthly statements will appear here after the next Navision payroll sync." />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2.5 lg:col-span-4">
            <h2 className="text-base font-semibold text-ink">Available months</h2>
            {myPayslips.map((s) => (
              <button key={s.id} type="button" onClick={() => { setSelectedId(s.id); setDownloadMsg(null); }} className={`flex min-h-[68px] w-full items-center justify-between rounded-card border p-4 text-left transition-colors ${s.id === active.id ? 'border-teal bg-[#F2FAF8]' : 'border-[#DCE3EC] bg-white hover:bg-cloud'}`}>
                <div><p className="text-sm font-semibold text-ink">{s.monthLabel}</p><p className="meta">Paid {s.payDate}</p></div>
                <span className="font-heading text-base font-semibold text-navy">{s.netPayFormatted}</span>
              </button>
            ))}
          </div>

          <Card padding="lg" className="space-y-5 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <div className="flex items-center gap-2"><FileText className="h-5 w-5 text-teal" strokeWidth={2} aria-hidden="true" /><h2 className="text-lg font-semibold text-ink">{active.monthLabel}</h2></div>
                <p className="mt-1 meta">{active.navisionDocNo} · Paid {active.payDate}</p>
              </div>
              <Button variant="primary" onClick={() => { downloadPayslipPdf(active, currentUser); setDownloadMsg(`Downloaded ${active.monthLabel} sample PDF statement.`); }}>
                <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Download sample PDF</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[['Net pay', active.netPayFormatted, 'text-navy'], ['Gross earnings', active.grossPayFormatted, 'text-success'], ['Total deductions', active.totalDeductionsFormatted, 'text-ink']].map(([l, v, c]) => (
                <div key={l} className="rounded-lg bg-cloud p-3.5"><p className="meta">{l}</p><p className={`mt-1 font-heading text-xl font-semibold ${c}`}>{v}</p></div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {([['Earnings', active.earnings], ['Deductions', active.deductions]] as const).map(([title, rows]) => (
                <div key={title}>
                  <h3 className="mb-2 text-sm font-semibold text-ink">{title}</h3>
                  <div className="divide-y divide-[#EEF2F7] rounded-lg border border-[#E2E8F0]">
                    {rows.map((r) => (
                      <div key={r.label} className="flex items-center justify-between px-3 py-2.5 text-sm">
                        <span className="text-slate">{r.label}</span>
                        <span className="font-medium text-ink">{r.amountFormatted}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 meta"><Lock className="h-3.5 w-3.5 text-navy" strokeWidth={2} aria-hidden="true" /><span>{active.remarks}</span></div>
          </Card>
        </div>
      )}
    </div>
  );
};
