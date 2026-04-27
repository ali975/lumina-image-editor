import { createRevision } from './history';
import { DOCUMENT_MODEL_VERSION } from './documentModel';
import type {
  CoreDocument,
  DocumentSnapshot,
  EditorCoreState,
  LayerTransform,
  PanelState,
  RasterLayerNode,
} from './types';

let idCounter = 0;

const createId = (prefix: string) => `${prefix}-${(++idCounter).toString(36)}-${Date.now().toString(36)}`;

const baseTransform = (x: number, y: number, width: number, height: number): LayerTransform => ({
  x,
  y,
  width,
  height,
  rotation: 0,
});

const createRasterLayer = (
  id: string,
  name: string,
  fill: string,
  transform: LayerTransform,
  overrides: Partial<RasterLayerNode> = {},
): RasterLayerNode => ({
  id,
  parentId: null,
  name,
  kind: 'raster',
  visible: true,
  locked: false,
  opacity: 100,
  blendMode: 'normal',
  isClippingMask: false,
  clippedToLayerId: null,
  fill,
  strokes: [],
  gradients: [],
  retouches: [],
  transform,
  ...overrides,
});

const buildBlankDocument = (id: string, name: string, width: number, height: number): CoreDocument => {
  const backgroundId = createId('layer');
  const paintLayerId = createId('layer');

  const layers = [
    createRasterLayer(
      backgroundId,
      'Background',
      '#ffffff',
      baseTransform(0, 0, width, height),
      {
        locked: true,
        strokes: [],
        gradients: [],
        retouches: [],
        mask: {
          enabled: true,
          linked: true,
          density: 100,
          feather: 0,
          strokes: [],
        },
      },
    ),
    createRasterLayer(
      paintLayerId,
      'Layer 1',
      'rgba(0,0,0,0)',
      baseTransform(0, 0, width, height),
      {
        opacity: 100,
      },
    ),
  ];

  const snapshot: DocumentSnapshot = {
    modelVersion: DOCUMENT_MODEL_VERSION,
    canvasWidth: width,
    canvasHeight: height,
    resolution: 72,
    rootLayerIds: [backgroundId, paintLayerId],
    layersById: Object.fromEntries(layers.map((layer) => [layer.id, layer])),
    selection: {
      mode: 'none',
      bounds: null,
      polygonPoints: null,
      regions: null,
      feather: 0,
      inverted: false,
    },
  };

  const initialRevision = createRevision('New Document', snapshot, createId('history'));

  return {
    id,
    name,
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: paintLayerId,
      selectedLayerIds: [paintLayerId],
      pendingCropBounds: null,
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      cloneSourcePoint: null,
      pendingPath: null,
      activeEditTarget: 'layer',
      interaction: { mode: 'idle' },
    },
    revisions: [initialRevision],
    activeRevisionIndex: 0,
    savedRevisionId: initialRevision.id,
    isDirty: false,
  };
};

const createPanels = (): Record<string, PanelState> => ({
  color: { id: 'color', title: 'Color', isOpen: true, order: 1 },
  properties: { id: 'properties', title: 'Properties', isOpen: true, order: 2 },
  layers: { id: 'layers', title: 'Layers', isOpen: true, order: 3 },
  history: { id: 'history', title: 'History', isOpen: true, order: 4 },
  navigator: { id: 'navigator', title: 'Navigator', isOpen: false, order: 5 },
});

export const createEmptyCoreDocument = (name: string, width: number, height: number): CoreDocument => {
  const id = createId('doc');
  return buildBlankDocument(id, name, width, height);
};

export const createSeedEditorState = (): EditorCoreState => {
  return {
    activeTool: 'move',
    primaryColor: '#0f172a',
    secondaryColor: '#f8fafc',
    brush: {
      presetId: 'soft-round',
      size: 48,
      hardness: 82,
      opacity: 100,
      flow: 100,
      spacing: 14,
      smoothing: 12,
    },
    toolPresets: {
      textMode: 'point',
      shapePrimitive: 'rectangle',
      magicWandTolerance: 28,
      gradientReverse: false,
      backgroundRemovalTolerance: 26,
    },
    panels: createPanels(),
    activeDocumentId: null,
    documentOrder: [],
    documentsById: {},
  };
};
