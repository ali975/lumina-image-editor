import { compositeBlendPixel } from './compositingParity.ts';
import { createMinimalPsdBytes, createMinimalTiffBytes } from './parserFuzz.ts';
import { readProjectPayload, readPsdLitePayload, serializeProject, serializePsdLite } from './project.ts';
import { readPsdFile } from './psd.ts';
import { sampleSelectionAlphaAtPoint } from './selectionParity.ts';
import { readTiffFile } from './tiff.ts';
import type { CoreDocument, EditorCoreState, SelectionState } from './types.ts';

interface PropertyFailure {
  iteration: number;
  reason: string;
}

export interface PropertyRegressionMetrics {
  selectionIterations: number;
  blendIterations: number;
  failures: PropertyFailure[];
}

export interface FormatRoundtripPropertyMetrics {
  projectIterations: number;
  psdLiteIterations: number;
  metadataIterations: number;
  failures: PropertyFailure[];
}

const createDeterministicGenerator = (seed = 1337) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
};

const createRandomChannel = (next: () => number) => Math.round(next() * 255);

const createSelectionFixture = (next: () => number): SelectionState => {
  const x = 16 + Math.round(next() * 64);
  const y = 16 + Math.round(next() * 64);
  const width = 24 + Math.round(next() * 80);
  const height = 24 + Math.round(next() * 80);
  return {
    mode: 'bounds',
    bounds: { x, y, width, height },
    polygonPoints: null,
    regions: [
      {
        id: `selection-${x}-${y}`,
        operation: 'add',
        kind: 'bounds',
        bounds: { x, y, width, height },
      },
    ],
    feather: 0,
    inverted: false,
  };
};

const isWithinChannelTolerance = (left: number, right: number, tolerance = 1) =>
  Math.abs(left - right) <= tolerance;

export const runPropertyRegressionSuite = (
  selectionIterations = 24,
  blendIterations = 24,
): PropertyRegressionMetrics => {
  const next = createDeterministicGenerator();
  const failures: PropertyFailure[] = [];

  for (let iteration = 0; iteration < selectionIterations; iteration += 1) {
    const selection = createSelectionFixture(next);
    const bounds = selection.bounds!;
    const insidePoint = { x: bounds.x + 4, y: bounds.y + 4 };
    const outsidePoint = { x: Math.max(0, bounds.x - 4), y: Math.max(0, bounds.y - 4) };
    const insideAlpha = sampleSelectionAlphaAtPoint(selection, insidePoint);
    const outsideAlpha = sampleSelectionAlphaAtPoint(selection, outsidePoint);
    if (insideAlpha !== 1) {
      failures.push({ iteration, reason: `selection inside alpha expected 1, got ${insideAlpha}` });
    }
    if (outsideAlpha !== 0) {
      failures.push({ iteration, reason: `selection outside alpha expected 0, got ${outsideAlpha}` });
    }
  }

  for (let iteration = 0; iteration < blendIterations; iteration += 1) {
    const backdrop = {
      r: createRandomChannel(next),
      g: createRandomChannel(next),
      b: createRandomChannel(next),
      a: createRandomChannel(next),
    };
    const source = {
      r: createRandomChannel(next),
      g: createRandomChannel(next),
      b: createRandomChannel(next),
      a: createRandomChannel(next),
    };
    const lowOpacity = compositeBlendPixel(backdrop, source, 'multiply', 25);
    const highOpacity = compositeBlendPixel(backdrop, source, 'multiply', 90);
    if (highOpacity.a < lowOpacity.a) {
      failures.push({ iteration, reason: `blend alpha regressed from ${lowOpacity.a} to ${highOpacity.a}` });
    }
    const passthrough = compositeBlendPixel(backdrop, source, 'normal', 0);
    if (backdrop.a === 0) {
      if (passthrough.a !== 0) {
        failures.push({ iteration, reason: 'fully transparent backdrop should stay transparent at opacity 0' });
      }
      continue;
    }
    if (
      !isWithinChannelTolerance(passthrough.r, backdrop.r) ||
      !isWithinChannelTolerance(passthrough.g, backdrop.g) ||
      !isWithinChannelTolerance(passthrough.b, backdrop.b) ||
      !isWithinChannelTolerance(passthrough.a, backdrop.a)
    ) {
      failures.push({ iteration, reason: 'normal opacity 0 should equal backdrop' });
    }
  }

  return {
    selectionIterations,
    blendIterations,
    failures,
  };
};

