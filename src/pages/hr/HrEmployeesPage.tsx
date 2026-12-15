import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { UserAccount } from '../../types/hr';

export const HrEmployeesPage: React.FC = () => {
  const { store } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserAccount | null>(null);

  const employees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.users.filter((u) => !q || `${u.fullName} ${u.employeeId} ${u.department} ${u.designation}`.toLowerCase().includes(q));
  }, [store.users, search]);

  return (
    <div className="space-y-5">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Employees</h1>
          <p className="sub">Noida branch pilot directory (40 Navision records · active demo records shown below).</p>
        </div>
        <DemoDataBadge />
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" strokeWidth={2} aria-hidden="true" />
        <label htmlFor="emp-dir-search" className="sr-only">Search employees by name, ID, or department</label>
        <input id="emp-dir-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, AKB ID, or department..." className="min-h-[48px] w-full rounded-lg border border-[#CBD5E1] bg-white pl-10 pr-4 text-sm text-ink placeholder:text-slate focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30" />
      </div>

      {employees.length === 0 ? (
        <EmptyState title="No employees found" description="Try clearing the search query." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {employees.map((emp) => (
            <Card key={emp.id} padding="md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><p className="text-base font-semibold text-ink">{emp.fullName}</p><StatusChip status={emp.status} /></div>
                  <p className="meta">{emp.employeeId} · {emp.designation}</p>
                  <p className="mt-1 meta">{emp.department}</p>
                </div>
                <Button variant="secondary" compact onClick={() => setSelectedUser(emp)}>View record</Button>
              </div>
              <div className="mt-3 flex gap-4 border-t border-[#EEF2F7] pt-2.5 meta">
                {(['Casual', 'Sick', 'Earned'] as const).map((k) => (
                  <span key={k}>{k}: <strong className="text-ink">{emp.leaveBalances[k]}</strong></span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={selectedUser !== null} title={selectedUser ? `${selectedUser.fullName} (${selectedUser.employeeId})` : 'Employee'} onClose={() => setSelectedUser(null)}>
        {selectedUser && (
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-cloud p-3.5">
              {[
                ['Work email', selectedUser.workEmail, 'text-ink'],
                ['Mobile', selectedUser.mobile, 'text-ink'],
                ['Department', selectedUser.department, 'text-ink'],
                ['Date of joining', selectedUser.dateOfJoining, 'text-ink'],
                ['Branch', selectedUser.branch, 'text-ink'],
                ['NAV Sync', selectedUser.navisionLastSyncedAt, 'text-teal'],
              ].map(([l, v, cls]) => (
                <div key={l}><p className="meta">{l}</p><p className={`font-medium ${cls}`}>{v}</p></div>
              ))}
            </div>
            <Button variant="primary" fullWidth onClick={() => setSelectedUser(null)}>Close</Button>
          </div>
        )}
      </Modal>
    </div>
  );
};
