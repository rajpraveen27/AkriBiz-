import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, MessageSquarePlus, Send } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, F, Ic, InlineAlert, PH } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { Announcement, HrQuery } from '../../types/hr';

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(iso).toLocaleDateString('en-IN', opts);

export const EmployeeInboxPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [sp, setSp] = useSearchParams();
  const [tab, setTab] = useState<'announcements' | 'queries'>(sp.get('tab') === 'queries' ? 'queries' : 'announcements');
  const [selAnn, setSelAnn] = useState<Announcement | null>(null);
  const [selQId, setSelQId] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(sp.get('ask') === '1');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<HrQuery['category']>('Leave');
  const [message, setMessage] = useState('');
  const [askErr, setAskErr] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const t = sp.get('tab');
    if (t === 'queries' || t === 'announcements') setTab(t);
    if (sp.get('ask') === '1') setAskOpen(true);
  }, [sp]);

  const qStr = (sp.get('q') ?? '').trim().toLowerCase();
  const anns = useMemo(() => {
    const list = [...store.announcements].sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.createdAt.localeCompare(a.createdAt)));
    return qStr ? list.filter((a) => `${a.title} ${a.body}`.toLowerCase().includes(qStr)) : list;
  }, [store.announcements, qStr]);

  const queries = useMemo(() => {
    if (!currentUser) return [];
    const list = store.queries.filter((q) => q.userId === currentUser.id);
    return qStr ? list.filter((q) => q.subject.toLowerCase().includes(qStr) || q.messages.some((m) => m.body.toLowerCase().includes(qStr))) : list;
  }, [store.queries, currentUser, qStr]);

  const activeQ = useMemo(() => store.queries.find((q) => q.id === selQId) ?? null, [store.queries, selQId]);
  if (!currentUser) return null;

  const createQuery = (e: React.FormEvent) => {
    e.preventDefault(); setAskErr(null);
    const res = hrService.createQuery(currentUser.id, { subject, category, message });
    if (!res.ok || !res.data) return setAskErr(res.error ?? 'Could not submit query.');
    setSubject(''); setMessage(''); setAskOpen(false); setTab('queries'); setSp({ tab: 'queries' });
    setToast('Your question was sent to HR Manager Rohit Sharma.');
  };

  const sendFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeQ && followUp.trim() && hrService.replyToQuery(currentUser.id, activeQ.id, followUp).ok) setFollowUp('');
  };

  return (
    <div className="sp5 pb-16 sm:pb-6">
      <PH title="Inbox" sub="Branch announcements and direct HR query threads in one place." />
      {toast && <InlineAlert tone="success" title="Query sent">{toast}</InlineAlert>}

      <div className="fjb flex-wrap gap-3">
        <div className="inline-grid w-full max-w-md grid-cols-2 rounded-full border border-[#DCE3EC] bg-white p-1" role="tablist" aria-label="Inbox sections">
          {([['announcements', 'Announcements'], ['queries', `My HR queries (${queries.length})`]] as const).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`min-h-[44px] rounded-full px-4 text-sm font-semibold transition-colors ${tab === id ? 'pill-active' : 'text-slate hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        <Button variant="teal" onClick={() => { setAskErr(null); setAskOpen(true); }}><Ic i={MessageSquarePlus} /><span>+ Ask HR</span></Button>
      </div>

      {tab === 'announcements' ? (
        <div className="sp5">
          <div className="space-y-3">
            {anns.length === 0 ? (
              <EmptyState title="No announcements yet" description="Branch notices and policy updates from HR will appear here." />
            ) : anns.map((ann) => {
              const unread = !ann.readBy.includes(currentUser.id);
              return (
                <button key={ann.id} type="button" onClick={() => { hrService.markAnnouncementRead(currentUser.id, ann.id); setSelAnn(ann); }} className="block w-full text-left">
                  <Card padding="md" className={`transition-colors hover:border-teal/60 ${unread ? 'border-teal/40 bg-[#F9FCFB]' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        {ann.pinned && <div className="mb-1"><StatusChip status="PINNED" /></div>}
                        <p className="text-sm font-semibold text-ink">{ann.title}</p>
                        <p className="meta">HR · {fmt(ann.createdAt)} · {unread ? 'Unread · tap to read' : 'Read'}</p>
                      </div>
                      {unread && <span className="mt-1 inline-flex h-3 w-3 shrink-0 rounded-full bg-teal" aria-label="Unread announcement" />}
                    </div>
                  </Card>
                </button>
              );
            })}
          </div>
          <section aria-labelledby="recent-queries-heading" className="space-y-2.5">
            <div className="fjb"><h2 id="recent-queries-heading" className="card-h">Recent queries</h2><button type="button" onClick={() => setTab('queries')} className="text-xs font-semibold text-teal hover:underline">View all threads</button></div>
            {queries.length === 0 ? (
              <EmptyState title="No HR queries yet" description="Need help with leave, payslips, or attendance? Tap + Ask HR." />
            ) : queries.slice(0, 3).map((q) => (
              <button key={q.id} type="button" onClick={() => setSelQId(q.id)} className="block w-full text-left">
                <Card padding="sm" className="fjb min-h-[68px] transition-colors hover:border-teal/50">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{q.subject}</p><p className="meta">{q.status === 'Awaiting HR' ? 'Sent' : 'Replied by HR'} · {fmt(q.updatedAt)}</p></div>
                  <StatusChip status={q.status} />
                </Card>
              </button>
            ))}
          </section>
        </div>
      ) : (
        <div className="space-y-3">
          {queries.length === 0 ? (
            <EmptyState title="No HR queries yet" description="Tap + Ask HR to start a confidential thread with HR." action={<Button variant="teal" onClick={() => setAskOpen(true)}>+ Ask HR</Button>} />
          ) : queries.map((q) => {
            const last = q.messages[q.messages.length - 1];
            return (
              <button key={q.id} type="button" onClick={() => setSelQId(q.id)} className="block w-full text-left">
                <Card padding="md" className="transition-colors hover:border-teal/50">
                  <div className="fjb flex-wrap"><div><p className="text-sm font-semibold text-ink">{q.subject}</p><p className="meta">{q.category} · Updated {fmt(q.updatedAt)}</p></div><StatusChip status={q.status} /></div>
                  {last && <p className="mt-2 line-clamp-2 sub"><strong className="text-ink">{last.senderName}:</strong> {last.body}</p>}
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <Modal open={selAnn !== null} title={selAnn?.title ?? 'Announcement'} onClose={() => setSelAnn(null)}>
        {selAnn && (
          <div className="space-y-4">
            <div className="fw meta">{selAnn.pinned && <StatusChip status="PINNED" />}<span>Posted by {selAnn.authorName} · {selAnn.branch} branch · {fmt(selAnn.createdAt, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{selAnn.body}</p>
            <Button variant="primary" fullWidth onClick={() => setSelAnn(null)}>Done reading</Button>
          </div>
        )}
      </Modal>

      <Modal open={askOpen} title="Ask HR" onClose={() => setAskOpen(false)}>
        <form onSubmit={createQuery} className="space-y-4" noValidate>
          {askErr && <InlineAlert tone="error">{askErr}</InlineAlert>}
          <F id="ask-category" label="Topic"><select id="ask-category" value={category} onChange={(e) => setCategory(e.target.value as HrQuery['category'])} className="fi">{['Leave', 'Payslip & Tax', 'Attendance', 'Benefits', 'General'].map((c) => <option key={c} value={c}>{c}</option>)}</select></F>
          <F id="ask-subject" label="Subject"><input id="ask-subject" type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Leave carry-forward or payslip question" className="fi" /></F>
          <F id="ask-message" label="Question for HR"><textarea id="ask-message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your question clearly so HR can reply promptly..." className="ft p-3.5" /></F>
          <div className="f-end"><Button variant="secondary" onClick={() => setAskOpen(false)}>Cancel</Button><Button type="submit" variant="teal"><Ic i={Send} /><span>Send to HR</span></Button></div>
        </form>
      </Modal>

      <Modal open={activeQ !== null} title={activeQ?.subject ?? 'HR Query'} onClose={() => setSelQId(null)}>
        {activeQ && (
          <div className="space-y-4">
            <div className="fjb"><span className="meta font-medium">{activeQ.category}</span><StatusChip status={activeQ.status} /></div>
            <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg bg-cloud p-3">
              {activeQ.messages.map((m) => (
                <div key={m.id} className={`rounded-lg p-3 text-sm ${m.senderRole === 'hr' ? 'border border-teal/25 bg-white' : 'border border-[#DCE3EC] bg-[#EEF3F8]'}`}>
                  <div className="fjb meta"><strong className="text-ink">{m.senderName} {m.senderRole === 'hr' ? '(HR)' : ''}</strong><span>{fmt(m.createdAt)}</span></div>
                  <p className="mt-1 text-ink">{m.body}</p>
                </div>
              ))}
            </div>
            {activeQ.status !== 'Resolved' && (
              <form onSubmit={sendFollowUp} className="space-y-3">
                <label htmlFor="query-followup" className="fl">Add a follow-up message</label>
                <textarea id="query-followup" rows={2} value={followUp} onChange={(e) => setFollowUp(e.target.value)} placeholder="Write a reply..." className="ft mt-0" />
                <div className="fjb flex-wrap"><Button variant="secondary" onClick={() => hrService.resolveQuery(currentUser.id, activeQ.id)}><Ic i={CheckCircle2} c="h-4 w-4 text-success" /><span>Mark resolved</span></Button><Button type="submit" variant="primary" disabled={!followUp.trim()}>Send reply</Button></div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
