import React, { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, InlineAlert } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { downloadCsvFile } from '../../utils/pdfGenerator';

export const HrReportsPage: React.FC = () => {
  const { store } = useAuth();
  const [exportedMsg, setExportedMsg] = useState<string | null>(null);

  const exportCsv = (file: string, headers: string[], rows: (string | number | boolean)[][]) => {
    downloadCsvFile(file, headers, rows);
    setExportedMsg(`Downloaded ${file}`);
  };

  const reports: [string, string, () => void][] = [
    ['Leave requests log', `All ${store.leaveRequests.length} leave records with status, dates, days, and HR notes.`, () =>
      exportCsv('akribiz-leave-requests-report.csv', ['Request ID', 'Employee ID', 'Employee Name', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status', 'Reviewer Note'], store.leaveRequests.map((l) => [l.id, l.employeeId, l.employeeName, l.type, l.startDate, l.endDate, l.days, l.status, l.reviewerNote ?? '']))],
    ['Leave balances', 'Current Casual, Sick, and Earned balances synced from Navision (demo).', () =>
      exportCsv('akribiz-leave-balances-report.csv', ['Employee ID', 'Name', 'Department', 'Branch', 'Casual', 'Sick', 'Earned', 'Account Status'], store.users.map((u) => [u.employeeId, u.fullName, u.department, u.branch, u.leaveBalances.Casual, u.leaveBalances.Sick, u.leaveBalances.Earned, u.status]))],
    ['HR queries & SLA', `All ${store.queries.length} Ask HR threads, status breakdown, and response timestamps.`, () =>
      exportCsv('akribiz-hr-queries-report.csv', ['Query ID', 'Employee ID', 'Employee Name', 'Category', 'Subject', 'Status', 'Messages Count', 'Updated At'], store.queries.map((q) => [q.id, q.employeeId, q.employeeName, q.category, q.subject, q.status, q.messages.length, q.updatedAt]))],
  ];

  return (
    <div className="space-y-5">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Reports & CSV Export</h1>
          <p className="sub">Export Noida branch HR data cleanly for Navision reconciliation and leadership review.</p>
        </div>
        <DemoDataBadge />
      </div>
      {exportedMsg && <InlineAlert tone="success">{exportedMsg}</InlineAlert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {reports.map(([title, desc, fn]) => (
          <Card key={title} padding="lg" className="flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-navy"><FileSpreadsheet className="h-5 w-5 text-teal" strokeWidth={2} aria-hidden="true" /><h2 className="text-base font-semibold">{title}</h2></div>
              <p className="sub">{desc}</p>
            </div>
            <Button variant="primary" fullWidth onClick={fn}><Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Export CSV</span></Button>
          </Card>
        ))}
      </div>
    </div>
  );
};
