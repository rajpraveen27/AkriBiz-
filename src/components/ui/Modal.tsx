import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode; maxWidthClass?: string }> = ({ open, title, onClose, children, maxWidthClass = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title" onClick={onClose}>
      <div className={`w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-card sm:p-6`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 fjb border-b border-[#E5EAF1] pb-3">
          <h2 id="modal-title" className="text-lg font-semibold text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="inline-flex h-12 w-12 items-center justify-center rounded-lg text-slate hover:bg-cloud hover:text-ink">
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
