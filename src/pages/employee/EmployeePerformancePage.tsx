import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Save, Send, Star } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { F, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { PerformanceGoal } from '../../types/hr';

export const EmployeePerformancePage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const review = useMemo(() => (currentUser ? store.performanceReviews.find((r) => r.userId === currentUser.id) ?? store.performanceReviews[0] ?? null : null), [store.performanceReviews, currentUser]);

  const [goals, setGoals] = useState<PerformanceGoal[]>([]);
  const [comment, setComment] = useState('');
  const [evidence, setEvidence] = useState('');
  const [fb, setFb] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => { if (review) { setGoals(review.goals); setComment(review.employeeComment); setEvidence(review.evidenceNote); } }, [review]);
  if (!currentUser || !review) return null;

  const isOwn = review.userId === currentUser.id, editable = isOwn && review.step === 'Self';
  const stepIdx = review.step === 'Self' ? 1 : review.step === 'Manager' ? 2 : 3;
  const updGoal = (id: string, patch: Partial<PerformanceGoal>) => { if (editable) setGoals((p) => p.map((g) => (g.id === id ? { ...g, ...patch } : g))); };

  const onDraft = () => {
    const res = hrService.savePerformanceDraft(currentUser.id, review.id, goals, comment, evidence);
    setFb(res.ok ? { tone: 'success', text: 'Draft saved locally. You can return anytime before 31 Mar.' } : { tone: 'error', text: res.error ?? 'Could not save draft.' });
  };
  const onSubmit = () => {
    const res = hrService.submitPerformanceSelfReview(currentUser.id, review.id, goals, comment, evidence);
    setConfirmOpen(false);
    setFb(res.ok ? { tone: 'success', text: 'Self-assessment submitted to Rohit Sharma (Manager review step active).' } : { tone: 'error', text: res.error ?? 'Could not submit review.' });
  };

  return (
    <div className="mx-auto max-w-3xl sp5 pb-6">
      <div className="flex items-center gap-2">
        <Link to="/employee/home" aria-label="Back to Home" className="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-[#DCE3EC] bg-white text-navy hover:bg-cloud"><ArrowLeft className="h-5 w-5" strokeWidth={2} /></Link>
        <div><h1 className="h-main">Performance review</h1><p className="meta">Cycle {review.cycle} · Akribiz Noida Branch</p></div>
      </div>
      {fb && <InlineAlert tone={fb.tone}>{fb.text}</InlineAlert>}

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="h-lg">Annual review {review.cycle}</h2><p className="meta">Self-assessment due {review.dueDate}</p></div>
          <StatusChip status={review.step === 'Completed' ? 'Approved' : review.step === 'Final' ? 'Replied' : 'Pending'} label={review.step === 'Completed' ? 'Completed' : `Step ${stepIdx} of 3`} />
        </div>
        <div className="grid grid-cols-3 gap-2 pt-1" aria-label="Review progress">
          {([[1, 'Self'], [2, 'Manager'], [3, 'Final']] as const).map(([num, name]) => {
            const active = stepIdx === num && review.step !== 'Completed', done = stepIdx > num || review.step === 'Completed';
            return (
              <div key={num} className={`flex flex-col items-center rounded-lg border p-2.5 text-center ${done ? 'border-[#1E7B45]/30 bg-[#E6F4EC] text-[#1E7B45]' : active ? 'border-teal bg-[#E6F4F1] text-teal' : 'border-[#E2E8F0] bg-cloud text-slate'}`}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-bold shadow-sm">{done ? '✓' : num}</span>
                <span className="mt-1 text-xs font-semibold">{name}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <section aria-labelledby="goals-heading" className="space-y-3">
        <h2 id="goals-heading" className="card-h">Goals this cycle</h2>
        {goals.map((g) => (
          <Card key={g.id} padding="md" className="space-y-3">
            <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold text-ink">{g.title}</p><p className="meta">{g.targetSummary}</p></div><span className="font-heading text-sm font-semibold text-teal">{g.progress}%</span></div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5EAF1]"><div className="h-full rounded-full bg-teal transition-all" style={{ width: `${g.progress}%` }} /></div>
            {editable && <div><label htmlFor={`progress-${g.id}`} className="block text-[11px] font-medium text-slate">Update progress ({g.progress}%)</label><input id={`progress-${g.id}`} type="range" min={0} max={100} step={5} value={g.progress} onChange={(e) => updGoal(g.id, { progress: Number(e.target.value) })} className="mt-1 w-full accent-teal" /></div>}
            <div className="fjb flex-wrap pt-1">
              <span className="meta font-medium">Self rating:</span>
              <div className="flex items-center gap-1" role="group" aria-label={`Self rating for ${g.title}`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" disabled={!editable} onClick={() => updGoal(g.id, { selfRating: star })} aria-label={`${star} out of 5 stars`} aria-pressed={star <= g.selfRating} className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-cloud disabled:cursor-default">
                    <Star className={`h-5 w-5 ${star <= g.selfRating ? 'fill-amber text-[#B7791F]' : 'text-[#CBD5E1]'}`} strokeWidth={2} />
                  </button>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </section>

      <Card padding="lg" className="space-y-4">
        <F id="perf-comments" label="Self-assessment comments"><textarea id="perf-comments" rows={3} disabled={!editable} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add your comments and achievements for this cycle..." className="ft disabled:bg-cloud" /></F>
        <F id="perf-evidence" label="Supporting evidence / key deliverables"><input id="perf-evidence" type="text" disabled={!editable} value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="e.g. Q3 client delivery sign-off, training completion record" className="fi disabled:bg-cloud" /></F>
        {editable && (
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <Button variant="secondary" fullWidth onClick={onDraft}><Ic i={Save} /><span>Save draft</span></Button>
            <Button variant="primary" fullWidth onClick={() => { setFb(null); setConfirmOpen(true); }}><Ic i={Send} /><span>Submit review</span></Button>
          </div>
        )}
      </Card>

      {(review.step === 'Manager' || review.step === 'Final' || review.step === 'Completed') && (
        <Card padding="lg" className="space-y-3 border-teal/30 bg-[#F7FBFA]">
          <h2 className="card-h text-navy">Manager & Final Outcome</h2>
          {review.step === 'Manager' && !review.managerComment && <p className="sub">Submitted to Rohit Sharma. Manager review and final rating are in progress.</p>}
          {review.managerComment && <p className="text-sm text-ink"><strong>Manager feedback:</strong> {review.managerComment}</p>}
          {review.finalRating !== undefined && <p className="text-sm font-semibold text-teal">Final rating: {review.finalRating} / 5 {review.finalNotes ? `— ${review.finalNotes}` : ''}</p>}
          {review.step === 'Final' && isOwn && !review.acknowledged && (
            <Button variant="teal" onClick={() => { if (hrService.acknowledgePerformanceReview(currentUser.id, review.id).ok) setFb({ tone: 'success', text: 'Final review acknowledged and closed for 2026–27.' }); }}><Ic i={CheckCircle2} /><span>Acknowledge & close review</span></Button>
          )}
        </Card>
      )}

      <Modal open={confirmOpen} title="Submit self-assessment?" onClose={() => setConfirmOpen(false)}>
        <div className="space-y-4">
          <p className="sub">Once submitted, your 2026–27 self-ratings and comments are locked and sent to <strong>Rohit Sharma</strong> for Manager review.</p>
          <div className="f-end"><Button variant="secondary" onClick={() => setConfirmOpen(false)}>Keep editing</Button><Button variant="primary" onClick={onSubmit}>Confirm submit</Button></div>
        </div>
      </Modal>
    </div>
  );
};
