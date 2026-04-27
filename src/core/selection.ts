import { resolveSelectionContourSampleStep, resolveSelectionPreviewSize } from './selectionPolicy.ts';
import type { CanvasPoint, SelectionBounds, SelectionCombineMode, SelectionState } from './types';

export interface SelectionRegion {
  id: string;
  operation: 'add' | 'subtract' | 'intersect';
  kind: 'bounds' | 'polygon';
  bounds?: SelectionBounds | null;
  points?: CanvasPoint[] | null;
}

const createCanvas = (width: number, height: number) => {
  const canvas = window.document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

const normalizePointList = (points: CanvasPoint[]) =>
  points.map((point) => ({
    x: Math.round(point.x),
    y: Math.round(point.y),
  }));

const clampBounds = (width: number, height: number, bounds: SelectionBounds): SelectionBounds => {
  const x = Math.max(0, Math.min(width, Math.round(bounds.x)));
  const y = Math.max(0, Math.min(height, Math.round(bounds.y)));
  const maxWidth = Math.max(0, width - x);
  const maxHeight = Math.max(0, height - y);

  return {
    x,
    y,
    width: Math.max(0, Math.min(maxWidth, Math.round(bounds.width))),
    height: Math.max(0, Math.min(maxHeight, Math.round(bounds.height))),
  };
};

const pointInBounds = (point: CanvasPoint, bounds: SelectionBounds) =>
  point.x >= bounds.x &&
  point.x <= bounds.x + bounds.width &&
  point.y >= bounds.y &&
  point.y <= bounds.y + bounds.height;

const pointInPolygon = (point: CanvasPoint, polygon: CanvasPoint[]) => {
  let inside = false;

  for (let index = 0, previousIndex = polygon.length - 1; index < polygon.length; previousIndex = index, index += 1) {
    const current = polygon[index];
    const previous = polygon[previousIndex];
    const intersects =
      current.y > point.y !== previous.y > point.y &&
      point.x <
        ((previous.x - current.x) * (point.y - current.y)) / Math.max(0.000001, previous.y - current.y) + current.x;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
};

const regionHasGeometry = (region: SelectionRegion) =>
  (region.kind === 'bounds' && region.bounds && region.bounds.width > 0 && region.bounds.height > 0) ||
  (region.kind === 'polygon' && region.points && region.points.length > 2);

const drawRegion = (context: CanvasRenderingContext2D, region: SelectionRegion) => {
  if (region.kind === 'bounds' && region.bounds) {
    context.fillRect(region.bounds.x, region.bounds.y, region.bounds.width, region.bounds.height);
    return;
  }

  if (region.kind === 'polygon' && region.points && region.points.length > 2) {
    context.beginPath();
    context.moveTo(region.points[0].x, region.points[0].y);
    region.points.slice(1).forEach((point) => {
      context.lineTo(point.x, point.y);
    });
    context.closePath();
    context.fill();
  }
};

const applyRegionToContext = (context: CanvasRenderingContext2D, region: SelectionRegion) => {
  context.save();
  context.fillStyle = '#ffffff';
  context.globalCompositeOperation =
    region.operation === 'subtract'
      ? 'destination-out'
      : region.operation === 'intersect'
        ? 'source-in'
        : 'source-over';
  drawRegion(context, region);
  context.restore();
};

const buildSelectionMaskCanvas = (
  width: number,
  height: number,
  regions: SelectionRegion[],
) => {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) {
    return canvas;
  }

  regions.filter(regionHasGeometry).forEach((region, index) => {
    if (index === 0 && region.operation === 'intersect') {
      applyRegionToContext(context, {
        ...region,
        operation: 'add',
      });
      return;
    }

    applyRegionToContext(context, region);
  });

  return canvas;
};

export const readBoundsFromMask = (canvas: HTMLCanvasElement): SelectionBounds | null => {
  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  const image = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const alpha = image[(y * canvas.width + x) * 4 + 3];
      if (alpha === 0) {
        continue;
      }

      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  if (maxX < minX || maxY < minY) {
    return null;
  }

  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX + 1),
    height: Math.max(1, maxY - minY + 1),
  };
};

const ensureSelectionRegions = (selection: SelectionState): SelectionRegion[] => {
  if (selection.regions?.length) {
    return selection.regions.filter(regionHasGeometry).map((region) => ({
      ...region,
      bounds: region.bounds ? { ...region.bounds } : null,
      points: region.points ? normalizePointList(region.points) : null,
    }));
  }

  if (selection.mode === 'polygon' && selection.polygonPoints?.length) {
    return [
      {
        id: 'selection-region-polygon',
        operation: 'add',
        kind: 'polygon',
        points: normalizePointList(selection.polygonPoints),
      },
    ];
  }

  if (selection.mode === 'bounds' && selection.bounds) {
    return [
      {
        id: 'selection-region-bounds',
        operation: 'add',
        kind: 'bounds',
        bounds: { ...selection.bounds },
      },
    ];
  }

  return [];
};

