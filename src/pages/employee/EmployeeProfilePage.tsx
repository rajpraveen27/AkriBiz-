import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, FileText, Lock, LogOut, Pencil, TrendingUp } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { EmployeeDocument, Role } from '../../types/hr';

type ProfileTab = 'Personal' | 'Employment' | 'Documents';

export const EmployeeProfilePage: React.FC = () => {
  const { currentUser, store, logout, switchDemoRole } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<ProfileTab>('Personal');
  const [editing, setEditing] = useState(false);
  const [mobile, setMobile] = useState('');
  const [personalEmail, setPersonalEmail] = useState('');
  const [address, setAddress] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<EmployeeDocument | null>(null);

  useEffect(() => {
    if (currentUser) {
      setMobile(currentUser.mobile); setPersonalEmail(currentUser.personalEmail);
      setAddress(currentUser.address); setEmergencyContact(currentUser.emergencyContact);
    }
  }, [currentUser]);
  if (!currentUser) return null;

  const docs = store.employeeDocuments[currentUser.id] ?? store.employeeDocuments['usr-sagun'] ?? [];
  const fields: [string, string, string, string, (v: string) => void, string, string][] = [
    ['prof-mobile', 'Mobile number', 'tel', mobile, setMobile, currentUser.mobile, 'Edit mobile number'],
    ['prof-email', 'Personal email', 'email', personalEmail, setPersonalEmail, currentUser.personalEmail || 'Not added', 'Edit personal email'],
    ['prof-address', 'Address', 'text', address, setAddress, currentUser.address, 'Edit address'],
    ['prof-emergency', 'Emergency contact', 'text', emergencyContact, setEmergencyContact, currentUser.emergencyContact, 'Edit emergency contact'],
  ];

  const onSave = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setOkMsg(null);
    const res = hrService.updatePermittedProfile(currentUser.id, { mobile, personalEmail, address, emergencyContact });
    if (!res.ok) return setErr(res.error ?? 'Could not save details.');
    setEditing(false); setOkMsg('Updated permitted personal details.');
  };
  const switchRole = (r: Role) => {
    if (switchDemoRole(r).ok) navigate(r === 'hr' ? '/hr/dashboard' : r === 'admin' ? '/admin/users' : '/employee/home');
  };

  return (
    <div className="mx-auto max-w-3xl sp5 pb-6">
      <Card padding="none" className="overflow-hidden">
        <div className="bg-navy px-5 py-6 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/75">My profile</p>
          <div className="mx-auto mt-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/40 bg-white font-heading text-2xl font-bold text-navy">{currentUser.fullName.charAt(0).toUpperCase()}</div>
          <h1 className="mt-3 font-heading text-xl font-semibold text-white">{currentUser.fullName}</h1>
          <p className="mt-0.5 text-sm text-white/80">Employee ID: {currentUser.employeeId} · {currentUser.branch} branch</p>
        </div>

        <div className="border-b border-[#DCE3EC] bg-cloud p-2">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-white p-1" role="tablist" aria-label="Profile sections">
            {(['Personal', 'Employment', 'Documents'] as ProfileTab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); setEditing(false); }} className={`min-h-[44px] rounded-md text-xs font-semibold sm:text-sm ${tab === t ? 'bg-teal text-white' : 'text-slate hover:bg-cloud hover:text-ink'}`}>{t}</button>
            ))}
          </div>
        </div>

        <div className="p-5">
          {okMsg && <div className="mb-4"><InlineAlert tone="success">{okMsg}</InlineAlert></div>}
          {err && <div className="mb-4"><InlineAlert tone="error">{err}</InlineAlert></div>}

          {tab === 'Personal' && (
            <form onSubmit={onSave} className="space-y-4">
              <div className="divide-y divide-[#EEF2F7]">
                {fields.map(([id, label, type, val, setter, display, aria]) => (
                  <div key={id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0 flex-1">
                      <label htmlFor={id} className="block meta font-medium">{label}</label>
                      {editing ? <input id={id} type={type} value={val} onChange={(e) => setter(e.target.value)} className="fi-sm" /> : <p className="mt-0.5 text-sm font-medium text-ink">{display}</p>}
                    </div>
                    {!editing && <button type="button" onClick={() => setEditing(true)} aria-label={aria} className="btn-sq"><Pencil className="h-4 w-4" strokeWidth={2} /></button>}
                  </div>
                ))}
                <div className="fjb py-3">
                  <div><p className="meta font-medium">Date of joining</p><p className="mt-0.5 text-sm font-medium text-ink">{currentUser.dateOfJoining}</p></div>
                  <span className="tag-hr"><Ic i={Lock} c="h-3.5 w-3.5" /><span>HR only</span></span>
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-full border border-[#1E7B45]/25 bg-[#E6F4EC] px-4 py-2 text-xs font-semibold text-[#1E7B45]">
                <Ic i={CheckCircle2} /><span>Synced from Navision (demo) · {currentUser.navisionLastSyncedAt}</span>
              </div>
              {editing ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button variant="secondary" fullWidth onClick={() => { setEditing(false); setErr(null); setMobile(currentUser.mobile); setPersonalEmail(currentUser.personalEmail); setAddress(currentUser.address); setEmergencyContact(currentUser.emergencyContact); }}>Cancel</Button>
                  <Button type="submit" variant="primary" fullWidth>Save permitted details</Button>
                </div>
              ) : (
                <Button variant="primary" fullWidth onClick={() => setEditing(true)}>Edit permitted details</Button>
              )}
            </form>
          )}

          {tab === 'Employment' && (
            <div className="space-y-4">
              <div className="divide-y divide-[#EEF2F7]">
                {[['Work email', currentUser.workEmail], ['Branch', `${currentUser.branch} branch`], ['Department', currentUser.department], ['Designation', currentUser.designation], ['Reporting manager', currentUser.managerName], ['Employment type', currentUser.employmentType], ['Date of joining', currentUser.dateOfJoining]].map(([l, v]) => (
                  <div key={l} className="fjb py-3">
                    <div><p className="meta font-medium">{l}</p><p className="mt-0.5 text-sm font-medium text-ink">{v}</p></div>
                    <span className="tag-hr"><Ic i={Lock} c="h-3.5 w-3.5" /><span>HR only</span></span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2">
                <Link to="/employee/performance"><Button variant="secondary" fullWidth><Ic i={TrendingUp} c="h-4 w-4 text-teal" /><span>Performance review</span></Button></Link>
                <Link to="/employee/onboarding"><Button variant="secondary" fullWidth><Ic i={ClipboardCheck} c="h-4 w-4 text-navy" /><span>Onboarding checklist</span></Button></Link>
              </div>
            </div>
          )}

          {tab === 'Documents' && (
            <div className="space-y-3">
              <p className="meta">HR-verified employee documents synced read-only from Navision (demo).</p>
              {docs.map((doc) => (
                <div key={doc.id} className="fjb flex-wrap gap-3 rounded-lg border border-[#DCE3EC] p-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8] text-navy"><Ic i={FileText} c="h-5 w-5" /></div>
                    <div><p className="text-sm font-semibold text-ink">{doc.title}</p><p className="meta">{doc.category} · Updated {doc.updatedAt} · {doc.source}</p></div>
                  </div>
                  <Button variant="secondary" compact onClick={() => setPreviewDoc(doc)}>View info</Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card padding="md">
        <div className="fjb flex-wrap gap-3">
          <div><h2 className="text-sm font-semibold text-ink">Demo session & role switcher</h2><p className="meta">Switch roles to verify HR & Admin connected flows.</p></div>
          <Button variant="secondary" compact onClick={() => { logout(); navigate('/login'); }}><Ic i={LogOut} c="h-4 w-4 text-danger" /><span>Sign out</span></Button>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([['employee', 'Sagun (Employee)'], ['hr', 'Rohit Sharma (HR)'], ['admin', 'Amit (Admin)']] as const).map(([r, l]) => (
            <Button key={r} variant="secondary" compact onClick={() => switchRole(r)}>{l}</Button>
          ))}
        </div>
      </Card>

      <Modal open={previewDoc !== null} title={previewDoc?.title ?? 'Document'} onClose={() => setPreviewDoc(null)}>
        {previewDoc && (
          <div className="space-y-4">
            <InlineAlert tone="info" title={previewDoc.source}>Category: <strong>{previewDoc.category}</strong> · Last verified: <strong>{previewDoc.updatedAt}</strong></InlineAlert>
            <p className="sub">Master document records are stored in Akribiz Dynamics NAV and surfaced here read-only for employee reference.</p>
            <Button variant="primary" fullWidth onClick={() => setPreviewDoc(null)}>Close</Button>
          </div>
        )}
      </Modal>
    </div>
  );
};
