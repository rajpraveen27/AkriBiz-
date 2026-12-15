import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Info } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { hrService } from '../../services/hrService';

export const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ fullName: string; employeeId: string } | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!consent) return setErr('Please agree to the Privacy Policy before requesting access.');
    const res = hrService.register({ fullName, employeeId, workEmail, mobile, password });
    if (!res.ok || !res.data) return setErr(res.error ?? 'Could not submit registration.');
    setDone({ fullName: res.data.fullName, employeeId: res.data.employeeId });
  };

  const inputs: [string, string, string, string, (v: string) => void, string, string?][] = [
    ['reg-name', 'Full name', 'text', fullName, setFullName, 'As per company records'],
    ['reg-emp-id', 'Employee ID', 'text', employeeId, setEmployeeId, 'e.g. AKB-0123', 'Use your Navision Employee ID format (AKB-0123).'],
    ['reg-email', 'Work email', 'email', workEmail, setWorkEmail, 'name@akribiz.com'],
    ['reg-mobile', 'Mobile number', 'tel', mobile, setMobile, '+91 XXXXX XXXXX'],
  ];

  return (
    <div className="min-h-screen bg-cloud pb-10">
      <header className="bg-navy text-white">
        <div className="mx-auto flex min-h-[60px] max-w-[480px] items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Link to="/login" aria-label="Back to sign in" className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-white hover:bg-white/10"><ArrowLeft className="h-5 w-5" strokeWidth={2} /></Link>
            <h1 className="font-heading text-lg font-semibold text-white">Create account</h1>
          </div>
          <DemoDataBadge compact />
        </div>
      </header>

      <div className="mx-auto mt-4 max-w-[480px] px-4">
        <Card padding="lg">
          {done ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E6F4EC] text-success"><Ic i={CheckCircle2} c="h-8 w-8" /></div>
              <h2 className="font-heading text-xl font-semibold text-ink">Access request submitted</h2>
              <p className="sub">Thank you, <strong>{done.fullName}</strong> ({done.employeeId}). Your account is now queued for the Administrator to review and activate (about 1 working day).</p>
              <InlineAlert tone="info" title="Test the connected flow right now">Sign in with the <strong>Amit (Admin)</strong> demo account on the Login screen to approve this request under <strong>Users</strong>, then return and sign in.</InlineAlert>
              <Link to="/login" className="block"><Button variant="primary" fullWidth>Return to sign in</Button></Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4" noValidate>
              {err && <InlineAlert tone="error" title="Check your details">{err}</InlineAlert>}
              {inputs.map(([id, label, type, val, setter, ph, help]) => (
                <div key={id}>
                  <label htmlFor={id} className="fl">{label}</label>
                  <input id={id} type={type} value={val} onChange={(e) => setter(e.target.value)} placeholder={ph} aria-describedby={help ? `${id}-help` : undefined} className="fi" />
                  {help && <p id={`${id}-help`} className="mt-1 meta">{help}</p>}
                </div>
              ))}
              <div>
                <label htmlFor="reg-password" className="fl">Create password</label>
                <div className="relative mt-1.5">
                  <input id="reg-password" type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 8 characters" className="fi mt-0 pr-20" />
                  <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="pw-btn">
                    {showPw ? <><Ic i={EyeOff} /><span>Hide</span></> : <><Ic i={Eye} /><span>Show</span></>}
                  </button>
                </div>
              </div>
              <div className="flex items-start gap-3 pt-1">
                <input id="reg-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="fc mt-1" />
                <label htmlFor="reg-consent" className="text-sm text-ink">I agree to the <button type="button" onClick={() => setPrivacyOpen(true)} className="font-semibold text-teal underline">Privacy Policy</button></label>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-[#F2A93B]/60 bg-[#FEF6E6] p-3 text-xs leading-relaxed text-[#6B3E03]">
                <Ic i={Info} c="mt-0.5 h-4 w-4 shrink-0" /><span>Your account is activated after Admin approval (about 1 working day)</span>
              </div>
              <Button type="submit" variant="primary" fullWidth>Request access</Button>
            </form>
          )}
        </Card>
      </div>

      <Modal open={privacyOpen} title="Privacy & Data Protection Notice" onClose={() => setPrivacyOpen(false)}>
        <div className="space-y-3 sub">
          <p>Akribiz HR Connect handles employee identification, leave, attendance, and HR query data exclusively for internal HR self-service at Akribiz Business Solution in alignment with India&apos;s Digital Personal Data Protection Act, 2023.</p>
          <p>Microsoft Dynamics NAV (Navision) remains the authoritative master record. Profile changes are limited to employee-permitted contact fields; employment and payroll fields remain HR-only.</p>
          <Button variant="primary" fullWidth onClick={() => setPrivacyOpen(false)}>Got it</Button>
        </div>
      </Modal>
    </div>
  );
};
