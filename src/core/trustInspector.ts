import type { ColorManagementRuntimeState } from './colorManagement.ts';
import { RASTER_METADATA_POLICY } from './formatSupportPolicy.ts';
import { classifyPerformanceRisk } from './performanceRisk.ts';
import type { Document, EditorState } from '../types/editor';

export type TrustSeverity = 'ok' | 'info' | 'warning' | 'critical';

export interface TrustInspectorItem {
  id: string;
  label: string;
  value: string;
  severity: TrustSeverity;
  detail: string;
}

export interface TrustInspectorReport {
  documentId: string;
  documentName: string;
  summarySeverity: TrustSeverity;
  format: TrustInspectorItem[];
  color: TrustInspectorItem[];
  export: TrustInspectorItem[];
  performance: TrustInspectorItem[];
  privacy: TrustInspectorItem[];
}

type PerformanceMetrics = EditorState['performanceMetrics'];
type PrivacyState = EditorState['privacy'];
type NetworkSecurityState = EditorState['networkSecurity'];

const severityRank: Record<TrustSeverity, number> = {
  ok: 0,
  info: 1,
  warning: 2,
  critical: 3,
};

const maxSeverity = (items: TrustInspectorItem[]): TrustSeverity =>
  items.reduce<TrustSeverity>(
    (current, item) => (severityRank[item.severity] > severityRank[current] ? item.severity : current),
    'ok',
  );

const resolveDocumentSource = (document: Document) => {
  const firstHistoryName = document.history[0]?.name ?? '';
  if (firstHistoryName === 'Import PSD Shell') {
    return {
      label: 'PSD metadata shell',
      severity: 'critical' as const,
      detail: 'PSD headers were inspected, but original pixels, layers, masks and effects were not imported.',
    };
  }
  if (firstHistoryName === 'Import PSB Shell') {
    return {
      label: 'PSB metadata shell',
      severity: 'critical' as const,
      detail: 'PSB headers were inspected, but large-document pixels and layers were not imported.',
    };
  }
  if (firstHistoryName === 'Import TIFF Shell') {
    return {
      label: 'TIFF metadata shell',
      severity: 'critical' as const,
      detail: 'TIFF headers were inspected, but pages and raster pixels were not decoded into editable layers.',
    };
  }
  if (document.name.toLowerCase().endsWith('.lumina')) {
    return {
      label: 'Lumina project snapshot',
      severity: 'ok' as const,
      detail: 'This document is using Lumina project semantics rather than native PSD/TIFF roundtrip semantics.',
    };
  }
  if (document.name.toLowerCase().endsWith('.psdlite')) {
    return {
      label: 'Lumina psdlite snapshot',
      severity: 'info' as const,
      detail: 'This is a Lumina JSON snapshot format. It is not a native Adobe PSD file.',
    };
  }

  return {
    label: 'Editable raster document',
    severity: 'info' as const,
    detail: 'Browser-decoded RGBA pixels are editable; source EXIF, XMP and ICC metadata are not preserved.',
  };
};

const countEnabledMasks = (document: Document) =>
  document.layers.filter((layer) => layer.mask?.enabled || layer.vectorMask?.enabled).length;

const countAdjustmentLayers = (document: Document) =>
  document.layers.filter((layer) => layer.kind === 'adjustment').length;

