import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { hrService } from '../../services/hrService';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/Feedback';

export const NotificationsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { store, currentUser, unreadNotificationsCount } = useAuth();
  const navigate = useNavigate();
  if (!open || !currentUser) return null;
  const list = store.notifications.filter((n) => n.userId === currentUser.id);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40" role="dialog" aria-modal="true" aria-label="Notifications" onClick={onClose}>
      <div className="flex h-[100dvh] w-full max-w-md flex-col bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="fjb border-b border-[#DCE3EC] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-navy" strokeWidth={2} aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">Notifications</h2>
            {unreadNotificationsCount > 0 && <span className="rounded-full bg-amber/25 px-2.5 py-0.5 text-xs font-semibold text-[#784504]">{unreadNotificationsCount} unread</span>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close notifications" className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate hover:bg-cloud hover:text-ink">
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className="fjb border-b border-[#EEF2F7] bg-cloud px-5 py-2.5">
          <span className="meta">Timely alerts for requests, replies & announcements</span>
          {unreadNotificationsCount > 0 && (
            <button type="button" onClick={() => hrService.markAllNotificationsRead(currentUser.id)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-teal hover:bg-teal/10">
              <CheckCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {list.length === 0 ? (
            <EmptyState title="No notifications yet" description="Updates on leave approvals, HR replies, and branch announcements appear here." />
          ) : list.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { hrService.markNotificationRead(currentUser.id, item.id); onClose(); navigate(item.linkTo); }}
              className={`w-full rounded-card border p-3.5 text-left transition-colors ${item.read ? 'border-[#E2E8F0] bg-white hover:bg-cloud' : 'border-teal/35 bg-[#F2FAF8] hover:bg-[#E6F4F1]'}`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{item.title}</p>
                {!item.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-teal" aria-label="Unread notification" />}
              </div>
              <p className="mt-1 sub">{item.message}</p>
              <p className="mt-2 meta">{new Date(item.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
            </button>
          ))}
        </div>
        <div className="border-t border-[#DCE3EC] p-4"><Button variant="secondary" fullWidth onClick={onClose}>Close</Button></div>
      </div>
    </div>
  );
};
