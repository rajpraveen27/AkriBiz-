import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Ic, InlineAlert } from '../../components/ui/Feedback';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';

export const HrSettingsPage: React.FC = () => {
  const { currentUser, store } = useAuth();
  const [rem, setRem] = useState(store.settings.hrLeaveReminders);
  const [sla, setSla] = useState(store.settings.hrQuerySlaHours);
  const [saved, setSaved] = useState(false);
  if (!currentUser) return null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (hrService.updateSettings(currentUser.id, { hrLeaveReminders: rem, hrQuerySlaHours: sla }).ok) setSaved(true);
  };

  return (
    <div className="max-w-xl space-y-5">
      <div><h1 className="h-main">Branch HR Settings</h1><p className="sub">Notification and SLA preferences for Noida branch HR operations.</p></div>
      {saved && <InlineAlert tone="success">HR branch preferences updated.</InlineAlert>}
      <Card padding="lg">
        <form onSubmit={save} className="space-y-4">
          <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#DCE3EC] p-3.5">
            <div><p className="text-sm font-semibold text-ink">Leave decision reminders</p><p className="meta">Notify HR Manager when requests wait longer than 24 hours.</p></div>
            <input type="checkbox" checked={rem} onChange={(e) => { setRem(e.target.checked); setSaved(false); }} className="fc" />
          </label>
          <div>
            <label htmlFor="sla-hours" className="fl">HR query target resolution window (hours)</label>
            <select id="sla-hours" value={sla} onChange={(e) => { setSla(Number(e.target.value)); setSaved(false); }} className="fi">
              <option value={24}>24 hours (1 working day)</option>
              <option value={48}>48 hours (2 working days — Pilot KPI)</option>
              <option value={72}>72 hours (3 working days)</option>
            </select>
          </div>
          <Button type="submit" variant="primary" fullWidth><Ic i={Save} /><span>Save HR preferences</span></Button>
        </form>
      </Card>
    </div>
  );
};