export const createTrustInspectorReport = (input: {
  document: Document;
  performanceMetrics: PerformanceMetrics;
  colorManagement: ColorManagementRuntimeState;
  privacy: PrivacyState;
  networkSecurity: NetworkSecurityState;
}): TrustInspectorReport => {
  const { document, performanceMetrics, colorManagement, privacy, networkSecurity } = input;
  const source = resolveDocumentSource(document);
  const pixelCount = document.width * document.height;
  const largeCanvas = pixelCount >= 16_000_000;
  const heavyLayerStack = document.layers.length >= 40;
  const hasMetadataShell = source.label.includes('metadata shell');
  const performanceRisk = classifyPerformanceRisk({ document, performanceMetrics });
  const totalItems: TrustInspectorItem[] = [];

  const format: TrustInspectorItem[] = [
    {
      id: 'document-source',
      label: 'Document source',
      value: source.label,
      severity: source.severity,
      detail: source.detail,
    },
    {
      id: 'layer-semantics',
      label: 'Layer semantics',
      value: `${document.layers.length} layers, ${countAdjustmentLayers(document)} adjustments, ${countEnabledMasks(document)} masks`,
      severity: hasMetadataShell ? 'critical' : document.layers.some((layer) => layer.kind === 'smartObject') ? 'warning' : 'info',
      detail: hasMetadataShell
        ? 'Visible shell information does not mean native Photoshop/TIFF layer content is editable.'
        : 'Layer editing is Lumina-native; smart objects are placeholders unless real embedded-content editing exists.',
    },
  ];

  const color: TrustInspectorItem[] = [
    {
      id: 'working-pixels',
      label: 'Working pixels',
      value: RASTER_METADATA_POLICY.workingPixels,
      severity: 'warning',
      detail: 'Current editing is treated as browser-decoded RGBA with sRGB assumptions, not a full ICC/CMYK/LAB/16-bit production pipeline.',
    },
    {
      id: 'soft-proof',
      label: 'Soft proof',
      value: colorManagement.softProof.enabled
        ? colorManagement.softProof.targetProfile
        : colorManagement.softProof.requested
          ? 'requested but blocked'
          : 'off',
      severity: colorManagement.softProof.enabled ? 'info' : colorManagement.softProof.requested ? 'warning' : 'info',
      detail: colorManagement.softProof.warning ?? 'Soft proofing is informational until the full color pipeline exists.',
    },
  ];

  const exportItems: TrustInspectorItem[] = [
    {
      id: 'raster-export',
      label: 'Raster export',
      value: 'PNG / JPEG / WebP / AVIF through flattened canvas output',
      severity: 'info',
      detail: RASTER_METADATA_POLICY.export.note,
    },
    {
      id: 'svg-export',
      label: 'SVG export',
      value: 'Flattened raster wrapper',
      severity: 'warning',
      detail: 'SVG export embeds a flattened PNG composite; it is not editable vector scene export.',
    },
    {
      id: 'native-roundtrip',
      label: 'Native roundtrip',
      value: 'PSD / PSB / TIFF layer roundtrip unavailable',
      severity: 'critical',
      detail: 'Use Lumina project snapshots for editable sessions. Do not promise native Adobe or TIFF roundtrip yet.',
    },
  ];

  const performance: TrustInspectorItem[] = [
    {
      id: 'performance-risk',
      label: 'Performance risk',
      value: `${performanceRisk.level.toUpperCase()} (${performanceRisk.score})`,
      severity: performanceRisk.level === 'critical' ? 'critical' : performanceRisk.level === 'high' ? 'warning' : performanceRisk.level === 'watch' ? 'info' : 'ok',
      detail: performanceRisk.summary,
    },
    {
      id: 'composite-path',
      label: 'Composite path',
      value: performanceMetrics.compositePath.toUpperCase(),
      severity: performanceMetrics.compositePath === 'gpu' ? 'info' : 'warning',
      detail: 'The document compositor is currently CPU-oriented; large stacks can trigger full-canvas work.',
    },
    {
      id: 'document-size',
      label: 'Document size',
      value: `${document.width} x ${document.height}px (${(pixelCount / 1_000_000).toFixed(1)} MP)`,
      severity: largeCanvas ? 'warning' : 'ok',
      detail: largeCanvas
        ? 'Large canvas dimensions can increase redraw, history and export latency.'
        : 'Canvas dimensions are within the normal lightweight editing range.',
    },
    {
      id: 'layer-load',
      label: 'Layer load',
      value: `${document.layers.length} layers / ${performanceMetrics.tileCount} tiles / ${performanceMetrics.estimatedMemoryMb.toFixed(1)} MB estimated`,
      severity: heavyLayerStack || performanceMetrics.estimatedMemoryMb >= 512 ? 'warning' : 'info',
      detail: 'Layer count, tile count and estimated memory are early risk indicators, not a hard production guarantee.',
    },
    {
      id: 'preview-lod',
      label: 'Preview quality',
      value: performanceMetrics.previewLodTier,
      severity: performanceMetrics.previewLodTier === 'full' ? 'ok' : 'info',
      detail: 'Interaction preview can use lower LOD for responsiveness; final output should be validated separately.',
    },
  ];

  const privacyItems: TrustInspectorItem[] = [
    {
      id: 'sensitive-mode',
      label: 'Sensitive mode',
      value: privacy.sensitiveContentMode ? 'on' : 'off',
      severity: privacy.sensitiveContentMode ? 'ok' : 'info',
      detail: privacy.sensitiveContentMode
        ? 'Persistent recovery snapshots and disk tile cache are blocked for sensitive content.'
        : 'Local recovery and disk tile cache may be allowed unless sensitive mode is enabled.',
    },
    {
      id: 'network',
      label: 'Network',
      value: networkSecurity.lastBlockedReason ? 'blocked unsafe link' : 'no background network indicated',
      severity: networkSecurity.lastBlockedReason ? 'warning' : 'ok',
      detail: networkSecurity.lastBlockedReason ?? 'No background network dependency is required for normal editing.',
    },
    {
      id: 'ai-runtime',
      label: 'AI runtime',
      value: 'disabled by default',
      severity: 'ok',
      detail: 'AI and automation should remain opt-in and visibly local or remote before any operation runs.',
    },
  ];

  totalItems.push(...format, ...color, ...exportItems, ...performance, ...privacyItems);

  return {
    documentId: document.id,
    documentName: document.name,
    summarySeverity: maxSeverity(totalItems),
    format,
    color,
    export: exportItems,
    performance,
    privacy: privacyItems,
  };
};
