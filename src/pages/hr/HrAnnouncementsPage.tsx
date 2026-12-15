import React, { useMemo, useState } from 'react';
import { CheckCircle2, Megaphone, MessageSquare, Send } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';

export const HrAnnouncementsPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  const [annFb, setAnnFb] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [selQId, setSelQId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [markRes, setMarkRes] = useState(false);
  const [repErr, setRepErr] = useState<string | null>(null);

  const activeQ = useMemo(() => store.queries.find((q) => q.id === selQId) ?? null, [store.queries, selQId]);
  if (!currentUser) return null;

  const publish = (e: React.FormEvent) => {
    e.preventDefault(); setAnnFb(null);
    const res = hrService.publishAnnouncement(currentUser.id, { title, body, pinned, branch: 'Noida' });
    if (!res.ok) return setAnnFb({ tone: 'error', text: res.error ?? 'Could not publish announcement.' });
    setTitle(''); setBody(''); setPinned(false);
    setAnnFb({ tone: 'success', text: 'Announcement published. All Noida branch employees see it as unread in Inbox & Home.' });
  };

  const sendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQ) return;
    setRepErr(null);
    const res = hrService.replyToQuery(currentUser.id, activeQ.id, reply, markRes);
    if (!res.ok) return setRepErr(res.error ?? 'Could not send reply.');
    setReply(''); setMarkRes(false);
  };

  return (
    <div className="space-y-6">
      <div><h1 className="h-main">Announcements & HR Queries</h1><p className="sub">Broadcast branch notices and reply directly to employee questions.</p></div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-5">
          <Card padding="lg">
            <div className="flex items-center gap-2"><Ic i={Megaphone} c="h-5 w-5 text-teal" /><h2 className="text-lg font-semibold text-ink">New announcement</h2></div>
            <form onSubmit={publish} className="mt-4 space-y-4">
              {annFb && <InlineAlert tone={annFb.tone}>{annFb.text}</InlineAlert>}
              <div><label htmlFor="ann-title" className="fl">Title</label><input id="ann-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Republic Day holiday & flexi-leave notice" className="fi" /></div>
              <div><label htmlFor="ann-body" className="fl">Message</label><textarea id="ann-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write clear instructions or policy updates for employees..." className="ft p-3.5" /></div>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ink"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="fc" /><span>Pin to top of Employee Inbox</span></label>
              <Button type="submit" variant="teal" fullWidth><Ic i={Megaphone} /><span>+ New announcement</span></Button>
            </form>
          </Card>

          <Card padding="md">
            <h3 className="text-sm font-semibold text-ink">Published notices</h3>
            <div className="mt-3 space-y-2.5">
              {store.announcements.map((a) => (
                <div key={a.id} className="rounded-lg border border-[#E2E8F0] p-3">
                  <div className="fjb"><p className="text-sm font-semibold text-ink">{a.title}</p>{a.pinned && <StatusChip status="PINNED" />}</div>
                  <p className="mt-1 line-clamp-2 meta">{a.body}</p>
                </div>
              ))}
            </div>
          </Card>
        </section>

        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center gap-2"><Ic i={MessageSquare} c="h-5 w-5 text-navy" /><h2 className="text-lg font-semibold text-ink">Employee HR queries</h2></div>
          {store.queries.length === 0 ? (
            <EmptyState title="No HR queries" description="Questions submitted via Ask HR will appear here." />
          ) : store.queries.map((q) => {
            const latest = q.messages[q.messages.length - 1];
            return (
              <Card key={q.id} padding="md">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="text-base font-semibold text-ink">{q.subject}</p><p className="meta">{q.employeeName} ({q.employeeId}) · {q.category}</p></div>
                  <StatusChip status={q.status} />
                </div>
                {latest && <p className="mt-2 sub"><strong className="text-ink">{latest.senderName}:</strong> {latest.body}</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="teal" compact onClick={() => { setRepErr(null); setReply(''); setSelQId(q.id); }}><span>Open & reply</span></Button>
                  {q.status !== 'Resolved' && (
                    <Button variant="secondary" compact onClick={() => hrService.resolveQuery(currentUser.id, q.id)}><Ic i={CheckCircle2} c="h-4 w-4 text-success" /><span>Resolve</span></Button>
                  )}
                </div>
              </Card>
            );
          })}
        </section>
      </div>

      <Modal open={activeQ !== null} title={activeQ ? `${activeQ.subject} — ${activeQ.employeeName}` : 'Reply'} onClose={() => setSelQId(null)}>
        {activeQ && (
          <div className="space-y-4">
            <div className="fjb"><span className="meta">{activeQ.employeeId} · {activeQ.category}</span><StatusChip status={activeQ.status} /></div>
            <div className="max-h-64 space-y-2.5 overflow-y-auto rounded-lg bg-cloud p-3">
              {activeQ.messages.map((m) => (
                <div key={m.id} className={`rounded-lg p-3 text-sm ${m.senderRole === 'hr' ? 'border border-teal/25 bg-[#F2FAF8]' : 'border border-[#DCE3EC] bg-white'}`}>
                  <div className="fjb meta"><strong className="text-ink">{m.senderName}</strong><span>{new Date(m.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></div>
                  <p className="mt-1 text-ink">{m.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendReply} className="space-y-3">
              {repErr && <InlineAlert tone="error">{repErr}</InlineAlert>}
              <div><label htmlFor="hr-query-reply" className="fl">Reply to {activeQ.employeeName}</label><textarea id="hr-query-reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write a clear, helpful HR response..." className="ft" /></div>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-ink"><input type="checkbox" checked={markRes} onChange={(e) => setMarkRes(e.target.checked)} className="fc" /><span>Also mark this query as Resolved</span></label>
              <div className="f-end"><Button variant="secondary" onClick={() => setSelQId(null)}>Close</Button><Button type="submit" variant="teal"><Ic i={Send} /><span>Send reply</span></Button></div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};