export const createSelectionRegionFromBounds = (
  id: string,
  bounds: SelectionBounds,
  operation: SelectionRegion['operation'] = 'add',
): SelectionRegion => ({
  id,
  operation,
  kind: 'bounds',
  bounds: { ...bounds },
});

export const createSelectionRegionFromPolygon = (
  id: string,
  points: CanvasPoint[],
  operation: SelectionRegion['operation'] = 'add',
): SelectionRegion => ({
  id,
  operation,
  kind: 'polygon',
  points: normalizePointList(points),
});

export const pointInSelection = (selection: SelectionState, point: CanvasPoint) => {
  const regions = ensureSelectionRegions(selection);
  if (regions.length === 0) {
    return false;
  }

  let inside = false;
  regions.forEach((region, index) => {
    const hits =
      region.kind === 'bounds' && region.bounds
        ? pointInBounds(point, region.bounds)
        : region.kind === 'polygon' && region.points
          ? pointInPolygon(point, region.points)
          : false;

    if (index === 0) {
      inside = region.operation === 'subtract' ? false : hits;
      return;
    }

    if (region.operation === 'add') {
      inside = inside || hits;
      return;
    }

    if (region.operation === 'subtract') {
      if (hits) {
        inside = false;
      }
      return;
    }

    inside = inside && hits;
  });

  return selection.inverted ? !inside : inside;
};

export const rasterizeSelection = (
  selection: SelectionState,
  width: number,
  height: number,
) => buildSelectionMaskCanvas(width, height, ensureSelectionRegions(selection));

export const renderSelectionMaskToCanvas = (
  selection: SelectionState,
  width: number,
  height: number,
) => {
  const preview = resolveSelectionPreviewSize(width, height);
  const baseMask = createCanvas(preview.width, preview.height);
  const context = baseMask.getContext('2d');
  if (!context) {
    return baseMask;
  }

  context.save();
  context.scale(preview.scaleX, preview.scaleY);
  ensureSelectionRegions(selection).forEach((region, index) => {
    if (index === 0 && region.operation === 'intersect') {
      applyRegionToContext(context, {
        ...region,
        operation: 'add',
      });
      return;
    }

    applyRegionToContext(context, region);
  });
  context.restore();

  if (selection.mode === 'none' || selection.feather <= 0) {
    return baseMask;
  }

  const blurredMask = createCanvas(preview.width, preview.height);
  const blurredContext = blurredMask.getContext('2d');
  if (!blurredContext) {
    return baseMask;
  }

  blurredContext.filter = `blur(${Math.min(24, selection.feather / 4) * Math.max(preview.scaleX, preview.scaleY)}px)`;
  blurredContext.drawImage(baseMask, 0, 0);
  return blurredMask;
};

