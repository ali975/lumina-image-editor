import { createMinimalPsdBytes, createMinimalTiffBytes } from './parserFuzz.ts';
import { serializeProject, serializePsdLite } from './project.ts';
import { readPsdFile } from './psd.ts';
import { readTiffFile } from './tiff.ts';
import type { CoreDocument, EditorCoreState } from './types.ts';

export interface FileIoPerformanceCase {
  id: string;
  metric: 'parse-ms' | 'serialize-ms' | 'bytes';
  value: number;
  budget: number;
  passed: boolean;
}

export interface FileIoPerformanceResult {
  cases: FileIoPerformanceCase[];
  failures: FileIoPerformanceCase[];
}

export const FILE_IO_PERFORMANCE_BUDGETS = {
  psdMetadataParseMs: 40,
  tiffMetadataParseMs: 40,
  projectSerializeMs: 60,
  psdLiteSerializeMs: 60,
  projectBytes: 128 * 1024,
  psdLiteBytes: 128 * 1024,
} as const;

export const EXPORT_ENCODING_POLICY = {
  png: { mimeType: 'image/png' as const, extension: 'png' },
  jpeg: { mimeType: 'image/jpeg' as const, extension: 'jpg', quality: 0.86 },
  webp: { mimeType: 'image/webp' as const, extension: 'webp', quality: 0.88 },
  avif: { mimeType: 'image/avif' as const, extension: 'avif', quality: 0.82 },
} as const;

const now = () => {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }

  return Date.now();
};

const createFile = (bytes: Uint8Array, name: string) =>
  {
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return new File([buffer], name);
  };

const measure = async <T>(callback: () => Promise<T>) => {
  const startedAt = now();
  const value = await callback();
  return {
    value,
    elapsedMs: now() - startedAt,
  };
};

const createBenchmarkState = () => {
  const document: CoreDocument = {
    id: 'io-benchmark-doc',
    name: 'I/O benchmark',
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: 'io-benchmark-layer',
      selectedLayerIds: ['io-benchmark-layer'],
      pendingCropBounds: null,
      selectionCombineMode: 'replace',
      quickMaskEnabled: false,
      cloneSourcePoint: null,
      pendingPath: null,
      activeEditTarget: 'layer',
      interaction: { mode: 'idle' },
    },
    revisions: [
      {
        id: 'io-benchmark-revision',
        name: 'Fixture',
        timestamp: 0,
        snapshot: {
          modelVersion: 1,
          canvasWidth: 192,
          canvasHeight: 128,
          resolution: 72,
          rootLayerIds: ['io-benchmark-layer'],
          layersById: {
            'io-benchmark-layer': {
              id: 'io-benchmark-layer',
              parentId: null,
              name: 'Layer 1',
              kind: 'raster',
              visible: true,
              locked: false,
              opacity: 100,
              blendMode: 'normal',
              transform: { x: 0, y: 0, width: 192, height: 128, rotation: 0 },
              fill: '#ffffff',
              strokes: [],
              gradients: [],
              retouches: [],
            },
          },
          selection: {
            mode: 'none',
            bounds: null,
            polygonPoints: null,
            regions: null,
            feather: 0,
            inverted: false,
          },
        },
      },
    ],
    activeRevisionIndex: 0,
    savedRevisionId: 'io-benchmark-revision',
    isDirty: false,
  };
  const state: EditorCoreState = {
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
    panels: {},
    activeDocumentId: document.id,
    documentOrder: [document.id],
    documentsById: { [document.id]: document },
  };
  return state;
};

const caseResult = (
  id: string,
  metric: FileIoPerformanceCase['metric'],
  value: number,
  budget: number,
): FileIoPerformanceCase => ({
  id,
  metric,
  value,
  budget,
  passed: value <= budget,
});

export const runFileIoPerformanceBenchmark = async (): Promise<FileIoPerformanceResult> => {
  const state = createBenchmarkState();
  const psd = await measure(() => readPsdFile(createFile(createMinimalPsdBytes(192, 128), 'benchmark.psd')));
  const tiff = await measure(() => readTiffFile(createFile(createMinimalTiffBytes(192, 128), 'benchmark.tiff')));

  const projectStartedAt = now();
  const projectPayload = serializeProject(state);
  const projectSerializeMs = now() - projectStartedAt;

  const psdLiteStartedAt = now();
  const psdLitePayload = serializePsdLite(state);
  const psdLiteSerializeMs = now() - psdLiteStartedAt;

  const cases = [
    caseResult('psd-metadata-parse', 'parse-ms', psd.elapsedMs, FILE_IO_PERFORMANCE_BUDGETS.psdMetadataParseMs),
    caseResult('tiff-metadata-parse', 'parse-ms', tiff.elapsedMs, FILE_IO_PERFORMANCE_BUDGETS.tiffMetadataParseMs),
    caseResult('project-serialize', 'serialize-ms', projectSerializeMs, FILE_IO_PERFORMANCE_BUDGETS.projectSerializeMs),
    caseResult('psdlite-serialize', 'serialize-ms', psdLiteSerializeMs, FILE_IO_PERFORMANCE_BUDGETS.psdLiteSerializeMs),
    caseResult('project-bytes', 'bytes', new TextEncoder().encode(projectPayload).byteLength, FILE_IO_PERFORMANCE_BUDGETS.projectBytes),
    caseResult('psdlite-bytes', 'bytes', new TextEncoder().encode(psdLitePayload).byteLength, FILE_IO_PERFORMANCE_BUDGETS.psdLiteBytes),
  ];

  return {
    cases,
    failures: cases.filter((entry) => !entry.passed),
  };
};

export const resolveExportEncodingOptions = (format: keyof typeof EXPORT_ENCODING_POLICY) =>
  EXPORT_ENCODING_POLICY[format];
