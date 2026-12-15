import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckSquare, ClipboardCheck, Square } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';

export const EmployeeOnboardingPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const items = useMemo(() => {
    if (!currentUser) return [];
    const own = store.onboardingItems.filter((i) => i.userId === currentUser.id);
    return own.length > 0 ? own : store.onboardingItems.filter((i) => i.userId === 'usr-sagun');
  }, [store.onboardingItems, currentUser]);

  if (!currentUser) return null;
  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-6">
      <div className="flex items-center gap-2">
        <Link to="/employee/home" aria-label="Back to Home" className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#DCE3EC] bg-white text-navy hover:bg-cloud"><ArrowLeft className="h-5 w-5" strokeWidth={2} /></Link>
        <div><h1 className="h-main">Onboarding checklist</h1><p className="meta">Noida branch joining & Navision orientation steps</p></div>
      </div>

      <Card padding="lg" className="space-y-3">
        <div className="fjb">
          <div className="flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-teal" strokeWidth={2} aria-hidden="true" /><h2 className="text-base font-semibold text-ink">{completedCount} of {items.length} tasks completed</h2></div>
          <span className="font-heading text-base font-semibold text-teal">{pct}%</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-[#E5EAF1]"><div className="h-full rounded-full bg-teal transition-all" style={{ width: `${pct}%` }} /></div>
      </Card>

      <div className="space-y-2.5">
        {items.map((item) => (
          <Card key={item.id} padding="md">
            <button type="button" disabled={item.userId !== currentUser.id} onClick={() => hrService.toggleOnboardingItem(currentUser.id, item.id)} className="flex min-h-[48px] w-full items-start gap-3 text-left disabled:cursor-default">
              {item.completed ? <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-success" strokeWidth={2} aria-hidden="true" /> : <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate" strokeWidth={2} aria-hidden="true" />}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-sm font-semibold ${item.completed ? 'text-slate line-through' : 'text-ink'}`}>{item.title}</p>
                  <StatusChip status={item.completed ? 'Approved' : 'Pending'} label={item.completed ? `${item.phase} · Done` : item.phase} />
                </div>
                <p className="mt-1 meta">{item.description}</p>
              </div>
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
};
