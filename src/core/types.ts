export type ToolId =
  | 'move'
  | 'marquee'
  | 'lasso'
  | 'wand'
  | 'crop'
  | 'eyedropper'
  | 'healing'
  | 'brush'
  | 'pencil'
  | 'clone'
  | 'historyBrush'
  | 'eraser'
  | 'gradient'
  | 'blur'
  | 'dodge'
  | 'pen'
  | 'text'
  | 'rectangle'
  | 'hand'
  | 'zoom';

export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft-light';
export type LayerKind = 'raster' | 'text' | 'shape' | 'group' | 'adjustment' | 'smartObject';
export type TextAlign = 'left' | 'center' | 'right';
export type TextMode = 'point' | 'box';
export type ShapePrimitive = 'rectangle' | 'ellipse' | 'line' | 'path';
export type LutPreset = 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
export type ShapeBooleanOperation = 'add' | 'subtract' | 'intersect' | 'exclude';

export interface PanelState {
  id: string;
  title: string;
  isOpen: boolean;
  order: number;
}

export interface LayerTransform {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipX?: boolean;
  flipY?: boolean;
}

export interface SelectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectionRegion {
  id: string;
  operation: 'add' | 'subtract' | 'intersect';
  kind: 'bounds' | 'polygon';
  bounds?: SelectionBounds | null;
  points?: CanvasPoint[] | null;
}

export interface CanvasPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface BrushPoint extends CanvasPoint {
  pressure: number;
}

export interface BrushDab {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  hardness: number;
  pressure: number;
}

export interface BrushStroke {
  id: string;
  mode: 'paint' | 'erase';
  color: string;
  size: number;
  hardness: number;
  opacity: number;
  spacing?: number;
  smoothing?: number;
  points: BrushPoint[];
  dabs?: BrushDab[];
}

export type BrushPresetId =
  | 'soft-round'
  | 'hard-round'
  | 'airbrush'
  | 'marker'
  | 'precision';

export interface BrushSettings {
  presetId: BrushPresetId;
  size: number;
  hardness: number;
  opacity: number;
  flow: number;
  spacing: number;
  smoothing: number;
}

export interface GradientFill {
  id: string;
  type: 'linear';
  start: CanvasPoint;
  end: CanvasPoint;
  clipBounds?: SelectionBounds | null;
  stops: Array<{
    offset: number;
    color: string;
    opacity: number;
  }>;
}

export interface VectorPathPoint extends CanvasPoint {
  handleIn?: CanvasPoint | null;
  handleOut?: CanvasPoint | null;
}

export interface VectorPathData {
  id: string;
  closed: boolean;
  points: VectorPathPoint[];
}

export interface VectorMaskState {
  enabled: boolean;
  path: VectorPathData;
}

export interface RetouchStroke {
  id: string;
  tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
  size: number;
  opacity: number;
  points: BrushPoint[];
  sourcePoint?: CanvasPoint | null;
}

export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export interface SelectionState {
  mode: 'none' | 'bounds' | 'polygon';
  bounds: SelectionBounds | null;
  polygonPoints?: CanvasPoint[] | null;
  regions?: SelectionRegion[] | null;
  feather: number;
  inverted: boolean;
}

export type SelectionCombineMode = 'replace' | 'add' | 'subtract' | 'intersect';

export interface LayerMaskState {
  enabled: boolean;
  linked: boolean;
  density: number;
  feather: number;
  selectionBounds?: SelectionBounds | null;
  strokes: BrushStroke[];
}

export interface LayerEffects {
  dropShadow?: {
    enabled: boolean;
    color: string;
    opacity: number;
    blur: number;
    offsetX: number;
    offsetY: number;
  };
  stroke?: {
    enabled: boolean;
    color: string;
    size: number;
  };
}

export interface BaseLayerNode {
  id: string;
  parentId: string | null;
  name: string;
  kind: LayerKind;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  isFloatingSelection?: boolean;
  floatingSelectionSourceLayerId?: string | null;
  transform: LayerTransform;
  isClippingMask?: boolean;
  clippedToLayerId?: string | null;
  mask?: LayerMaskState;
  vectorMask?: VectorMaskState | null;
  effects?: LayerEffects;
}

export interface RasterLayerNode extends BaseLayerNode {
  kind: 'raster';
  fill: string;
  imageDataUrl?: string;
  strokes: BrushStroke[];
  gradients: GradientFill[];
  retouches: RetouchStroke[];
}

export interface TextLayerNode extends BaseLayerNode {
  kind: 'text';
  text: string;
  color: string;
  fontFamily: string;
  fontSize: number;
  align: TextAlign;
  mode: TextMode;
  tracking: number;
  leading: number;
}

