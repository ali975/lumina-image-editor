import React from 'react';
import { AlertTriangle, Info, XCircle } from 'lucide-react';
import { resolvePanelAlertNotice } from '../../core/panelAlertPolicy';
import { cn } from '../../utils/cn';

interface PanelNoticeProps {
  message: string | null;
  onDismiss?: () => void;
}

export const PanelNotice: React.FC<PanelNoticeProps> = ({ message, onDismiss }) => {
  const notice = resolvePanelAlertNotice(message);
  if (!notice) {
    return null;
  }

  const Icon = notice.severity === 'error' ? XCircle : notice.severity === 'warning' ? AlertTriangle : Info;

  return (
    <div
      className={cn(
        'border-b px-3 py-2 text-[11px]',
        notice.severity === 'error' && 'border-rose-400/30 bg-rose-500/10 text-rose-100',
        notice.severity === 'warning' && 'border-amber-400/30 bg-amber-500/10 text-amber-100',
        notice.severity === 'info' && 'border-sky-400/30 bg-sky-500/10 text-sky-100',
      )}
    >
      <div className="flex items-start gap-2">
        <Icon size={13} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{notice.title}</div>
          <div className="mt-0.5 text-white/90">{notice.message}</div>
          <div className="mt-1 text-white/75">{notice.action}</div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded border border-white/15 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.16em] text-white/80 hover:bg-white/10"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
};
