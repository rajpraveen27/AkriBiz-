import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, RefreshCw, Shield, UserCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { DemoDataBadge, F, Ic, InlineAlert } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { Role } from '../../types/hr';

const HOME: Record<Role, string> = { employee: '/employee/home', hr: '/hr/dashboard', admin: '/admin/users' };
const DEMOS: [Role, string, string, string, string][] = [
  ['employee', 'Sagun · Emp', 'Sagun', 'sagun@akribiz.com · Employee (Noida)', 'text-teal'],
  ['hr', 'Rohit · HR', 'Rohit Sharma', 'rohit.sharma@akribiz.com · HR Manager (Noida)', 'text-navy'],
  ['admin', 'Amit · Admin', 'Amit', 'amit.admin@akribiz.com · Administrator', 'text-navy'],
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { switchDemoRole, resetDemoData } = useAuth();
  const [id, setId] = useState('sagun@akribiz.com');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [ssoOpen, setSsoOpen] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpId, setOtpId] = useState('');
  const [otpStep, setOtpStep] = useState<'request' | 'verify'>('request');
  const [otpHint, setOtpHint] = useState('');
  const [masked, setMasked] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPw, setNewPw] = useState('');
  const [otpErr, setOtpErr] = useState<string | null>(null);

  const onLogin = (e: React.FormEvent) => {
    e.preventDefault(); setErr(null); setMsg(null);
    const res = hrService.login(id, pw);
    if (!res.ok || !res.data) return setErr(res.error ?? 'Unable to sign in.');
    navigate(HOME[res.data.role]);
  };
  const onSwitch = (r: Role) => {
    setErr(null); setMsg(null);
    const res = switchDemoRole(r);
    if (!res.ok) return setErr(res.error ?? 'Could not switch demo account.');
    navigate(HOME[r]);
  };
  const onSso = (r: Role) => {
    const res = hrService.loginWithSso(r); setSsoOpen(false);
    if (!res.ok || !res.data) return setErr(res.error ?? 'Simulated Microsoft SSO sign-in failed.');
    navigate(HOME[res.data.role]);
  };
  const onReqOtp = (e: React.FormEvent) => {
    e.preventDefault(); setOtpErr(null);
    const res = hrService.requestPasswordResetOtp(otpId);
    if (!res.ok || !res.data) return setOtpErr(res.error ?? 'Could not locate account.');
    setOtpHint(res.data.demoOtp); setMasked(res.data.maskedTarget); setOtpStep('verify');
  };
  const onVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault(); setOtpErr(null);
    const res = hrService.resetPasswordWithOtp(otpId, otpCode, newPw);
    if (!res.ok) return setOtpErr(res.error ?? 'OTP verification failed.');
    setOtpOpen(false); setOtpStep('request'); setOtpCode(''); setNewPw(''); setPw(''); setErr(null);
    setMsg('Password updated and account unlocked. Sign in with your new password.');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cloud px-4 py-8">
      <div className="w-full max-w-[420px] space-y-4">
        <div className="flex justify-center"><DemoDataBadge /></div>
        <Card padding="lg">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy font-heading text-2xl font-bold text-white" aria-hidden="true">A</div>
            <h1 className="mt-4 h-main">Akribiz HR Connect</h1>
            <p className="mt-1 sub">Sign in to continue</p>
          </div>
          <form onSubmit={onLogin} className="mt-6 space-y-4" noValidate>
            {err && <InlineAlert tone="error" title="Sign-in issue">{err}</InlineAlert>}
            {msg && <InlineAlert tone="success" title="Success">{msg}</InlineAlert>}
            <F id="login-id" label="Employee ID / work email"><input id="login-id" type="text" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} placeholder="name@akribiz.com or AKB-0142" className="fi" /></F>
            <div>
              <label htmlFor="login-password" className="fl">Password</label>
              <div className="relative mt-1.5">
                <input id="login-password" type={showPw ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Enter password (demo: Password123)" className="fi mt-0 pr-20" />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="pw-btn">{showPw ? <><Ic i={EyeOff} /><span>Hide</span></> : <><Ic i={Eye} /><span>Show</span></>}</button>
              </div>
              <div className="mt-1 flex justify-end"><button type="button" onClick={() => { setOtpId(id); setOtpStep('request'); setOtpErr(null); setOtpOpen(true); }} className="inline-flex min-h-[40px] items-center text-xs font-semibold text-teal hover:underline">Forgot password?</button></div>
            </div>
            <Button type="submit" variant="primary" fullWidth>Sign in</Button>
            <div className="relative flex items-center py-1"><div className="flex-grow border-t border-[#E2E8F0]" /><span className="mx-3 text-xs font-medium text-slate">or</span><div className="flex-grow border-t border-[#E2E8F0]" /></div>
            <Button type="button" variant="secondary" fullWidth onClick={() => setSsoOpen(true)}><Ic i={Shield} c="h-4 w-4 text-navy" /><span>Continue with Microsoft SSO</span></Button>
            <div className="pt-2 text-center"><p className="text-sm text-ink">New employee? <Link to="/register" className="font-semibold text-teal hover:underline">Register here</Link></p><p className="mt-2 meta">Role-based access · data privacy protected</p></div>
          </form>
        </Card>

        <Card padding="md" className="bg-[#FAFBFD]">
          <div className="fjb">
            <div><h2 className="text-sm font-semibold text-navy">Quick Demo Role Switcher</h2><p className="meta">Password for all demo accounts: <code className="font-semibold text-ink">Password123</code></p></div>
            <button type="button" onClick={() => { resetDemoData(); setErr(null); setMsg('Demo data reset to initial Noida branch state.'); }} className="inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate hover:bg-cloud hover:text-ink" title="Reset localStorage demo data"><Ic i={RefreshCw} c="h-3.5 w-3.5" /><span>Reset</span></button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {DEMOS.map(([r, chip, , , ic]) => (
              <Button key={r} variant="secondary" compact onClick={() => onSwitch(r)} className="justify-start sm:justify-center text-xs"><Ic i={UserCheck} c={`h-4 w-4 ${ic}`} /><span>{chip}</span></Button>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={ssoOpen} title="Microsoft SSO (Simulated)" onClose={() => setSsoOpen(false)}>
        <div className="space-y-4">
          <InlineAlert tone="info" title="Simulated Entra ID / Microsoft 365 Sign-In">This prototype simulates Microsoft SSO for Akribiz Business Solution. Choose a verified company account below to continue.</InlineAlert>
          <div className="space-y-2">
            {DEMOS.map(([r, , name, sub]) => (
              <button key={r} type="button" onClick={() => onSso(r)} className="row-btn"><div><p className="text-sm font-semibold text-ink">{name}</p><p className="meta">{sub}</p></div><span className="text-xs font-semibold text-teal">Continue</span></button>
            ))}
          </div>
        </div>
      </Modal>

      <Modal open={otpOpen} title="Reset password via OTP (Demo)" onClose={() => setOtpOpen(false)}>
        {otpStep === 'request' ? (
          <form onSubmit={onReqOtp} className="space-y-4">
            <p className="sub">Enter your Employee ID or work email. We will generate a simulated 6-digit OTP so you can reset your password and unlock your account without calling HR.</p>
            {otpErr && <InlineAlert tone="error">{otpErr}</InlineAlert>}
            <F id="otp-identifier" label="Employee ID or work email"><input id="otp-identifier" type="text" required value={otpId} onChange={(e) => setOtpId(e.target.value)} placeholder="AKB-0142 or sagun@akribiz.com" className="fi" /></F>
            <div className="f-end"><Button variant="secondary" onClick={() => setOtpOpen(false)}>Cancel</Button><Button type="submit" variant="primary"><Ic i={KeyRound} /><span>Send demo OTP</span></Button></div>
          </form>
        ) : (
          <form onSubmit={onVerifyOtp} className="space-y-4">
            <InlineAlert tone="info" title="Simulated OTP generated">Sent to <strong>{masked}</strong>. Demo OTP code: <strong className="font-mono">{otpHint}</strong></InlineAlert>
            {otpErr && <InlineAlert tone="error">{otpErr}</InlineAlert>}
            <F id="otp-code" label="6-digit OTP"><input id="otp-code" type="text" inputMode="numeric" required value={otpCode} onChange={(e) => setOtpCode(e.target.value)} placeholder="Enter 482910" className="fi" /></F>
            <F id="otp-new-pw" label="New password (min. 8 characters)"><input id="otp-new-pw" type="password" required minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="At least 8 characters" className="fi" /></F>
            <div className="f-end"><Button variant="secondary" onClick={() => setOtpStep('request')}>Back</Button><Button type="submit" variant="primary">Verify & reset password</Button></div>
          </form>
        )}
      </Modal>
    </div>
  );
};
