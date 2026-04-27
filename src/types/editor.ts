import type {
  ColorManagementRuntimeState,
  DisplayProfileOverride,
  RenderingIntent,
  SoftProofTargetProfile,
} from '../core/colorManagement';
import type {
  BlendMode,
  BrushPresetId,
  CanvasPoint,
  LayerKind,
  LayerTransform,
  PanelState,
  ResizeHandle,
  SelectionCombineMode,
  SelectionRegion,
  ShapePrimitive,
  TextMode,
  ToolId,
} from '../core/types';
import type { SnapGuideLine } from '../core/snapping';
import type {
  ShortcutBinding,
  ShortcutValidationResult,
  ToolShortcutMap,
} from '../core/shortcutPolicy';
import type {
  CoachMarkId,
  KeyboardLayoutPresetId,
  PersistedOnboardingState,
} from '../core/onboardingPolicy';
import type {
  PersistedTelemetryState,
  TelemetryEventName,
  TelemetryLedgerEntry,
  TelemetrySummary,
} from '../core/telemetryPolicy';
import type {
  WorkspaceLayout,
  WorkspaceLayoutValidation,
  WorkspacePresetId,
} from '../core/workspaceLayoutPolicy';
import type { ExportContractReport } from '../core/exportContract';
import type { VisualDiffReport } from '../core/visualDiff';

export type ToolType = ToolId;
export type { PanelState, LayerTransform };

export interface Layer {
  id: string;
  parentId: string | null;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  isFloatingSelection?: boolean;
  floatingSelectionSourceLayerId?: string | null;
  isClippingMask?: boolean;
  clippedToLayerId?: string | null;
  expanded?: boolean;
  type: 'image' | 'text' | 'shape' | 'group';
  kind: LayerKind;
  depth: number;
  transform: LayerTransform;
  previewColor?: string;
  imageDataUrl?: string;
  strokes?: Array<{
    id: string;
    mode: 'paint' | 'erase';
    color: string;
    size: number;
    hardness: number;
    opacity: number;
    points: Array<{ x: number; y: number; pressure: number }>;
    spacing?: number;
    smoothing?: number;
    dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
  }>;
  gradients?: Array<{
    id: string;
    type: 'linear';
    start: { x: number; y: number };
    end: { x: number; y: number };
    clipBounds?: { x: number; y: number; width: number; height: number } | null;
    stops: Array<{ offset: number; color: string; opacity: number }>;
  }>;
  retouches?: Array<{
    id: string;
    tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
    size: number;
    opacity: number;
    sourcePoint?: { x: number; y: number } | null;
    points: Array<{ x: number; y: number; pressure: number }>;
  }>;
  textContent?: string;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  textMode?: TextMode;
  tracking?: number;
  leading?: number;
  shapePrimitive?: ShapePrimitive;
  strokeWidth?: number;
  booleanOperation?: 'add' | 'subtract' | 'intersect' | 'exclude';
  path?: {
    id: string;
    closed: boolean;
    points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
  };
  effects?: {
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
  };
  mask?: {
    enabled: boolean;
    linked: boolean;
    density: number;
    feather: number;
    selectionBounds?: { x: number; y: number; width: number; height: number } | null;
    strokes: Array<{
      id: string;
      mode: 'paint' | 'erase';
      color: string;
      size: number;
      hardness: number;
      opacity: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      spacing?: number;
      smoothing?: number;
      dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
    }>;
  };
  vectorMask?: {
    enabled: boolean;
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    };
  } | null;
  adjustment?: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
  adjustmentStrength?: number;
  adjustmentSettings?: {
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
    lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
  };
  children?: string[];
}

export interface HistoryItem {
  id: string;
  name: string;
  timestamp: number;
}

