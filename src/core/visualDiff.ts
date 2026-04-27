import type { DocumentRevision, DocumentSnapshot, LayerNode } from './types.ts';

export interface VisualDiffLayerChange {
  layerId: string;
  name: string;
  changeType: 'added' | 'removed' | 'modified';
  fields: string[];
}

export interface VisualDiffReport {
  status: 'empty' | 'changed';
  fromRevisionId: string | null;
  toRevisionId: string | null;
  fromRevisionName: string | null;
  toRevisionName: string | null;
  byteDelta: number;
  layerDelta: number;
  canvasChanged: boolean;
  selectionChanged: boolean;
  changedLayers: VisualDiffLayerChange[];
  summary: string;
}

const snapshotBytes = (snapshot: DocumentSnapshot) =>
  new TextEncoder().encode(JSON.stringify(snapshot)).byteLength;

const stableStringify = (value: unknown) => JSON.stringify(value);

const resolveLayerName = (layer: LayerNode | undefined, fallbackId: string) => layer?.name ?? fallbackId;

const collectLayerFieldChanges = (before: LayerNode, after: LayerNode) => {
  const fields: string[] = [];
  const beforeRecord = before as unknown as Record<string, unknown>;
  const afterRecord = after as unknown as Record<string, unknown>;
  const keys = new Set([...Object.keys(beforeRecord), ...Object.keys(afterRecord)]);
  for (const key of keys) {
    if (stableStringify(beforeRecord[key]) !== stableStringify(afterRecord[key])) {
      fields.push(key);
    }
  }
  return fields;
};

export const createVisualDiffReport = (
  fromRevision: DocumentRevision | null | undefined,
  toRevision: DocumentRevision | null | undefined,
): VisualDiffReport => {
  if (!fromRevision || !toRevision) {
    return {
      status: 'empty',
      fromRevisionId: fromRevision?.id ?? null,
      toRevisionId: toRevision?.id ?? null,
      fromRevisionName: fromRevision?.name ?? null,
      toRevisionName: toRevision?.name ?? null,
      byteDelta: 0,
      layerDelta: 0,
      canvasChanged: false,
      selectionChanged: false,
      changedLayers: [],
      summary: 'No previous revision is available for visual diff.',
    };
  }

  const before = fromRevision.snapshot;
  const after = toRevision.snapshot;
  const beforeLayerIds = new Set(Object.keys(before.layersById));
  const afterLayerIds = new Set(Object.keys(after.layersById));
  const allLayerIds = new Set([...beforeLayerIds, ...afterLayerIds]);
  const changedLayers: VisualDiffLayerChange[] = [];

  for (const layerId of allLayerIds) {
    const beforeLayer = before.layersById[layerId];
    const afterLayer = after.layersById[layerId];
    if (!beforeLayer && afterLayer) {
      changedLayers.push({
        layerId,
        name: resolveLayerName(afterLayer, layerId),
        changeType: 'added',
        fields: ['layer'],
      });
      continue;
    }
    if (beforeLayer && !afterLayer) {
      changedLayers.push({
        layerId,
        name: resolveLayerName(beforeLayer, layerId),
        changeType: 'removed',
        fields: ['layer'],
      });
      continue;
    }
    if (!beforeLayer || !afterLayer) {
      continue;
    }

    const fields = collectLayerFieldChanges(beforeLayer, afterLayer);
    if (fields.length > 0) {
      changedLayers.push({
        layerId,
        name: resolveLayerName(afterLayer, layerId),
        changeType: 'modified',
        fields,
      });
    }
  }

  const canvasChanged =
    before.canvasWidth !== after.canvasWidth ||
    before.canvasHeight !== after.canvasHeight ||
    before.resolution !== after.resolution;
  const selectionChanged = stableStringify(before.selection) !== stableStringify(after.selection);
  const byteDelta = snapshotBytes(after) - snapshotBytes(before);
  const layerDelta = afterLayerIds.size - beforeLayerIds.size;
  const status = canvasChanged || selectionChanged || changedLayers.length > 0 || byteDelta !== 0 ? 'changed' : 'empty';
  const summaryParts = [
    `${changedLayers.length} layer change${changedLayers.length === 1 ? '' : 's'}`,
    canvasChanged ? 'canvas changed' : 'canvas unchanged',
    selectionChanged ? 'selection changed' : 'selection unchanged',
    `${byteDelta >= 0 ? '+' : ''}${byteDelta} bytes`,
  ];

  return {
    status,
    fromRevisionId: fromRevision.id,
    toRevisionId: toRevision.id,
    fromRevisionName: fromRevision.name,
    toRevisionName: toRevision.name,
    byteDelta,
    layerDelta,
    canvasChanged,
    selectionChanged,
    changedLayers,
    summary: summaryParts.join(' / '),
  };
};