const buildContourChainsFromMask = (mask: HTMLCanvasElement) => {
  const context = mask.getContext('2d');
  if (!context) {
    return [] as Array<Array<{ x: number; y: number }>>;
  }

  const image = context.getImageData(0, 0, mask.width, mask.height).data;
  const sampleStep = resolveSelectionContourSampleStep(mask.width, mask.height);
  const pointKey = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
  const parsePointKey = (key: string) => {
    const [x, y] = key.split(',').map(Number);
    return { x, y };
  };
  const contourSegments: Array<[{ x: number; y: number }, { x: number; y: number }]> = [];
  const isFilled = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) {
      return false;
    }

    return image[(y * mask.width + x) * 4 + 3] > 16;
  };

  for (let y = 0; y < mask.height; y += sampleStep) {
    for (let x = 0; x < mask.width; x += sampleStep) {
      const topLeft = isFilled(x, y) ? 1 : 0;
      const topRight = isFilled(x + sampleStep, y) ? 1 : 0;
      const bottomRight = isFilled(x + sampleStep, y + sampleStep) ? 1 : 0;
      const bottomLeft = isFilled(x, y + sampleStep) ? 1 : 0;
      const state = topLeft * 8 + topRight * 4 + bottomRight * 2 + bottomLeft;
      if (state === 0 || state === 15) {
        continue;
      }

      const leftMid = { x, y: y + sampleStep / 2 };
      const rightMid = { x: x + sampleStep, y: y + sampleStep / 2 };
      const topMid = { x: x + sampleStep / 2, y };
      const bottomMid = { x: x + sampleStep / 2, y: y + sampleStep };

      switch (state) {
        case 1:
        case 14:
          contourSegments.push([leftMid, bottomMid]);
          break;
        case 2:
        case 13:
          contourSegments.push([bottomMid, rightMid]);
          break;
        case 3:
        case 12:
          contourSegments.push([leftMid, rightMid]);
          break;
        case 4:
        case 11:
          contourSegments.push([topMid, rightMid]);
          break;
        case 5:
          contourSegments.push([leftMid, topMid], [bottomMid, rightMid]);
          break;
        case 6:
        case 9:
          contourSegments.push([topMid, bottomMid]);
          break;
        case 7:
        case 8:
          contourSegments.push([leftMid, topMid]);
          break;
        case 10:
          contourSegments.push([topMid, rightMid], [leftMid, bottomMid]);
          break;
        default:
          break;
      }
    }
  }

  if (contourSegments.length === 0) {
    return [] as Array<Array<{ x: number; y: number }>>;
  }

  const adjacency = new Map<string, string[]>();
  contourSegments.forEach(([start, end]) => {
    const startKey = pointKey(start.x, start.y);
    const endKey = pointKey(end.x, end.y);
    adjacency.set(startKey, [...(adjacency.get(startKey) ?? []), endKey]);
    adjacency.set(endKey, [...(adjacency.get(endKey) ?? []), startKey]);
  });

  const consumed = new Set<string>();
  const edgeId = (startKey: string, endKey: string) => `${startKey}->${endKey}`;
  const chains: Array<Array<{ x: number; y: number }>> = [];

  contourSegments.forEach(([segmentStart, segmentEnd]) => {
    const startKey = pointKey(segmentStart.x, segmentStart.y);
    const endKey = pointKey(segmentEnd.x, segmentEnd.y);
    const startEdge = edgeId(startKey, endKey);
    const reverseEdge = edgeId(endKey, startKey);
    if (consumed.has(startEdge) || consumed.has(reverseEdge)) {
      return;
    }

    const chain = [parsePointKey(startKey), parsePointKey(endKey)];
    consumed.add(startEdge);
    consumed.add(reverseEdge);

    let currentKey = endKey;
    while (true) {
      const nextKey = (adjacency.get(currentKey) ?? []).find((candidate) => !consumed.has(edgeId(currentKey, candidate)));
      if (!nextKey) {
        break;
      }

      consumed.add(edgeId(currentKey, nextKey));
      consumed.add(edgeId(nextKey, currentKey));
      chain.push(parsePointKey(nextKey));
      currentKey = nextKey;
    }

    if (chain.length > 1) {
      chains.push(chain);
    }
  });

  return chains;
};

export const traceSelectionPolygonFromMask = (mask: HTMLCanvasElement) => {
  const chains = buildContourChainsFromMask(mask);
  const longestChain = chains.sort((a, b) => b.length - a.length)[0];
  if (!longestChain || longestChain.length < 3) {
    return null;
  }

  const simplifyStep = Math.max(1, Math.floor(longestChain.length / 400));
  const simplified = longestChain.filter((_, index) => index % simplifyStep === 0).map((point) => ({
    x: Math.round(point.x),
    y: Math.round(point.y),
  }));

  if (simplified.length < 3) {
    return null;
  }

  return simplified;
};

