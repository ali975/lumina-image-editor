import type { Document, EditorState } from '../types/editor';

export type PerformanceRiskLevel = 'ok' | 'watch' | 'high' | 'critical';

export interface PerformanceRiskReason {
  id: string;
  level: PerformanceRiskLevel;
  label: string;
  detail: string;
}

export interface PerformanceRiskReport {
  level: PerformanceRiskLevel;
  score: number;
  reasons: PerformanceRiskReason[];
  summary: string;
}

type PerformanceMetrics = EditorState['performanceMetrics'];

const levelRank: Record<PerformanceRiskLevel, number> = {
  ok: 0,
  watch: 1,
  high: 2,
  critical: 3,
};

const levelScore: Record<PerformanceRiskLevel, number> = {
  ok: 0,
  watch: 1,
  high: 3,
  critical: 5,
};

const maxLevel = (reasons: PerformanceRiskReason[]): PerformanceRiskLevel =>
  reasons.reduce<PerformanceRiskLevel>(
    (current, reason) => (levelRank[reason.level] > levelRank[current] ? reason.level : current),
    'ok',
  );

const createReason = (
  id: string,
  level: PerformanceRiskLevel,
  label: string,
  detail: string,
): PerformanceRiskReason => ({
  id,
  level,
  label,
  detail,
});

export const classifyPerformanceRisk = (input: {
  document: Document;
  performanceMetrics: PerformanceMetrics;
}): PerformanceRiskReport => {
  const { document, performanceMetrics } = input;
  const megapixels = (document.width * document.height) / 1_000_000;
  const layerCount = document.layers.length;
  const reasons: PerformanceRiskReason[] = [];

  if (megapixels >= 64) {
    reasons.push(createReason(
      'canvas-size',
      'critical',
      'Very large canvas',
      `${megapixels.toFixed(1)} MP can make full-canvas compositing, history and export expensive.`,
    ));
  } else if (megapixels >= 24) {
    reasons.push(createReason(
      'canvas-size',
      'high',
      'Large canvas',
      `${megapixels.toFixed(1)} MP is above the safe lightweight editing range.`,
    ));
  } else if (megapixels >= 12) {
    reasons.push(createReason(
      'canvas-size',
      'watch',
      'Medium-large canvas',
      `${megapixels.toFixed(1)} MP may need preview LOD during interaction.`,
    ));
  }

  if (layerCount >= 120) {
    reasons.push(createReason(
      'layer-count',
      'critical',
      'Very deep layer stack',
      `${layerCount} layers can amplify recomposite and panel costs.`,
    ));
  } else if (layerCount >= 60) {
    reasons.push(createReason(
      'layer-count',
      'high',
      'Deep layer stack',
      `${layerCount} layers may trigger sluggish redraws.`,
    ));
  } else if (layerCount >= 30) {
    reasons.push(createReason(
      'layer-count',
      'watch',
      'Growing layer stack',
      `${layerCount} layers should be monitored as effects and masks are added.`,
    ));
  }

  if (performanceMetrics.estimatedMemoryMb >= 1024) {
    reasons.push(createReason(
      'memory',
      'critical',
      'High estimated memory',
      `${performanceMetrics.estimatedMemoryMb.toFixed(1)} MB estimated tile/preview memory can destabilize long sessions.`,
    ));
  } else if (performanceMetrics.estimatedMemoryMb >= 512) {
    reasons.push(createReason(
      'memory',
      'high',
      'Elevated estimated memory',
      `${performanceMetrics.estimatedMemoryMb.toFixed(1)} MB estimated memory can increase GC and cache pressure.`,
    ));
  } else if (performanceMetrics.estimatedMemoryMb >= 256) {
    reasons.push(createReason(
      'memory',
      'watch',
      'Moderate estimated memory',
      `${performanceMetrics.estimatedMemoryMb.toFixed(1)} MB should stay visible during complex edits.`,
    ));
  }

  if (performanceMetrics.lastFrameMs >= 100 || performanceMetrics.longFrameCount >= 20) {
    reasons.push(createReason(
      'frame-time',
      'critical',
      'Long frame pressure',
      `${performanceMetrics.lastFrameMs.toFixed(2)}ms last frame with ${performanceMetrics.longFrameCount} long frames.`,
    ));
  } else if (performanceMetrics.lastFrameMs >= 50 || performanceMetrics.longFrameCount >= 5) {
    reasons.push(createReason(
      'frame-time',
      'high',
      'Frame budget exceeded',
      `${performanceMetrics.lastFrameMs.toFixed(2)}ms last frame indicates visible jank risk.`,
    ));
  } else if (performanceMetrics.lastFrameMs >= 25 || performanceMetrics.jankCount >= 5) {
    reasons.push(createReason(
      'frame-time',
      'watch',
      'Frame budget watch',
      `${performanceMetrics.lastFrameMs.toFixed(2)}ms last frame is above the 60 FPS comfort target.`,
    ));
  }

  if (performanceMetrics.previewLodTier === 'quarter') {
    reasons.push(createReason(
      'preview-lod',
      'high',
      'Quarter-resolution preview',
      'Interaction preview has already reduced quality to protect responsiveness.',
    ));
  } else if (performanceMetrics.previewLodTier === 'half') {
    reasons.push(createReason(
      'preview-lod',
      'watch',
      'Half-resolution preview',
      'Interaction preview is reduced; final output should be validated after edits.',
    ));
  }

  if (performanceMetrics.compositePath === 'cpu' && (megapixels >= 12 || layerCount >= 30)) {
    reasons.push(createReason(
      'cpu-composite',
      'watch',
      'CPU compositing path',
      'The current document is large enough that CPU-oriented compositing should be treated as a risk signal.',
    ));
  }

  if (performanceMetrics.tileCount >= 800) {
    reasons.push(createReason(
      'tile-count',
      'high',
      'High tile count',
      `${performanceMetrics.tileCount} allocated tiles can increase cache and persistence pressure.`,
    ));
  } else if (performanceMetrics.tileCount >= 300) {
    reasons.push(createReason(
      'tile-count',
      'watch',
      'Tile count watch',
      `${performanceMetrics.tileCount} allocated tiles should stay visible during edits.`,
    ));
  }

  if (reasons.length === 0) {
    reasons.push(createReason(
      'baseline',
      'ok',
      'Lightweight editing range',
      'No current performance signal exceeds the watch thresholds.',
    ));
  }

  const level = maxLevel(reasons);
  const score = reasons.reduce((total, reason) => total + levelScore[reason.level], 0);
  const activeReasons = reasons.filter((reason) => reason.level !== 'ok');
  const summary = activeReasons.length === 0
    ? 'Performance risk OK.'
    : `${level.toUpperCase()} risk: ${activeReasons.map((reason) => reason.label).join(', ')}.`;

  return {
    level,
    score,
    reasons,
    summary,
  };
};