export interface Document {
  id: string;
  name: string;
  width: number;
  height: number;
  resolution: number;
  zoom: number;
  panX: number;
  panY: number;
  activeEditTarget: 'layer' | 'mask';
  selectionCombineMode: SelectionCombineMode;
  quickMaskEnabled: boolean;
  interactionMode: 'idle' | 'moveLayer' | 'moveSelection' | 'resizeLayer' | 'marquee' | 'lasso' | 'layerMarquee' | 'crop' | 'pan' | 'paint' | 'retouch' | 'gradient' | 'drawShape';
  selection: {
    mode: 'none' | 'bounds' | 'polygon';
    bounds: { x: number; y: number; width: number; height: number } | null;
    polygonPoints?: Array<{ x: number; y: number }> | null;
    regions?: SelectionRegion[] | null;
    feather: number;
    inverted: boolean;
  };
  cropPreview: { x: number; y: number; width: number; height: number } | null;
  layerMarqueePreview: { x: number; y: number; width: number; height: number } | null;
  cloneSourcePoint: { x: number; y: number } | null;
  pendingPath: {
    id: string;
    closed: boolean;
    points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
  } | null;
  interactionPreview: {
    paintStroke: {
      mode: 'paint' | 'erase';
      color: string;
      size: number;
      hardness: number;
      opacity: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
      target: 'layer' | 'mask';
    } | null;
    retouchStroke: {
      tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
      size: number;
      points: Array<{ x: number; y: number; pressure: number }>;
      sourcePoint?: { x: number; y: number } | null;
    } | null;
    lassoPoints: Array<{ x: number; y: number }> | null;
  };
  compositeVersion: string;
  guides: SnapGuideLine[];
  scene: {
    width: number;
    height: number;
    effects: {
      brightness: number;
      contrast: number;
      saturation: number;
      hueRotate: number;
      vibrance: number;
    };
    layers: Array<{
      id: string;
      name: string;
      kind: LayerKind;
      visible: boolean;
      opacity: number;
      blendMode: string;
      isFloatingSelection?: boolean;
      floatingSelectionSourceLayerId?: string | null;
      isClippingMask?: boolean;
      clippedToLayerId?: string | null;
      depth: number;
      parentId: string | null;
      transform: LayerTransform;
      fill?: string;
      stroke?: string;
      shape?: ShapePrimitive;
      strokeWidth?: number;
      booleanOperation?: 'add' | 'subtract' | 'intersect' | 'exclude';
      path?: {
        id: string;
        closed: boolean;
        points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
      };
      imageDataUrl?: string;
      gradients?: Array<{
        id: string;
        type: 'linear';
        start: { x: number; y: number };
        end: { x: number; y: number };
        clipBounds?: { x: number; y: number; width: number; height: number } | null;
        stops: Array<{ offset: number; color: string; opacity: number }>;
      }>;
      strokes?: Array<{
        id: string;
        mode: 'paint' | 'erase';
        color: string;
        size: number;
        hardness: number;
        opacity: number;
        points: Array<{ x: number; y: number; pressure: number }>;
        spacing?: number;
        smoothing?: number;
        dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
      }>;
      retouches?: Array<{
        id: string;
        tool: 'clone' | 'healing' | 'blur' | 'dodge' | 'historyBrush';
        size: number;
        opacity: number;
        sourcePoint?: { x: number; y: number } | null;
        points: Array<{ x: number; y: number; pressure: number }>;
      }>;
      text?: string;
      fontFamily?: string;
      fontSize?: number;
      textColor?: string;
      textAlign?: 'left' | 'center' | 'right';
      textMode?: TextMode;
      tracking?: number;
      leading?: number;
      effects?: {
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
      };
      mask?: {
        enabled: boolean;
        linked: boolean;
        density: number;
        feather: number;
        selectionBounds?: { x: number; y: number; width: number; height: number } | null;
        strokes: Array<{
          id: string;
          mode: 'paint' | 'erase';
          color: string;
          size: number;
          hardness: number;
          opacity: number;
          points: Array<{ x: number; y: number; pressure: number }>;
          spacing?: number;
          smoothing?: number;
          dabs?: Array<{ x: number; y: number; radius: number; opacity: number; hardness: number; pressure: number }>;
        }>;
      };
      vectorMask?: {
        enabled: boolean;
        path: {
          id: string;
          closed: boolean;
          points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
        };
      } | null;
      adjustment?: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
      strength?: number;
      settings?: {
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
        lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
      };
      buffer: {
        format: 'rgba8';
        layout: 'tiled';
        tileWidth: number;
        tileHeight: number;
        tilesX: number;
        tilesY: number;
        allocatedTiles: number;
        dirtyTiles: number;
        largeDocumentMode: boolean;
      };
    }>;
  };
  layers: Layer[];
  activeLayerId: string | null;
  selectedLayerIds: string[];
  history: HistoryItem[];
  activeHistoryIndex: number;
  dirty: boolean;
}