export const extractSelectionContourPath = (
  selection: SelectionState,
  width: number,
  height: number,
) => {
  if (selection.mode === 'none') {
    return '';
  }

  const mask = rasterizeSelection(selection, width, height);
  const context = mask.getContext('2d');
  if (!context) {
    return '';
  }

  const image = context.getImageData(0, 0, mask.width, mask.height).data;
  const sampleStep = resolveSelectionContourSampleStep(width, height);
  const verticalSegments = new Map<string, Array<{ start: number; end: number }>>();
  const horizontalSegments = new Map<string, Array<{ start: number; end: number }>>();
  const isFilled = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= mask.width || y >= mask.height) {
      return false;
    }

    return image[(y * mask.width + x) * 4 + 3] > 16;
  };
  const pushVertical = (x: number, start: number, end: number) => {
    const key = `${x}`;
    const entries = verticalSegments.get(key) ?? [];
    const previous = entries.at(-1);
    if (previous && previous.end === start) {
      previous.end = end;
    } else {
      entries.push({ start, end });
    }
    verticalSegments.set(key, entries);
  };
  const pushHorizontal = (y: number, start: number, end: number) => {
    const key = `${y}`;
    const entries = horizontalSegments.get(key) ?? [];
    const previous = entries.at(-1);
    if (previous && previous.end === start) {
      previous.end = end;
    } else {
      entries.push({ start, end });
    }
    horizontalSegments.set(key, entries);
  };

  for (let y = 0; y < mask.height; y += sampleStep) {
    for (let x = 0; x < mask.width; x += sampleStep) {
      if (!isFilled(x, y)) {
        continue;
      }

      const nextX = Math.min(mask.width, x + sampleStep);
      const nextY = Math.min(mask.height, y + sampleStep);

      if (!isFilled(x - sampleStep, y)) {
        pushVertical(x, y, nextY);
      }

      if (!isFilled(nextX, y)) {
        pushVertical(nextX, y, nextY);
      }

      if (!isFilled(x, y - sampleStep)) {
        pushHorizontal(y, x, nextX);
      }

      if (!isFilled(x, nextY)) {
        pushHorizontal(nextY, x, nextX);
      }
    }
  }

  const pathParts: string[] = [];
  buildContourChainsFromMask(mask).forEach((chain) => {
    pathParts.push(`M ${chain[0].x} ${chain[0].y} ${chain.slice(1).map((point) => `L ${point.x} ${point.y}`).join(' ')}`);
  });

  if (pathParts.length > 0) {
    return pathParts.join(' ');
  }

  [...verticalSegments.entries()].forEach(([x, segments]) => {
    segments.forEach((segment) => {
      pathParts.push(`M ${x} ${segment.start} L ${x} ${segment.end}`);
    });
  });
  [...horizontalSegments.entries()].forEach(([y, segments]) => {
    segments.forEach((segment) => {
      pathParts.push(`M ${segment.start} ${y} L ${segment.end} ${y}`);
    });
  });

  return pathParts.join(' ');
};

export const createSelectionStateFromRegion = (
  width: number,
  height: number,
  currentSelection: SelectionState,
  region: SelectionRegion,
  combineMode: SelectionCombineMode,
): SelectionState => {
  const nextRegions =
    combineMode === 'replace' || currentSelection.mode === 'none'
      ? [{ ...region, operation: 'add' as const }]
      : [
          ...ensureSelectionRegions(currentSelection),
          {
            ...region,
            operation: combineMode,
          },
        ];
  const maskCanvas = buildSelectionMaskCanvas(width, height, nextRegions);
  const bounds = readBoundsFromMask(maskCanvas);

  if (!bounds) {
    return {
      mode: 'none',
      bounds: null,
      polygonPoints: null,
      regions: null,
      feather: currentSelection.feather,
      inverted: false,
    };
  }

  const primaryPolygon =
    nextRegions.length === 1 && nextRegions[0].kind === 'polygon' && nextRegions[0].points
      ? normalizePointList(nextRegions[0].points)
      : null;

  return {
    mode: primaryPolygon ? 'polygon' : 'bounds',
    bounds: clampBounds(width, height, bounds),
    polygonPoints: primaryPolygon,
    regions: nextRegions,
    feather: currentSelection.feather,
    inverted: false,
  };
};

export const translateSelection = (
  selection: SelectionState,
  width: number,
  height: number,
  deltaX: number,
  deltaY: number,
): SelectionState => {
  if (selection.mode === 'none') {
    return selection;
  }

  const nextRegions = ensureSelectionRegions(selection).map((region) => ({
    ...region,
    bounds: region.bounds
      ? clampBounds(width, height, {
          x: region.bounds.x + deltaX,
          y: region.bounds.y + deltaY,
          width: region.bounds.width,
          height: region.bounds.height,
        })
      : null,
    points: region.points
      ? region.points.map((point) => ({
          x: Math.max(0, Math.min(width, Math.round(point.x + deltaX))),
          y: Math.max(0, Math.min(height, Math.round(point.y + deltaY))),
        }))
      : null,
  }));

  const maskCanvas = buildSelectionMaskCanvas(width, height, nextRegions);
  const bounds = readBoundsFromMask(maskCanvas);

  if (!bounds) {
    return {
      mode: 'none',
      bounds: null,
      polygonPoints: null,
      regions: null,
      feather: selection.feather,
      inverted: false,
    };
  }

  const primaryPolygon =
    nextRegions.length === 1 && nextRegions[0].kind === 'polygon' && nextRegions[0].points
      ? normalizePointList(nextRegions[0].points)
      : null;

  return {
    ...selection,
    mode: primaryPolygon ? 'polygon' : 'bounds',
    bounds,
    polygonPoints: primaryPolygon,
    regions: nextRegions,
  };
};
