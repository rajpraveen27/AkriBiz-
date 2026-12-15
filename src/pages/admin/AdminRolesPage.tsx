import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { Role } from '../../types/hr';

const ROLES: [Role, string, string][] = [
  ['employee', 'Employee', 'Home, Leave application & history, Attendance, Payslips, Profile (permitted fields), Inbox, Performance self-review.'],
  ['hr', 'HR Manager', 'HR Dashboard, Leave Approvals, Attendance monitor, Employees, Performance review cycle, Announcements & HR Queries, CSV Reports.'],
  ['admin', 'Administrator', 'User Registration Approvals, RBAC Role Assignment, Security Audit Logs, Navision Sync Status, System Settings.'],
];

export const AdminRolesPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h-main">Role-Based Access (RBAC)</h1>
        <p className="sub">Define access boundaries across Employee, HR Manager, and Administrator portals.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ROLES.map(([role, label, scope]) => (
          <Card key={role} padding="md">
            <div className="flex items-center gap-2 text-navy"><ShieldCheck className="h-5 w-5 text-teal" strokeWidth={2} aria-hidden="true" /><h2 className="text-base font-semibold">{label}</h2></div>
            <p className="mt-2 sub">{scope}</p>
            <p className="mt-3 text-xs font-semibold text-navy">{store.users.filter((u) => u.role === role && u.status === 'active').length} active account(s)</p>
          </Card>
        ))}
      </div>
      <Card padding="lg">
        <h2 className="text-lg font-semibold text-ink">Quick role assignment</h2>
        <div className="mt-4 space-y-3">
          {store.users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] pb-3 last:border-b-0 last:pb-0">
              <div>
                <div className="flex items-center gap-2"><span className="text-sm font-semibold text-ink">{u.fullName}</span><StatusChip status={u.status} /></div>
                <p className="meta">{u.employeeId} · {u.workEmail}</p>
              </div>
              <select aria-label={`Assign role for ${u.fullName}`} value={u.role} disabled={u.id === currentUser.id} onChange={(e) => hrService.adminUpdateUserRole(currentUser.id, u.id, e.target.value as Role)} className="min-h-[48px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-ink disabled:bg-cloud">
                <option value="employee">Employee</option>
                <option value="hr">HR Manager</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
