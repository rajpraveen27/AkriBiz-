import React, { useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { InlineAlert } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';

export const AdminSettingsPage: React.FC = () => {
  const { currentUser, store, resetDemoData } = useAuth();
  const [maxFailedAttempts, setMaxFailedAttempts] = useState(store.settings.maxFailedAttempts);
  const [approvalSlaDays, setApprovalSlaDays] = useState(store.settings.approvalSlaDays);
  const [dpdpConsentRequired, setDpdpConsentRequired] = useState(store.settings.dpdpConsentRequired);
  const [message, setMessage] = useState<string | null>(null);
  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (hrService.updateSettings(currentUser.id, { maxFailedAttempts, approvalSlaDays, dpdpConsentRequired }).ok) {
      setMessage('System security and governance settings saved.');
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="h-main">System Settings</h1>
        <p className="sub">Configure authentication lockout thresholds, DPDP consent, and prototype data controls.</p>
      </div>
      {message && <InlineAlert tone="success">{message}</InlineAlert>}
      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lock-attempts" className="fl">Failed password lockout threshold</label>
              <select id="lock-attempts" value={maxFailedAttempts} onChange={(e) => setMaxFailedAttempts(Number(e.target.value))} className="fi">
                <option value={3}>3 failed attempts (recommended)</option>
                <option value={5}>5 failed attempts</option>
              </select>
            </div>
            <div>
              <label htmlFor="sla-days" className="fl">New user approval notice (working days)</label>
              <select id="sla-days" value={approvalSlaDays} onChange={(e) => setApprovalSlaDays(Number(e.target.value))} className="fi">
                <option value={1}>1 working day</option>
                <option value={2}>2 working days</option>
              </select>
            </div>
          </div>
          <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#DCE3EC] p-3.5">
            <div>
              <p className="text-sm font-semibold text-ink">Require DPDP Act 2023 privacy consent</p>
              <p className="meta">Enforce explicit Privacy Policy consent during employee self-registration.</p>
            </div>
            <input type="checkbox" checked={dpdpConsentRequired} onChange={(e) => setDpdpConsentRequired(e.target.checked)} className="fc" />
          </label>
          <Button type="submit" variant="primary" fullWidth><Save className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Save system settings</span></Button>
        </form>
      </Card>
      <Card padding="lg" className="space-y-3 border-[#F2A93B]/60 bg-[#FFFDF7]">
        <h2 className="text-base font-semibold text-ink">Demo prototype controls</h2>
        <p className="sub">Reset all localStorage data back to the original Noida branch pilot seed (signs out active session).</p>
        <Button variant="secondary" onClick={resetDemoData}><RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" /><span>Reset demo data to defaults</span></Button>
      </Card>
    </div>
  );
};
