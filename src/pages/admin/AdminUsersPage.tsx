import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Lock, Unlock, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, EmptyState, InlineAlert } from '../../components/ui/Feedback';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { Role } from '../../types/hr';

const ROLE_OPTS: [Role, string][] = [['employee', 'Employee'], ['hr', 'HR Manager'], ['admin', 'Administrator']];

export const AdminUsersPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [searchParams] = useSearchParams();
  const [drafts, setDrafts] = useState<Record<string, Role>>({});
  const [fb, setFb] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();

  const matches = (u: { fullName: string; employeeId: string; workEmail: string }) =>
    !q || `${u.fullName} ${u.employeeId} ${u.workEmail}`.toLowerCase().includes(q);
  const pendingUsers = useMemo(() => store.users.filter((u) => u.status === 'pending' && matches(u)), [store.users, q]);
  const directoryUsers = useMemo(() => store.users.filter((u) => u.status !== 'pending' && matches(u)), [store.users, q]);

  if (!currentUser) return null;

  const handleReview = (id: string, approve: boolean) => {
    const res = hrService.adminReviewRegistration(currentUser.id, id, approve, drafts[id] ?? 'employee');
    setFb(!res.ok || !res.data
      ? { tone: 'error', text: res.error ?? 'Could not update user registration.' }
      : { tone: 'success', text: approve ? `Approved ${res.data.fullName} (${res.data.employeeId}) as ${res.data.role.toUpperCase()}. They can now sign in.` : `Rejected ${res.data.fullName}'s registration request.` });
  };

  const handleRoleChange = (id: string, role: Role) => {
    const res = hrService.adminUpdateUserRole(currentUser.id, id, role);
    setFb(!res.ok || !res.data
      ? { tone: 'error', text: res.error ?? 'Could not update role.' }
      : { tone: 'success', text: `Assigned role "${role}" to ${res.data.fullName}.` });
  };

  const handleToggleLock = (id: string) => {
    const res = hrService.adminToggleLock(currentUser.id, id);
    setFb(!res.ok || !res.data
      ? { tone: 'error', text: res.error ?? 'Could not change lock status.' }
      : { tone: 'success', text: `${res.data.fullName} is now ${res.data.status}.` });
  };

  return (
    <div className="space-y-6">
      <div className="pg-head">
        <div>
          <h1 className="h-main">Users & Access Approvals</h1>
          <p className="sub">Approve new employee registrations, assign roles, and unlock locked accounts.</p>
        </div>
        <DemoDataBadge />
      </div>
      {fb && <InlineAlert tone={fb.tone}>{fb.text}</InlineAlert>}

      <section aria-labelledby="pending-registrations-heading" className="space-y-3">
        <h2 id="pending-registrations-heading" className="text-lg font-semibold text-ink">Pending access requests ({pendingUsers.length})</h2>
        {pendingUsers.length === 0 ? (
          <EmptyState title="No pending registrations" description="New registration requests submitted from Create account appear here." />
        ) : pendingUsers.map((user) => (
          <Card key={user.id} padding="md">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2"><p className="text-base font-semibold text-ink">{user.fullName}</p><StatusChip status="pending" /></div>
                <p className="sub">{user.employeeId} · {user.workEmail} · {user.mobile}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={`role-draft-${user.id}`} className="sr-only">Assign role for {user.fullName}</label>
                <select id={`role-draft-${user.id}`} value={drafts[user.id] ?? 'employee'} onChange={(e) => setDrafts((p) => ({ ...p, [user.id]: e.target.value as Role }))} className="min-h-[48px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30">
                  {ROLE_OPTS.map(([v, l]) => <option key={v} value={v}>Role: {l}</option>)}
                </select>
                <Button variant="teal" compact onClick={() => handleReview(user.id, true)}><Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Approve</span></Button>
                <Button variant="secondary" compact onClick={() => handleReview(user.id, false)}><X className="h-4 w-4 text-danger" strokeWidth={2} aria-hidden="true" /><span>Reject</span></Button>
              </div>
            </div>
          </Card>
        ))}
      </section>

      <section aria-labelledby="user-directory-heading" className="space-y-3">
        <h2 id="user-directory-heading" className="text-lg font-semibold text-ink">Account directory ({directoryUsers.length})</h2>
        {directoryUsers.map((user) => (
          <Card key={user.id} padding="md">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2"><p className="text-base font-semibold text-ink">{user.fullName}</p><StatusChip status={user.status} /></div>
                <p className="sub">{user.employeeId} · {user.workEmail} · {user.branch} branch</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={`role-select-${user.id}`} className="sr-only">Change role for {user.fullName}</label>
                <select id={`role-select-${user.id}`} value={user.role} disabled={user.id === currentUser.id} onChange={(e) => handleRoleChange(user.id, e.target.value as Role)} className="min-h-[48px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-ink disabled:bg-cloud disabled:text-slate focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/30">
                  {ROLE_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                {(user.status === 'locked' || user.status === 'active') && user.id !== currentUser.id && (
                  <Button variant="secondary" compact onClick={() => handleToggleLock(user.id)}>
                    {user.status === 'locked' ? <><Unlock className="h-4 w-4 text-teal" strokeWidth={2} aria-hidden="true" /><span>Unlock</span></> : <><Lock className="h-4 w-4 text-slate" strokeWidth={2} aria-hidden="true" /><span>Lock</span></>}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
};