export interface EditorState {
  activeTool: ToolType;
  primaryColor: string;
  secondaryColor: string;
  brush: {
    presetId: BrushPresetId;
    size: number;
    hardness: number;
    opacity: number;
    flow: number;
    spacing: number;
    smoothing: number;
  };
  toolPresets: {
    textMode: TextMode;
    shapePrimitive: ShapePrimitive;
    magicWandTolerance: number;
    gradientReverse: boolean;
    backgroundRemovalTolerance: number;
  };
  documents: Document[];
  activeDocumentId: string | null;
  panels: Record<string, PanelState>;
  canUndo: boolean;
  canRedo: boolean;
  lastError: string | null;
  performanceMetrics: {
    lastFrameMs: number;
    averageFrameMs: number;
    jankCount: number;
    longFrameCount: number;
    estimatedMemoryMb: number;
    tileCount: number;
    shell: 'browser' | 'native';
    compositePath: 'cpu' | 'gpu';
    brushPreviewPath: 'cpu' | 'gpu';
    shaderCompileMs: number;
    brushPreviewMs: number;
    previewLodTier: 'full' | 'half' | 'quarter';
  };
  autosave: {
    sessionId: string;
    lastSavedAt: string | null;
    lastError: string | null;
    skippedReason: string | null;
    byteLength: number;
    pending: boolean;
    intervalMs: number;
    availableRecoveries: Array<{
      id: string;
      sessionId: string;
      savedAt: string;
      byteLength: number;
      documentCount: number;
      activeDocumentName: string | null;
    }>;
  };
  activeOperation: {
    id: string;
    label: string;
    phase: string;
    progress: number;
    cancellable: boolean;
  } | null;
  exportContract: {
    lastReport: ExportContractReport | null;
    history: ExportContractReport[];
  };
  visualDiff: {
    activeReport: VisualDiffReport | null;
  };
  viewportQueue: {
    pending: number;
  };
  actionRecorder: {
    isRecording: boolean;
    commands: string[];
  };
  privacy: {
    sensitiveContentMode: boolean;
    persistentRecoveryAllowed: boolean;
    diskTileCacheAllowed: boolean;
  };
  networkSecurity: {
    openedCount: number;
    lastOpenedUrl: string | null;
    lastBlockedUrl: string | null;
    lastBlockedReason: string | null;
  };
  colorManagement: ColorManagementRuntimeState;
  shortcutSettings: {
    toolShortcuts: ToolShortcutMap;
    validation: ShortcutValidationResult;
    lastError: string | null;
    persisted: boolean;
  };
  workspaceLayout: {
    layout: WorkspaceLayout;
    validation: WorkspaceLayoutValidation;
    lastError: string | null;
    persisted: boolean;
  };
  onboarding: {
    state: PersistedOnboardingState;
    wizardOpen: boolean;
    persisted: boolean;
    lastError: string | null;
    presetValidation: ShortcutValidationResult | null;
  };
  telemetry: {
    state: PersistedTelemetryState;
    events: TelemetryLedgerEntry[];
    summary: TelemetrySummary;
    persisted: boolean;
    lastError: string | null;
  };
  setActiveTool: (tool: ToolType) => void;
  setToolShortcut: (tool: ToolType, shortcut: ShortcutBinding | null) => boolean;
  resetToolShortcuts: () => void;
  applyKeyboardLayoutPreset: (presetId: KeyboardLayoutPresetId) => boolean;
  completeOnboarding: (options?: { dontShowAgain?: boolean }) => void;
  reopenOnboarding: () => void;
  dismissCoachMark: (coachMarkId: CoachMarkId, options?: { disableAll?: boolean }) => void;
  setTelemetryOptIn: (enabled: boolean) => void;
  recordTelemetryEvent: (name: TelemetryEventName, payload?: Record<string, unknown>) => void;
  exportTelemetrySummary: () => string;
  applyWorkspacePreset: (presetId: WorkspacePresetId) => boolean;
  reorderWorkspacePanel: (panelId: string, targetPanelId: string) => boolean;
  setPrimaryColor: (color: string) => void;
  setSecondaryColor: (color: string) => void;
  setBrushSettings: (
    settings: Partial<{
      presetId: BrushPresetId;
      size: number;
      hardness: number;
      opacity: number;
      flow: number;
      spacing: number;
      smoothing: number;
    }>,
  ) => void;
  setTextToolMode: (mode: TextMode) => void;
  setShapePrimitive: (primitive: ShapePrimitive) => void;
  setMagicWandTolerance: (tolerance: number) => void;
  setGradientReverse: (reverse: boolean) => void;
  setBackgroundRemovalTolerance: (tolerance: number) => void;
  setDisplayProfileOverride: (profile: DisplayProfileOverride) => void;
  requestSoftProof: (request: Partial<{
    requested: boolean;
    targetProfile: SoftProofTargetProfile;
    renderingIntent: RenderingIntent;
  }>) => void;
  updateShapeLayer: (
    layerId: string,
    settings: Partial<{
      shape: ShapePrimitive;
      strokeWidth: number;
      booleanOperation: 'add' | 'subtract' | 'intersect' | 'exclude';
    }>,
  ) => void;
  replaceShapePath: (
    layerId: string,
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) => void;
  replaceVectorMaskPath: (
    layerId: string,
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) => void;
  replacePendingPath: (
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    },
  ) => void;
  commitPendingPath: () => void;
  clearPendingPath: () => void;
  createDocument: (name: string, width: number, height: number) => void;
  createTextLayerAt: (
    point: CanvasPoint,
    text?: string,
    options?: Partial<{ width: number; height: number; mode: TextMode }>,
  ) => string | null;
  importImageAsDocument: (file: File) => Promise<boolean>;
  importPsdAsDocument: (file: File) => Promise<boolean>;
  importTiffAsDocument: (file: File) => Promise<boolean>;
  saveProject: (options?: { documentIds?: string[] }) => Promise<boolean>;
  savePsdLite: (options?: { documentIds?: string[] }) => Promise<boolean>;
  openProjectFile: (file: File) => Promise<boolean>;
  openPsdLiteFile: (file: File) => Promise<boolean>;
  setActiveDocument: (id: string | null) => void;
  closeDocument: (id: string) => void;
  setZoom: (docId: string, zoom: number) => void;
  setViewport: (docId: string, viewport: Partial<{ zoom: number; panX: number; panY: number }>) => void;
  setActiveEditTarget: (target: 'layer' | 'mask') => void;
  beginLayerResizeInteraction: (layerId: string, handle: ResizeHandle, point: CanvasPoint) => void;
  toggleLayerVisibility: (docId: string, layerId: string) => void;
  toggleLayerLock: (docId: string, layerId: string) => void;
  setActiveLayer: (docId: string, layerId: string, options?: { preserveSelection?: boolean }) => void;
  setSelectedLayers: (layerIds: string[], activeLayerId?: string | null) => void;
  reorderLayers: (docId: string, fromIndex: number, toIndex: number) => void;
  moveLayerInTree: (layerId: string, targetParentId: string | null, targetIndex: number) => void;
  addLayer: (docId: string, kind?: LayerKind) => void;
  duplicateActiveLayer: () => void;
  anchorFloatingSelection: () => Promise<void>;
  deleteLayer: (docId: string, layerId?: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  invertSelection: () => void;
  selectActiveLayerBounds: () => void;
  setSelectionFeather: (value: number) => void;
  setSelectionCombineMode: (mode: SelectionCombineMode) => void;
  toggleQuickMask: () => void;
  expandSelection: (amount: number) => void;
  contractSelection: (amount: number) => void;
  createMaskFromSelection: () => void;
  selectFromActiveMask: () => void;
  magicWandSelect: (point: CanvasPoint) => Promise<void>;
  removeBackgroundFromActiveLayer: () => Promise<void>;
  cropToSelection: () => void;
  commitPendingCrop: () => Promise<void>;
  cancelPendingCrop: () => void;
  updateAdjustmentLayer: (
    layerId: string,
    settings: Partial<{
      adjustment: 'levels' | 'curves' | 'hue-saturation' | 'vibrance';
      strength: number;
      brightness: number;
      contrast: number;
      saturation: number;
      hue: number;
      vibrance: number;
      levels: { inputBlack: number; gamma: number; inputWhite: number };
      lutPreset: 'none' | 'warm' | 'cool' | 'mono' | 'teal-orange';
    }>,
  ) => void;
  updateLayerTransform: (
    layerId: string,
    transform: Partial<{ x: number; y: number; width: number; height: number; rotation: number; flipX: boolean; flipY: boolean }>,
  ) => void;
  updateLayerAppearance: (
    layerId: string,
    appearance: Partial<{ opacity: number; blendMode: BlendMode; isClippingMask: boolean }>,
  ) => void;
  updateLayerEffects: (
    layerId: string,
    effects: Partial<{
      dropShadow: { enabled: boolean; color: string; opacity: number; blur: number; offsetX: number; offsetY: number };
      stroke: { enabled: boolean; color: string; size: number };
    }>,
  ) => void;
  groupActiveLayer: () => void;
  ungroupActiveLayer: () => void;
  toggleGroupExpanded: (layerId: string) => void;
  updateLayerMask: (
    layerId: string,
    mask: Partial<{ enabled: boolean; linked: boolean; density: number; feather: number }>,
  ) => void;
  updateTextLayer: (
    layerId: string,
    settings: Partial<{
      text: string;
      fontFamily: string;
      fontSize: number;
      color: string;
      align: 'left' | 'center' | 'right';
      tracking: number;
      leading: number;
      mode: TextMode;
    }>,
  ) => void;
  rasterizeTextLayer: (layerId: string) => boolean;
  beginCanvasInteraction: (
    point: CanvasPoint,
    hitLayerId?: string | null,
    options?: { appendSelection?: boolean; toggleSelection?: boolean; altKey?: boolean; screenPoint?: { x: number; y: number }; pressure?: number },
  ) => void;
  updateCanvasInteraction: (point: CanvasPoint, options?: { screenPoint?: { x: number; y: number }; pressure?: number }) => void;
  endCanvasInteraction: () => void;
  clearError: () => void;
  refreshRecoverySnapshots: () => Promise<void>;
  restoreRecoverySnapshot: (id: string) => Promise<boolean>;
  dismissRecoverySnapshot: (id: string) => Promise<void>;
  cancelActiveOperation: () => void;
  setPerformanceMetrics: (
    metrics: Partial<{
      lastFrameMs: number;
      averageFrameMs: number;
      jankCount: number;
      longFrameCount: number;
      estimatedMemoryMb: number;
      tileCount: number;
      shell: 'browser' | 'native';
      compositePath: 'cpu' | 'gpu';
      brushPreviewPath: 'cpu' | 'gpu';
      shaderCompileMs: number;
      brushPreviewMs: number;
      previewLodTier: 'full' | 'half' | 'quarter';
    }>,
  ) => void;
  writeRecoverySnapshot: () => Promise<boolean>;
  toggleActionRecording: () => void;
  clearRecordedActions: () => void;
  setSensitiveContentMode: (enabled: boolean) => Promise<void>;
  openExternalUrl: (url: string) => Promise<boolean>;
  runBatchExport: (format: 'png' | 'jpeg' | 'webp' | 'avif' | 'svg') => Promise<void>;
  exportActiveDocument: (format: 'png' | 'jpeg' | 'webp' | 'avif' | 'svg') => Promise<void>;
  refreshVisualDiff: () => void;
  setHistoryIndex: (docId: string, index: number) => void;
  undo: () => void;
  redo: () => void;
  togglePanel: (panelId: string) => void;
}