const createFile = (bytes: Uint8Array, name: string) =>
  {
    const buffer = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buffer).set(bytes);
    return new File([buffer], name);
  };

const createRoundtripState = (iteration: number) => {
  const width = 32 + iteration * 3;
  const height = 24 + iteration * 2;
  const documentId = `roundtrip-doc-${iteration}`;
  const layerId = `roundtrip-layer-${iteration}`;
  const document: CoreDocument = {
    id: documentId,
    name: `Roundtrip ${iteration}`,
    view: {
      zoom: 100,
      panX: 0,
      panY: 0,
      activeLayerId: layerId,
      selectedLayerIds: [layerId],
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
        id: `roundtrip-revision-${iteration}`,
        name: 'Roundtrip Fixture',
        timestamp: iteration,
        snapshot: {
          modelVersion: 1,
          canvasWidth: width,
          canvasHeight: height,
          resolution: 72,
          rootLayerIds: [layerId],
          layersById: {
            [layerId]: {
              id: layerId,
              parentId: null,
              name: 'Layer 1',
              kind: 'raster',
              visible: true,
              locked: false,
              opacity: 100,
              blendMode: 'normal',
              transform: { x: 0, y: 0, width, height, rotation: 0 },
              fill: 'rgba(0,0,0,0)',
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
    savedRevisionId: `roundtrip-revision-${iteration}`,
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
    activeDocumentId: documentId,
    documentOrder: [documentId],
    documentsById: { [documentId]: document },
  };
  return state;
};

export const runFormatRoundtripPropertySuite = async (
  iterations = 8,
): Promise<FormatRoundtripPropertyMetrics> => {
  const failures: PropertyFailure[] = [];

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const state = createRoundtripState(iteration);
    const documentId = state.activeDocumentId!;
    const sourceDocument = state.documentsById[documentId];

    try {
      const roundtripped = readProjectPayload(serializeProject(state), `property-${iteration}.lumina`);
      const targetDocument = roundtripped.documentsById[documentId];
      if (!targetDocument || targetDocument.name !== sourceDocument.name) {
        failures.push({ iteration, reason: 'project roundtrip lost active document identity' });
      }
      if (roundtripped.documentOrder.join(',') !== state.documentOrder.join(',')) {
        failures.push({ iteration, reason: 'project roundtrip changed document order' });
      }
    } catch (error) {
      failures.push({ iteration, reason: `project roundtrip threw: ${error instanceof Error ? error.message : String(error)}` });
    }

    try {
      const roundtripped = readPsdLitePayload(serializePsdLite(state), `property-${iteration}.psdlite`);
      const targetDocument = roundtripped.documentsById[documentId];
      if (!targetDocument || targetDocument.revisions.length !== sourceDocument.revisions.length) {
        failures.push({ iteration, reason: 'psdlite roundtrip changed revision count' });
      }
    } catch (error) {
      failures.push({ iteration, reason: `psdlite roundtrip threw: ${error instanceof Error ? error.message : String(error)}` });
    }

    const width = 16 + iteration;
    const height = 12 + iteration;
    try {
      const psd = await readPsdFile(createFile(createMinimalPsdBytes(width, height), `property-${iteration}.psd`));
      if (psd.width !== width || psd.height !== height) {
        failures.push({ iteration, reason: 'PSD metadata dimensions did not roundtrip through parser fixture' });
      }
    } catch (error) {
      failures.push({ iteration, reason: `PSD metadata property threw: ${error instanceof Error ? error.message : String(error)}` });
    }

    try {
      const tiff = await readTiffFile(createFile(createMinimalTiffBytes(width, height), `property-${iteration}.tiff`));
      if (tiff.width !== width || tiff.height !== height) {
        failures.push({ iteration, reason: 'TIFF metadata dimensions did not roundtrip through parser fixture' });
      }
    } catch (error) {
      failures.push({ iteration, reason: `TIFF metadata property threw: ${error instanceof Error ? error.message : String(error)}` });
    }
  }

  return {
    projectIterations: iterations,
    psdLiteIterations: iterations,
    metadataIterations: iterations * 2,
    failures,
  };
};
