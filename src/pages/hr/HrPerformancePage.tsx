import React, { useMemo, useState } from 'react';
import { Star, TrendingUp } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { PerformanceReview } from '../../types/hr';

export const HrPerformancePage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [selId, setSelId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(4);
  const [notes, setNotes] = useState('');
  const [finalize, setFinalize] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [fb, setFb] = useState<string | null>(null);

  const activeRev: PerformanceReview | null = useMemo(() => store.performanceReviews.find((r) => r.id === selId) ?? null, [store.performanceReviews, selId]);
  if (!currentUser) return null;

  const open = (r: PerformanceReview) => { setErr(null); setSelId(r.id); setComment(r.managerComment); setRating(r.finalRating ?? 4); setNotes(r.finalNotes ?? ''); setFinalize(true); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRev) return;
    setErr(null);
    const res = hrService.hrSubmitPerformanceReview(currentUser.id, activeRev.id, comment, rating, notes, finalize);
    if (!res.ok) return setErr(res.error ?? 'Could not save review.');
    setFb(finalize ? `Published final rating (${rating}/5) for ${activeRev.employeeName}.` : `Saved manager review notes for ${activeRev.employeeName}.`);
    setSelId(null);
  };

  return (
    <div className="space-y-5">
      <div className="pg-head">
        <div><h1 className="h-main">Performance Cycle 2026–27</h1><p className="sub">Complete manager evaluations and publish final ratings for Noida employees.</p></div>
        <DemoDataBadge />
      </div>
      {fb && <InlineAlert tone="success">{fb}</InlineAlert>}

      <div className="space-y-3">
        {store.performanceReviews.map((r) => (
          <Card key={r.id} padding="md">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Ic i={TrendingUp} c="h-4 w-4 text-teal" />
                  <p className="text-base font-semibold text-ink">{r.employeeName}</p>
                  <span className="meta">{r.employeeId}</span>
                  <StatusChip status={r.step === 'Completed' ? 'Approved' : r.step === 'Final' ? 'Replied' : 'Pending'} label={`Step: ${r.step}`} />
                </div>
                <p className="meta">{r.goals.length} goals · Due {r.dueDate}{r.finalRating ? ` · Final rating: ${r.finalRating}/5` : ''}</p>
                {r.employeeComment && <p className="sub"><strong className="text-ink">Self note:</strong> {r.employeeComment}</p>}
              </div>
              <Button variant="teal" compact onClick={() => open(r)}>{r.step === 'Completed' ? 'View review' : 'Evaluate / Finalize'}</Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={activeRev !== null} title={activeRev ? `Review: ${activeRev.employeeName} (${activeRev.cycle})` : 'Review'} onClose={() => setSelId(null)}>
        {activeRev && (
          <form onSubmit={submit} className="space-y-4">
            {err && <InlineAlert tone="error">{err}</InlineAlert>}
            <div className="space-y-2 rounded-lg bg-cloud p-3">
              {activeRev.goals.map((g) => (
                <div key={g.id} className="fjb text-xs"><span className="font-medium text-ink">{g.title}</span><span className="text-slate">{g.progress}% · Self: {g.selfRating}/5</span></div>
              ))}
            </div>
            <div><label htmlFor="mgr-comment" className="fl">Manager review comments</label><textarea id="mgr-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Evaluate goal execution, quality, and growth areas..." className="ft" /></div>
            <div>
              <span className="fl">Final rating (1–5)</span>
              <div className="mt-1.5 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setRating(star)} aria-label={`Set final rating ${star}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DCE3EC] bg-white hover:bg-cloud">
                    <Star className={`h-5 w-5 ${star <= rating ? 'fill-amber text-[#B7791F]' : 'text-[#CBD5E1]'}`} strokeWidth={2} />
                  </button>
                ))}
              </div>
            </div>
            <div><label htmlFor="final-notes" className="fl">Final summary note (optional)</label><input id="final-notes" type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Exceeds expectations in delivery ownership" className="fi" /></div>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-ink"><input type="checkbox" checked={finalize} onChange={(e) => setFinalize(e.target.checked)} className="fc" /><span>Publish Final rating to employee for acknowledgement</span></label>
            <div className="f-end"><Button variant="secondary" onClick={() => setSelId(null)}>Cancel</Button><Button type="submit" variant="teal">Save & send</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
};
