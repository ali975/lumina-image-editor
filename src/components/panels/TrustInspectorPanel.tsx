import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { createTrustInspectorReport, type TrustInspectorItem, type TrustSeverity } from '../../core/trustInspector';
import { useEditorStore } from '../../store/editorStore';
import { cn } from '../../utils/cn';
import { PanelContainer } from './PanelContainer';

const severityClass: Record<TrustSeverity, string> = {
  ok: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-100',
  info: 'border-sky-400/30 bg-sky-500/10 text-sky-100',
  warning: 'border-amber-400/30 bg-amber-500/10 text-amber-100',
  critical: 'border-rose-400/30 bg-rose-500/10 text-rose-100',
};

const severityLabel: Record<TrustSeverity, string> = {
  ok: 'OK',
  info: 'Info',
  warning: 'Watch',
  critical: 'Blocker',
};

const severityIcon: Record<TrustSeverity, React.ComponentType<{ size?: number; className?: string }>> = {
  ok: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  critical: ShieldAlert,
};

const TrustItem: React.FC<{ item: TrustInspectorItem }> = ({ item }) => {
  const Icon = severityIcon[item.severity];

  return (
    <div className={cn('rounded border px-2.5 py-2', severityClass[item.severity])}>
      <div className="flex items-start gap-2">
        <Icon size={14} className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white/90">{item.label}</span>
            <span className="shrink-0 text-[9px] uppercase tracking-[0.16em] text-white/65">
              {severityLabel[item.severity]}
            </span>
          </div>
          <div className="mt-1 break-words text-[11px] text-white/90">{item.value}</div>
          <div className="mt-1 text-[11px] leading-4 text-white/70">{item.detail}</div>
        </div>
      </div>
    </div>
  );
};

const TrustSection: React.FC<{ title: string; items: TrustInspectorItem[] }> = ({ title, items }) => (
  <section className="space-y-2">
    <h4 className="border-b border-ui-700 pb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-400">
      {title}
    </h4>
    <div className="space-y-2">
      {items.map((item) => (
        <TrustItem key={item.id} item={item} />
      ))}
    </div>
  </section>
);

export const TrustInspectorPanel: React.FC = () => {
  const { documents, activeDocumentId, performanceMetrics, colorManagement, privacy, networkSecurity } = useEditorStore();
  const activeDoc = documents.find((document) => document.id === activeDocumentId);
  const report = useMemo(
    () =>
      activeDoc
        ? createTrustInspectorReport({
            document: activeDoc,
            performanceMetrics,
            colorManagement,
            privacy,
            networkSecurity,
          })
        : null,
    [activeDoc, colorManagement, networkSecurity, performanceMetrics, privacy],
  );

  if (!activeDoc || !report) {
    return (
      <PanelContainer panelId="trust" height="h-52">
        <div className="p-4 text-center text-xs text-gray-500">Open a document to inspect format, color, export and performance trust limits.</div>
      </PanelContainer>
    );
  }

  return (
    <PanelContainer panelId="trust" height="h-auto">
      <div className="space-y-4 p-3 text-xs">
        <div className={cn('rounded border px-3 py-2', severityClass[report.summarySeverity])}>
          <div className="text-[10px] uppercase tracking-[0.16em] text-white/65">Trust summary</div>
          <div className="mt-1 font-semibold text-white">{report.documentName}</div>
          <div className="mt-1 text-[11px] text-white/75">
            Review these limits before promising Photoshop, TIFF, print, AI or production-grade output.
          </div>
        </div>

        <TrustSection title="Format" items={report.format} />
        <TrustSection title="Color" items={report.color} />
        <TrustSection title="Export" items={report.export} />
        <TrustSection title="Performance" items={report.performance} />
        <TrustSection title="Privacy" items={report.privacy} />
      </div>
    </PanelContainer>
  );
};