export interface ShapeLayerNode extends BaseLayerNode {
  kind: 'shape';
  fill: string;
  stroke: string;
  shape: ShapePrimitive;
  strokeWidth: number;
  path?: VectorPathData;
  booleanOperation?: ShapeBooleanOperation;
}

export interface GroupLayerNode extends BaseLayerNode {
  kind: 'group';
  childIds: string[];
  expanded: boolean;
}

export interface AdjustmentLayerNode extends BaseLayerNode {
  kind: 'adjustment';
  adjustment: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
  accentColor: string;
  strength: number;
  settings: {
    brightness: number;
    contrast: number;
    saturation: number;
    hue: number;
    vibrance: number;
    levels: {
      inputBlack: number;
      gamma: number;
      inputWhite: number;
    };
    lutPreset: LutPreset;
  };
}

export interface SmartObjectLayerNode extends BaseLayerNode {
  kind: 'smartObject';
  sourceName: string;
  fill: string;
}

export type LayerNode =
  | RasterLayerNode
  | TextLayerNode
  | ShapeLayerNode
  | GroupLayerNode
  | AdjustmentLayerNode
  | SmartObjectLayerNode;

export interface DocumentSnapshot {
  modelVersion?: number;
  canvasWidth: number;
  canvasHeight: number;
  resolution: number;
  rootLayerIds: string[];
  layersById: Record<string, LayerNode>;
  selection: SelectionState;
}

export interface DocumentViewState {
  zoom: number;
  panX: number;
  panY: number;
  activeLayerId: string | null;
  selectedLayerIds: string[];
  pendingCropBounds: SelectionBounds | null;
  selectionCombineMode: SelectionCombineMode;
  quickMaskEnabled: boolean;
  cloneSourcePoint: CanvasPoint | null;
  pendingPath: VectorPathData | null;
  activeEditTarget: 'layer' | 'mask';
  interaction:
    | { mode: 'idle' }
    | {
        mode: 'moveLayer';
        origin: CanvasPoint;
        current: CanvasPoint;
        layerId: string;
        initialTransform: LayerTransform;
      }
    | {
        mode: 'resizeLayer';
        origin: CanvasPoint;
        current: CanvasPoint;
        layerId: string;
        handle: ResizeHandle;
        initialTransform: LayerTransform;
        selectionBounds?: SelectionBounds | null;
        selectionTransforms?: Record<string, LayerTransform>;
      }
    | {
        mode: 'marquee';
        origin: CanvasPoint;
        current: CanvasPoint;
      }
    | {
        mode: 'lasso';
        origin: CanvasPoint;
        current: CanvasPoint;
        points: CanvasPoint[];
      }
    | {
        mode: 'layerMarquee';
        origin: CanvasPoint;
        current: CanvasPoint;
        selectionMode: 'replace' | 'add' | 'toggle';
      }
    | {
        mode: 'moveSelection';
        origin: CanvasPoint;
        current: CanvasPoint;
        initialBounds: SelectionBounds;
        target: 'selection' | 'pixels';
        layerId?: string;
      }
    | {
        mode: 'crop';
        origin: CanvasPoint;
        current: CanvasPoint;
      }
    | {
        mode: 'pan';
        origin: ScreenPoint;
        current: ScreenPoint;
        initialPanX: number;
        initialPanY: number;
      }
    | {
        mode: 'paint';
        layerId: string;
        target: 'layer' | 'mask';
        stroke: BrushStroke;
      }
    | {
        mode: 'retouch';
        layerId: string;
        stroke: RetouchStroke;
      }
    | {
        mode: 'gradient';
        layerId: string;
        origin: CanvasPoint;
        current: CanvasPoint;
      }
    | {
        mode: 'drawShape';
        origin: CanvasPoint;
        current: CanvasPoint;
        primitive: ShapePrimitive;
      };
}

export interface DocumentRevision {
  id: string;
  name: string;
  timestamp: number;
  snapshot: DocumentSnapshot;
}

export interface CoreDocument {
  id: string;
  name: string;
  view: DocumentViewState;
  revisions: DocumentRevision[];
  activeRevisionIndex: number;
  savedRevisionId: string | null;
  isDirty: boolean;
}

export interface EditorCoreState {
  activeTool: ToolId;
  primaryColor: string;
  secondaryColor: string;
  brush: BrushSettings;
  toolPresets: {
    textMode: TextMode;
    shapePrimitive: ShapePrimitive;
    magicWandTolerance: number;
    gradientReverse: boolean;
    backgroundRemovalTolerance: number;
  };
  panels: Record<string, PanelState>;
  activeDocumentId: string | null;
  documentOrder: string[];
  documentsById: Record<string, CoreDocument>;
}

export interface EditorRuntimeBridge {
  onStateChanged?: (state: EditorCoreState) => void;
  onCommandCommitted?: (reason: string, state: EditorCoreState) => void;
}
