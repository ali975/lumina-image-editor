import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createBrushPreviewRenderer } from '../../core/brushPreviewRenderer';
import { renderDocumentComposite } from '../../core/compositor';
import { rgbToHex } from '../../core/color';
import { hitTestVisibleLayer } from '../../core/hitTest';
import { normalizePointerPressure, resolvePointerInteractionModifiers } from '../../core/interactionInputPolicy';
import { extractSelectionContourPath, renderSelectionMaskToCanvas } from '../../core/selection';
import { resolveSelectionStressProfile } from '../../core/selectionPolicy.ts';
import { resolvePreviewLod } from '../../core/tileLod';
import { getTransformBounds } from '../../core/transform';
import {
  getElementContentRect,
  screenToCanvasCoordinateFromStageRect,
  screenToCanvasPointFromStageRect,
  zoomViewportAroundCanvasPoint,
} from '../../core/viewport';
import { useEditorStore } from '../../store/editorStore';
import { cn } from '../../utils/cn';
import type { CanvasPoint, ResizeHandle, SelectionState } from '../../core/types';

const PAINT_TOOLS = new Set(['brush', 'pencil', 'eraser']);
const RETOUCH_TOOLS = new Set(['clone', 'healing', 'blur', 'dodge', 'historyBrush']);
export const Canvas: React.FC = () => {
  const {
    documents,
    activeDocumentId,
    activeTool,
    brush,
    toolPresets,
    setViewport,
    setActiveLayer,
    setPrimaryColor,
    setSecondaryColor,
    setPerformanceMetrics,
    createTextLayerAt,
    updateTextLayer,
    magicWandSelect,
    beginLayerResizeInteraction,
    beginCanvasInteraction,
    updateCanvasInteraction,
    endCanvasInteraction,
    replacePendingPath,
    replaceShapePath,
    replaceVectorMaskPath,
    commitPendingPath,
  } = useEditorStore();
  const activeDoc = documents.find(d => d.id === activeDocumentId);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageSurfaceRef = useRef<HTMLDivElement>(null);
  const activeStageRectRef = useRef<DOMRect | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const brushPreviewCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const brushPreviewRendererRef = useRef<ReturnType<typeof createBrushPreviewRenderer> | null>(null);
  const activeDocRenderRef = useRef<typeof activeDoc | null>(null);
  const textEditorRef = useRef<HTMLTextAreaElement>(null);
  const isPointerActiveRef = useRef(false);
  const lastClientPointRef = useRef<{ x: number; y: number } | null>(null);
  const renderSequenceRef = useRef(0);
  const renderInFlightRef = useRef(false);
  const renderFrameRef = useRef<number | null>(null);
  const pendingRenderRef = useRef<{
    document: typeof activeDoc;
    maxPreviewPixels?: number;
  } | null>(null);
  const queuedPointRef = useRef<{ point: CanvasPoint; screenPoint: { x: number; y: number }; pressure: number } | null>(null);
  const updateFrameRef = useRef<number | null>(null);
  const [editingTextLayerId, setEditingTextLayerId] = useState<string | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [textInitialValue, setTextInitialValue] = useState('');
  const [hoverPoint, setHoverPoint] = useState<CanvasPoint | null>(null);
  const [pathDraft, setPathDraft] = useState<{
    target: 'pending' | 'shape' | 'vectorMask';
    layerId?: string;
    path: {
      id: string;
      closed: boolean;
      points: Array<{ x: number; y: number; handleIn?: { x: number; y: number } | null; handleOut?: { x: number; y: number } | null }>;
    };
  } | null>(null);
  const [pathDragState, setPathDragState] = useState<{
    target: 'pending' | 'shape' | 'vectorMask';
    layerId?: string;
    pointIndex: number;
    handle: 'anchor' | 'in' | 'out';
  } | null>(null);
  const [textPlacementDraft, setTextPlacementDraft] = useState<{
    origin: CanvasPoint;
    current: CanvasPoint;
  } | null>(null);

  useEffect(() => {
    activeDocRenderRef.current = activeDoc;
  }, [activeDoc]);

  useEffect(() => {
    const previewCanvas = brushPreviewCanvasRef.current;
    if (!previewCanvas || brushPreviewRendererRef.current) {
      return;
    }

    const renderer = createBrushPreviewRenderer(previewCanvas);
    brushPreviewRendererRef.current = renderer;
    setPerformanceMetrics({
      brushPreviewPath: renderer.path,
      shaderCompileMs: Number(renderer.shaderCompileMs.toFixed(2)),
    });
  }, [setPerformanceMetrics]);

  useEffect(() => {
    if (!editingTextLayerId) {
      return;
    }

    textEditorRef.current?.focus();
    textEditorRef.current?.select();
  }, [editingTextLayerId]);

  useEffect(() => {
    const renderDocument = activeDocRenderRef.current;
    if (!renderDocument || !previewCanvasRef.current) {
      return;
    }

    const previewLod = resolvePreviewLod({
      width: renderDocument.width,
      height: renderDocument.height,
      interactionMode: renderDocument.interactionMode,
    });

    pendingRenderRef.current = {
      document: renderDocument,
      maxPreviewPixels: previewLod.maxPreviewPixels,
    };

    const scheduleRender = () => {
      if (renderInFlightRef.current || renderFrameRef.current) {
        return;
      }

      renderFrameRef.current = window.requestAnimationFrame(() => {
        renderFrameRef.current = null;
        const nextRender = pendingRenderRef.current;
        if (!nextRender?.document || !previewCanvasRef.current) {
          return;
        }

        const nextDocument = nextRender.document;
        pendingRenderRef.current = null;
        renderInFlightRef.current = true;
        const renderId = ++renderSequenceRef.current;
        const startedAt = performance.now();

        void renderDocumentComposite(nextDocument, {
          preferDocumentCache: nextDocument.interactionMode === 'idle',
          preferLayerCache: true,
          maxPreviewPixels: nextRender.maxPreviewPixels,
          invalidationKey: nextDocument.interactionMode === 'idle' ? undefined : nextDocument.compositeVersion,
        })
          .then((canvas) => {
            if (renderId !== renderSequenceRef.current || !previewCanvasRef.current) {
              return;
            }

            const previewCanvas = previewCanvasRef.current;
            if (previewCanvas.width !== canvas.width || previewCanvas.height !== canvas.height) {
              previewCanvas.width = canvas.width;
              previewCanvas.height = canvas.height;
            }

            const previewContext = previewCanvas.getContext('2d');
            if (!previewContext) {
              return;
            }

            previewContext.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
            previewContext.imageSmoothingEnabled = true;
            previewContext.imageSmoothingQuality = nextRender.maxPreviewPixels ? 'medium' : 'high';
            previewContext.drawImage(canvas, 0, 0);

            const tileCount = nextDocument.scene.layers.reduce((sum, layer) => sum + layer.buffer.allocatedTiles, 0);
            const selectionPreviewBytes = nextDocument.selection.mode === 'none'
              ? 0
              : resolveSelectionStressProfile(nextDocument.width, nextDocument.height).previewBytes;
            const estimatedMemoryMb = Number((((tileCount * 256 * 256 * 4) + selectionPreviewBytes) / (1024 * 1024)).toFixed(1));
            setPerformanceMetrics({
              lastFrameMs: Number((performance.now() - startedAt).toFixed(2)),
              tileCount,
              estimatedMemoryMb,
              compositePath: 'cpu',
              previewLodTier: previewLod.tier,
            });
          })
          .catch(() => {
            // Keep previous rendered frame on preview failures.
          })
          .finally(() => {
            renderInFlightRef.current = false;
            if (pendingRenderRef.current) {
              scheduleRender();
            }
          });
      });
    };

    scheduleRender();

    return () => {
      if (renderFrameRef.current) {
        window.cancelAnimationFrame(renderFrameRef.current);
        renderFrameRef.current = null;
      }
    };
  }, [activeDoc?.id, activeDoc?.compositeVersion, setPerformanceMetrics]);

  useEffect(
    () => () => {
      if (updateFrameRef.current) {
        window.cancelAnimationFrame(updateFrameRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const brushPreviewCanvas = brushPreviewCanvasRef.current;
    const brushPreviewRenderer = brushPreviewRendererRef.current;
    if (!brushPreviewCanvas || !brushPreviewRenderer || !activeDoc) {
      return;
    }

    const previewStroke = activeDoc.interactionPreview.paintStroke
      ? {
          ...activeDoc.interactionPreview.paintStroke,
          color:
            activeDoc.interactionPreview.paintStroke.target === 'mask'
              ? '#fbbf24'
              : activeDoc.interactionPreview.paintStroke.mode === 'erase'
                ? '#f8fafc'
                : activeDoc.interactionPreview.paintStroke.color,
        }
      : null;

    const renderDuration = brushPreviewRenderer.render(previewStroke, activeDoc.width, activeDoc.height);
    setPerformanceMetrics({
      brushPreviewPath: brushPreviewRenderer.path,
      shaderCompileMs: Number(brushPreviewRenderer.shaderCompileMs.toFixed(2)),
      brushPreviewMs: Number(renderDuration.toFixed(2)),
    });
  }, [
    activeDoc,
    activeDoc?.height,
    activeDoc?.interactionPreview.paintStroke,
    activeDoc?.width,
    setPerformanceMetrics,
  ]);

  const selection = activeDoc?.selection ?? null;
  const selectionWidth = activeDoc?.width ?? 0;
  const selectionHeight = activeDoc?.height ?? 0;
  const quickMaskEnabled = activeDoc?.quickMaskEnabled ?? false;
  const selectionMaskPreviewUrl = useMemo(() => {
    if (
      !selection ||
      !quickMaskEnabled ||
      selection.mode === 'none' ||
      !selection.regions?.length
    ) {
      return null;
    }

    return renderSelectionMaskToCanvas(selection as SelectionState, selectionWidth, selectionHeight).toDataURL('image/png');
  }, [quickMaskEnabled, selection, selectionHeight, selectionWidth]);
  const selectionContourPath = useMemo(() => {
    if (!selection || selection.mode === 'none') {
      return '';
    }

    return extractSelectionContourPath(selection as SelectionState, selectionWidth, selectionHeight);
  }, [selection, selectionHeight, selectionWidth]);

  useEffect(() => {
    if (!activeDoc) {
      return;
    }

    const handleZoomRequest = (event: Event) => {
      const detail = (event as CustomEvent<{ factor?: number; zoom?: number }>).detail;
      const container = containerRef.current;
      if (!detail || !container) {
        return;
      }

      const containerRect = getElementContentRect(container);
      const fallbackX = containerRect.left + containerRect.width / 2;
      const fallbackY = containerRect.top + containerRect.height / 2;
      const clientX = lastClientPointRef.current?.x ?? fallbackX;
      const clientY = lastClientPointRef.current?.y ?? fallbackY;
      const stageRect = activeStageRectRef.current ?? stageSurfaceRef.current?.getBoundingClientRect();
      if (!stageRect) {
        return;
      }

      const canvasPoint = screenToCanvasCoordinateFromStageRect(clientX, clientY, {
        stageRect,
        documentWidth: activeDoc.width,
        documentHeight: activeDoc.height,
      });
      const nextViewport = zoomViewportAroundCanvasPoint({
        containerRect,
        documentWidth: activeDoc.width,
        documentHeight: activeDoc.height,
        clientX,
        clientY,
        canvasPoint,
        nextZoom: detail.zoom ?? activeDoc.zoom * (detail.factor ?? 1),
      });

      setViewport(activeDoc.id, nextViewport);
    };

    window.addEventListener('lumina:zoom-request', handleZoomRequest as EventListener);
    return () => window.removeEventListener('lumina:zoom-request', handleZoomRequest as EventListener);
  }, [activeDoc, setViewport]);

  useEffect(() => {
    const overlayCanvas = overlayCanvasRef.current;
    if (!overlayCanvas || !activeDoc) {
      return;
    }

    if (overlayCanvas.width !== activeDoc.width || overlayCanvas.height !== activeDoc.height) {
      overlayCanvas.width = activeDoc.width;
      overlayCanvas.height = activeDoc.height;
    }

    const context = overlayCanvas.getContext('2d');
    if (!context) {
      return;
    }

    const liveRetouchStroke = activeDoc.interactionPreview.retouchStroke;
    const showBrushCursor =
      hoverPoint &&
      (PAINT_TOOLS.has(activeTool) || RETOUCH_TOOLS.has(activeTool) || activeTool === 'eyedropper');

    context.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    const drawStrokeOverlay = (
      points: Array<{ x: number; y: number }>,
      size: number,
      strokeStyle: string,
      opacity: number,
    ) => {
      if (points.length === 0) {
        return;
      }

      context.save();
      context.globalAlpha = opacity;
      context.strokeStyle = strokeStyle;
      context.fillStyle = strokeStyle;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.lineWidth = size;

      if (points.length === 1) {
        context.beginPath();
        context.arc(points[0].x, points[0].y, size / 2, 0, Math.PI * 2);
        context.fill();
        context.restore();
        return;
      }

      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => {
        context.lineTo(point.x, point.y);
      });
      context.stroke();
      context.restore();
    };

    if (liveRetouchStroke) {
      drawStrokeOverlay(liveRetouchStroke.points, liveRetouchStroke.size, 'rgba(96,165,250,0.82)', 0.78);

      if (liveRetouchStroke.sourcePoint) {
        const sourceRadius = Math.max(6, liveRetouchStroke.size / 2);
        context.save();
        context.strokeStyle = 'rgba(16,185,129,0.95)';
        context.lineWidth = 1.5;
        context.setLineDash([6, 4]);
        context.beginPath();
        context.arc(liveRetouchStroke.sourcePoint.x, liveRetouchStroke.sourcePoint.y, sourceRadius, 0, Math.PI * 2);
        context.stroke();
        context.setLineDash([]);
        context.beginPath();
        context.moveTo(liveRetouchStroke.sourcePoint.x - sourceRadius, liveRetouchStroke.sourcePoint.y);
        context.lineTo(liveRetouchStroke.sourcePoint.x + sourceRadius, liveRetouchStroke.sourcePoint.y);
        context.moveTo(liveRetouchStroke.sourcePoint.x, liveRetouchStroke.sourcePoint.y - sourceRadius);
        context.lineTo(liveRetouchStroke.sourcePoint.x, liveRetouchStroke.sourcePoint.y + sourceRadius);
        context.stroke();
        context.restore();
      }
    }

    if (!showBrushCursor) {
      return;
    }

    const cursorRadius = activeTool === 'eyedropper' ? 8 : Math.max(0.5, brush.size / 2);
    const hardRadius =
      activeTool === 'eyedropper' ? 0 : Math.max(0.5, cursorRadius * Math.max(0, Math.min(100, brush.hardness)) / 100);
    const showOnlyCrosshairWhilePainting =
      activeDoc.interactionMode === 'paint' && activeTool !== 'eyedropper' && brush.size >= 160;
    const cursorStroke = activeTool === 'eraser' ? 'rgba(248,250,252,0.95)' : 'rgba(255,255,255,0.96)';
    const shadowStroke = 'rgba(15,23,42,0.72)';
    const centerX = hoverPoint.x;
    const centerY = hoverPoint.y;

    context.save();
    context.lineCap = 'round';
    context.lineJoin = 'round';

    if (!showOnlyCrosshairWhilePainting) {
      context.beginPath();
      context.arc(centerX, centerY, cursorRadius, 0, Math.PI * 2);
      context.strokeStyle = shadowStroke;
      context.lineWidth = 3;
      context.stroke();

      context.beginPath();
      context.arc(centerX, centerY, cursorRadius, 0, Math.PI * 2);
      context.strokeStyle = cursorStroke;
      context.lineWidth = 1;
      context.stroke();

      if (activeTool !== 'eyedropper' && brush.hardness < 100 && hardRadius < cursorRadius - 0.75) {
        context.beginPath();
        context.arc(centerX, centerY, hardRadius, 0, Math.PI * 2);
        context.setLineDash([4, 3]);
        context.strokeStyle = 'rgba(148,163,184,0.9)';
        context.lineWidth = 1;
        context.stroke();
        context.setLineDash([]);
      }
    }

    const crosshairLength = activeTool === 'eyedropper' ? 8 : Math.min(12, cursorRadius + 3);
    context.strokeStyle = shadowStroke;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(centerX - crosshairLength, centerY);
    context.lineTo(centerX + crosshairLength, centerY);
    context.moveTo(centerX, centerY - crosshairLength);
    context.lineTo(centerX, centerY + crosshairLength);
    context.stroke();

    context.strokeStyle = showOnlyCrosshairWhilePainting ? 'rgba(251,191,36,0.96)' : 'rgba(15,23,42,0.9)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(centerX - crosshairLength, centerY);
    context.lineTo(centerX + crosshairLength, centerY);
    context.moveTo(centerX, centerY - crosshairLength);
    context.lineTo(centerX, centerY + crosshairLength);
    context.stroke();
    context.restore();
  }, [activeDoc, activeTool, brush.hardness, brush.size, hoverPoint]);

  if (!activeDoc) return null;

  const scale = activeDoc.zoom / 100;
  const editingTextLayer =
    editingTextLayerId
      ? activeDoc.scene.layers.find((layer) => layer.id === editingTextLayerId && layer.kind === 'text')
      : null;
  const activeSceneLayer = activeDoc.scene.layers.find((layer) => layer.id === activeDoc.activeLayerId);
  const activeSceneBounds = activeSceneLayer ? getTransformBounds(activeSceneLayer.transform) : null;
  const editingTextBounds = editingTextLayer ? getTransformBounds(editingTextLayer.transform) : null;
  const activePathSource = pathDraft
    ? pathDraft
    : activeDoc.pendingPath
      ? { target: 'pending' as const, path: activeDoc.pendingPath }
      : activeSceneLayer?.path
        ? { target: 'shape' as const, layerId: activeSceneLayer.id, path: activeSceneLayer.path }
        : activeSceneLayer?.vectorMask
          ? { target: 'vectorMask' as const, layerId: activeSceneLayer.id, path: activeSceneLayer.vectorMask.path }
          : null;
  const selectedSceneLayers = activeDoc.scene.layers.filter(
    (layer) => activeDoc.selectedLayerIds.includes(layer.id) && layer.kind !== 'group',
  );
  const multiSelectionBounds =
    selectedSceneLayers.length > 1
      ? {
          x: Math.min(...selectedSceneLayers.map((layer) => layer.transform.x)),
          y: Math.min(...selectedSceneLayers.map((layer) => layer.transform.y)),
          right: Math.max(...selectedSceneLayers.map((layer) => layer.transform.x + layer.transform.width)),
          bottom: Math.max(...selectedSceneLayers.map((layer) => layer.transform.y + layer.transform.height)),
        }
      : null;

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const stageSurface = stageSurfaceRef.current;
    if (!stageSurface) {
      return { x: 0, y: 0 };
    }

    const stageRect = activeStageRectRef.current ?? stageSurface.getBoundingClientRect();

    return screenToCanvasPointFromStageRect(clientX, clientY, {
      stageRect,
      documentWidth: activeDoc.width,
      documentHeight: activeDoc.height,
    });
  };

  const queueInteractionUpdate = (point: CanvasPoint, screenPoint: { x: number; y: number }, pressure: number) => {
    queuedPointRef.current = { point, screenPoint, pressure };
    if (updateFrameRef.current) {
      return;
    }

    updateFrameRef.current = window.requestAnimationFrame(() => {
      updateFrameRef.current = null;
      if (queuedPointRef.current) {
        updateCanvasInteraction(queuedPointRef.current.point, {
          screenPoint: queuedPointRef.current.screenPoint,
          pressure: queuedPointRef.current.pressure,
        });
        queuedPointRef.current = null;
      }
    });
  };

  const flushQueuedInteractionPoint = () => {
    if (!queuedPointRef.current) {
      return;
    }

    updateCanvasInteraction(queuedPointRef.current.point, {
      screenPoint: queuedPointRef.current.screenPoint,
      pressure: queuedPointRef.current.pressure,
    });
    queuedPointRef.current = null;
  };

  const sampleCompositeColor = (point: CanvasPoint) => {
    const previewCanvas = previewCanvasRef.current;
    if (!previewCanvas) {
      return '#000000';
    }

    const context = previewCanvas.getContext('2d');
    if (!context) {
      return '#000000';
    }

    const sampleX = Math.round((point.x / Math.max(1, activeDoc.width - 1)) * Math.max(0, previewCanvas.width - 1));
    const sampleY = Math.round((point.y / Math.max(1, activeDoc.height - 1)) * Math.max(0, previewCanvas.height - 1));
    const pixel = context.getImageData(
      Math.max(0, Math.min(previewCanvas.width - 1, sampleX)),
      Math.max(0, Math.min(previewCanvas.height - 1, sampleY)),
      1,
      1,
    ).data;

    return rgbToHex({ r: pixel[0], g: pixel[1], b: pixel[2] });
  };

  const zoomAtClientPoint = (clientX: number, clientY: number, nextZoom: number) => {
    const container = containerRef.current;
    const stageRect = activeStageRectRef.current ?? stageSurfaceRef.current?.getBoundingClientRect();
    if (!container || !stageRect) {
      return;
    }

    const nextViewport = zoomViewportAroundCanvasPoint({
      containerRect: getElementContentRect(container),
      documentWidth: activeDoc.width,
      documentHeight: activeDoc.height,
      clientX,
      clientY,
      canvasPoint: screenToCanvasCoordinateFromStageRect(clientX, clientY, {
        stageRect,
        documentWidth: activeDoc.width,
        documentHeight: activeDoc.height,
      }),
      nextZoom,
    });

    setViewport(activeDoc.id, nextViewport);
  };

  const commitTextEdit = () => {
    if (!editingTextLayerId) {
      return;
    }

    const nextValue = textDraft.trim().length > 0 ? textDraft : textInitialValue.trim().length > 0 ? textInitialValue : 'Text';
    updateTextLayer(editingTextLayerId, { text: nextValue });
    setEditingTextLayerId(null);
    setTextDraft('');
    setTextInitialValue('');
  };

  const cancelTextEdit = () => {
    setEditingTextLayerId(null);
    setTextDraft('');
    setTextInitialValue('');
  };

  const startTextEditing = (layerId: string, initialText: string) => {
    setEditingTextLayerId(layerId);
    setTextDraft(initialText);
    setTextInitialValue(initialText);
  };

  const normalizeBounds = (start: CanvasPoint, end: CanvasPoint) => ({
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  });

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (editingTextLayerId) {
      commitTextEdit();
    }

    lastClientPointRef.current = { x: event.clientX, y: event.clientY };
    activeStageRectRef.current = stageSurfaceRef.current?.getBoundingClientRect() ?? null;
    const point = getCanvasPoint(event.clientX, event.clientY);
    setHoverPoint(point);
    const hitLayer = hitTestVisibleLayer(activeDoc, point, { includeLocked: true });
    const hitLayerId = hitLayer?.id ?? null;

    if (activeTool === 'zoom') {
      event.preventDefault();
      zoomAtClientPoint(event.clientX, event.clientY, event.altKey ? activeDoc.zoom / 1.25 : activeDoc.zoom * 1.25);
      return;
    }

    if (activeTool === 'text') {
      if (hitLayer?.kind === 'text') {
        setActiveLayer(activeDoc.id, hitLayer.id);
        startTextEditing(hitLayer.id, hitLayer.text ?? 'Text');
        return;
      }

      if (toolPresets.textMode === 'box') {
        isPointerActiveRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        setTextPlacementDraft({ origin: point, current: point });
        return;
      }

      const createdLayerId = createTextLayerAt(point, 'Text');
      if (createdLayerId) {
        setActiveLayer(activeDoc.id, createdLayerId);
        startTextEditing(createdLayerId, 'Text');
      }
      return;
    }

    if (activeTool === 'wand') {
      event.preventDefault();
      void magicWandSelect(point);
      return;
    }

    if (activeTool === 'pen') {
      beginCanvasInteraction(point, null, {
        ...resolvePointerInteractionModifiers(event),
        screenPoint: { x: event.clientX, y: event.clientY },
      });
      return;
    }

    if (activeTool === 'eyedropper') {
      const sampledColor = sampleCompositeColor(point);
      if (event.altKey) {
        setSecondaryColor(sampledColor);
      } else {
        setPrimaryColor(sampledColor);
      }
      return;
    }

    const interactionLayerId =
      activeTool === 'move'
        ? hitLayerId
        : PAINT_TOOLS.has(activeTool) || RETOUCH_TOOLS.has(activeTool)
          ? activeDoc.activeLayerId ?? hitLayerId
        : hitLayerId;

    isPointerActiveRef.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    beginCanvasInteraction(point, interactionLayerId, {
      ...resolvePointerInteractionModifiers(event),
      screenPoint: { x: event.clientX, y: event.clientY },
    });
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    lastClientPointRef.current = { x: event.clientX, y: event.clientY };
    setHoverPoint(getCanvasPoint(event.clientX, event.clientY));

    if (pathDragState && pathDraft) {
      const point = getCanvasPoint(event.clientX, event.clientY);
      setPathDraft((current) => {
        if (!current) {
          return current;
        }

        const nextPath = structuredClone(current.path);
        const entry = nextPath.points[pathDragState.pointIndex];
        if (!entry) {
          return current;
        }

        if (pathDragState.handle === 'anchor') {
          const deltaX = point.x - entry.x;
          const deltaY = point.y - entry.y;
          entry.x = point.x;
          entry.y = point.y;
          if (entry.handleIn) {
            entry.handleIn = { x: entry.handleIn.x + deltaX, y: entry.handleIn.y + deltaY };
          }
          if (entry.handleOut) {
            entry.handleOut = { x: entry.handleOut.x + deltaX, y: entry.handleOut.y + deltaY };
          }
        } else if (pathDragState.handle === 'in') {
          entry.handleIn = point;
        } else {
          entry.handleOut = point;
        }

        return { ...current, path: nextPath };
      });
      return;
    }

    if (!isPointerActiveRef.current) {
      return;
    }

    if (textPlacementDraft) {
      setTextPlacementDraft((current) => (current ? { ...current, current: getCanvasPoint(event.clientX, event.clientY) } : current));
      return;
    }

    queueInteractionUpdate(
      getCanvasPoint(event.clientX, event.clientY),
      { x: event.clientX, y: event.clientY },
      normalizePointerPressure(event.pressure),
    );
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pathDragState && pathDraft) {
      commitPathDraft(pathDraft);
      setPathDragState(null);
      setPathDraft(null);
      activeStageRectRef.current = null;
      return;
    }

    if (!isPointerActiveRef.current) {
      return;
    }

    if (textPlacementDraft) {
      const bounds = normalizeBounds(textPlacementDraft.origin, textPlacementDraft.current);
      const isSmallBox = bounds.width < 8 || bounds.height < 8;
      const createdLayerId = createTextLayerAt(
        { x: bounds.x, y: bounds.y },
        'Text',
        isSmallBox
          ? { mode: 'point' }
          : { width: bounds.width, height: bounds.height, mode: 'box' },
      );
      if (createdLayerId) {
        setActiveLayer(activeDoc.id, createdLayerId);
        startTextEditing(createdLayerId, 'Text');
      }

      setTextPlacementDraft(null);
      isPointerActiveRef.current = false;
      activeStageRectRef.current = null;
      event.currentTarget.releasePointerCapture(event.pointerId);
      return;
    }

    flushQueuedInteractionPoint();
    isPointerActiveRef.current = false;
    activeStageRectRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    endCanvasInteraction();
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    lastClientPointRef.current = { x: event.clientX, y: event.clientY };
    if (activeTool === 'pen') {
      commitPendingPath();
      return;
    }

    const point = getCanvasPoint(event.clientX, event.clientY);
    const hitLayer = hitTestVisibleLayer(activeDoc, point, { includeLocked: true });
    if (!hitLayer || hitLayer.kind !== 'text' || !hitLayer.text) {
      return;
    }

    setActiveLayer(activeDoc.id, hitLayer.id);
    startTextEditing(hitLayer.id, hitLayer.text);
  };

  const commitPathDraft = (draft: NonNullable<typeof pathDraft>) => {
    if (draft.target === 'pending') {
      replacePendingPath(draft.path);
      return;
    }

    if (!draft.layerId) {
      return;
    }

    if (draft.target === 'shape') {
      replaceShapePath(draft.layerId, draft.path);
      return;
    }

    replaceVectorMaskPath(draft.layerId, draft.path);
  };

  const startPathDrag = (
    event: React.PointerEvent<HTMLButtonElement>,
    target: 'pending' | 'shape' | 'vectorMask',
    pointIndex: number,
    handle: 'anchor' | 'in' | 'out',
    layerId?: string,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    if (!activePathSource) {
      return;
    }

    setPathDraft({
      target,
      layerId,
      path: structuredClone(activePathSource.path),
    });
    activeStageRectRef.current = stageSurfaceRef.current?.getBoundingClientRect() ?? null;
    setPathDragState({
      target,
      layerId,
      pointIndex,
      handle,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleResizePointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    layerId: string,
    handle: ResizeHandle,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    isPointerActiveRef.current = true;
    lastClientPointRef.current = { x: event.clientX, y: event.clientY };
    activeStageRectRef.current = stageSurfaceRef.current?.getBoundingClientRect() ?? null;
    event.currentTarget.setPointerCapture(event.pointerId);
    beginLayerResizeInteraction(layerId, handle, getCanvasPoint(event.clientX, event.clientY));
  };

  const handleResizePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isPointerActiveRef.current) {
      return;
    }

    lastClientPointRef.current = { x: event.clientX, y: event.clientY };
    queueInteractionUpdate(
      getCanvasPoint(event.clientX, event.clientY),
      { x: event.clientX, y: event.clientY },
      normalizePointerPressure(event.pressure),
    );
  };

  const handleResizePointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!isPointerActiveRef.current) {
      return;
    }

    flushQueuedInteractionPoint();
    isPointerActiveRef.current = false;
    activeStageRectRef.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    endCanvasInteraction();
  };

  const cursorClass =
    activeDoc.interactionMode === 'pan'
      ? 'cursor-grabbing'
      : activeDoc.interactionMode === 'moveLayer' || activeDoc.interactionMode === 'moveSelection'
        ? 'cursor-grabbing'
        : activeDoc.interactionMode === 'resizeLayer'
          ? 'cursor-grabbing'
          : activeDoc.interactionMode === 'layerMarquee'
            ? 'cursor-crosshair'
            : activeDoc.interactionMode === 'gradient'
              ? 'cursor-crosshair'
              : activeDoc.interactionMode === 'drawShape'
                ? 'cursor-crosshair'
            : activeTool === 'crop'
              ? 'cursor-crosshair'
            : activeTool === 'hand'
              ? 'cursor-grab'
                  : activeTool === 'move'
                    ? 'cursor-move'
                  : PAINT_TOOLS.has(activeTool) || RETOUCH_TOOLS.has(activeTool) || activeTool === 'eyedropper'
                    ? 'cursor-none'
                  : activeTool === 'rectangle' || activeTool === 'gradient' || activeTool === 'pen'
                    ? 'cursor-crosshair'
                  : activeTool === 'marquee' || activeTool === 'lasso' || activeTool === 'wand'
                    ? 'cursor-crosshair'
                    : activeTool === 'zoom'
                      ? 'cursor-zoom-in'
                    : 'cursor-default';

  const resizeHandles: Array<{ id: ResizeHandle; className: string }> = [
    { id: 'nw', className: '-left-1.5 -top-1.5 cursor-nwse-resize' },
    { id: 'n', className: 'left-1/2 -translate-x-1/2 -top-1.5 cursor-ns-resize' },
    { id: 'ne', className: '-right-1.5 -top-1.5 cursor-nesw-resize' },
    { id: 'e', className: '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
    { id: 'se', className: '-right-1.5 -bottom-1.5 cursor-nwse-resize' },
    { id: 's', className: 'left-1/2 -translate-x-1/2 -bottom-1.5 cursor-ns-resize' },
    { id: 'sw', className: '-left-1.5 -bottom-1.5 cursor-nesw-resize' },
    { id: 'w', className: '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
  ];

  const cropPreview = activeDoc.cropPreview;
  const layerMarqueePreview = activeDoc.layerMarqueePreview;
  const liveLassoPoints = activeDoc.interactionPreview.lassoPoints;
  const liveLassoPolyline = liveLassoPoints?.map((point) => `${point.x},${point.y}`).join(' ') ?? '';

  return (
    <div
      ref={containerRef}
      onWheel={(event) => {
        lastClientPointRef.current = { x: event.clientX, y: event.clientY };
        if (activeTool === 'zoom' || event.ctrlKey || event.metaKey) {
          event.preventDefault();
          zoomAtClientPoint(event.clientX, event.clientY, activeDoc.zoom * (event.deltaY > 0 ? 0.9 : 1.1));
          return;
        }

        if (event.altKey) {
          event.preventDefault();
          setViewport(activeDoc.id, {
            panX: activeDoc.panX - Math.round(event.deltaX + event.deltaY),
          });
          return;
        }

        setViewport(activeDoc.id, {
          panX: activeDoc.panX - Math.round(event.deltaX),
          panY: activeDoc.panY - Math.round(event.deltaY),
        });
      }}
      className={cn("flex-1 overflow-hidden bg-[#1a1a1a] flex items-center justify-center p-8 relative", cursorClass)}
    >
      <div
        className="relative"
        style={{
          width: `${activeDoc.width * scale}px`,
          height: `${activeDoc.height * scale}px`,
          transform: `translate(${activeDoc.panX}px, ${activeDoc.panY}px)`,
        }}
      >
        <div
          ref={stageSurfaceRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoverPoint(null)}
          onDoubleClick={handleDoubleClick}
          className="relative bg-white shadow-2xl"
          style={{
            width: `${activeDoc.width}px`,
            height: `${activeDoc.height}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
        {/* Checkerboard Background for transparency */}
        <div className="absolute inset-0 checkerboard" />

        <canvas
          ref={previewCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          width={activeDoc.width}
          height={activeDoc.height}
        />

        <canvas
          ref={brushPreviewCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          width={activeDoc.width}
          height={activeDoc.height}
        />

        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          width={activeDoc.width}
          height={activeDoc.height}
        />

        {selectionMaskPreviewUrl && (
          <img
            src={selectionMaskPreviewUrl}
            alt=""
            className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
          />
        )}

        {liveLassoPoints && liveLassoPolyline && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <polyline
              points={liveLassoPolyline}
              fill="rgba(255,255,255,0.06)"
              stroke="rgba(255,255,255,0.96)"
              strokeWidth={1}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        )}

        {activeDoc.cloneSourcePoint && (
          <div
            className="absolute pointer-events-none border-2 border-emerald-300 rounded-full shadow-[0_0_0_1px_rgba(16,185,129,0.25)]"
            style={{
              left: `${activeDoc.cloneSourcePoint.x - 10}px`,
              top: `${activeDoc.cloneSourcePoint.y - 10}px`,
              width: '20px',
              height: '20px',
            }}
          >
            <div className="absolute left-1/2 top-0 -translate-x-1/2 w-px h-full bg-emerald-300/80" />
            <div className="absolute top-1/2 left-0 -translate-y-1/2 h-px w-full bg-emerald-300/80" />
          </div>
        )}

        {activePathSource && activePathSource.path.points.length > 0 && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <polyline
              points={(activePathSource?.path.points ?? []).map((point) => `${point.x},${point.y}`).join(' ')}
              fill="none"
              stroke="rgba(148, 163, 184, 0.95)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray="8 6"
            />
          </svg>
        )}

        {activePathSource && activePathSource.path.points.map((point, index) => (
          <React.Fragment key={`path-point-${index}`}>
            {point.handleIn && (
              <>
                <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                  <line x1={point.x} y1={point.y} x2={point.handleIn.x} y2={point.handleIn.y} stroke="rgba(148,163,184,0.8)" strokeWidth="1" />
                </svg>
                <button
                  type="button"
                  onPointerDown={(event) => startPathDrag(event, activePathSource.target, index, 'in', activePathSource.layerId)}
                  onPointerMove={handlePointerMove as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  onPointerUp={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  onPointerCancel={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  className="absolute pointer-events-auto w-2.5 h-2.5 rounded-full bg-amber-300 border border-white shadow-sm"
                  style={{ left: `${point.handleIn.x - 5}px`, top: `${point.handleIn.y - 5}px` }}
                />
              </>
            )}
            {point.handleOut && (
              <>
                <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                  <line x1={point.x} y1={point.y} x2={point.handleOut.x} y2={point.handleOut.y} stroke="rgba(148,163,184,0.8)" strokeWidth="1" />
                </svg>
                <button
                  type="button"
                  onPointerDown={(event) => startPathDrag(event, activePathSource.target, index, 'out', activePathSource.layerId)}
                  onPointerMove={handlePointerMove as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  onPointerUp={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  onPointerCancel={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
                  className="absolute pointer-events-auto w-2.5 h-2.5 rounded-full bg-emerald-300 border border-white shadow-sm"
                  style={{ left: `${point.handleOut.x - 5}px`, top: `${point.handleOut.y - 5}px` }}
                />
              </>
            )}
            <button
              type="button"
              onPointerDown={(event) => startPathDrag(event, activePathSource.target, index, 'anchor', activePathSource.layerId)}
              onPointerMove={handlePointerMove as unknown as React.PointerEventHandler<HTMLButtonElement>}
              onPointerUp={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
              onPointerCancel={handlePointerUp as unknown as React.PointerEventHandler<HTMLButtonElement>}
              className="absolute pointer-events-auto w-3 h-3 rounded-full bg-white border border-ui-700 shadow-sm"
              style={{ left: `${point.x - 6}px`, top: `${point.y - 6}px` }}
            />
          </React.Fragment>
        ))}

        {activeDoc.guides.map((guide, index) => (
          <div
            key={`${guide.orientation}-${guide.position}-${index}`}
            className="absolute pointer-events-none"
            style={
              guide.orientation === 'vertical'
                ? {
                    left: `${guide.position}px`,
                    top: `${guide.start}px`,
                    height: `${Math.max(1, guide.end - guide.start)}px`,
                    width: '1px',
                    background: 'rgba(56, 189, 248, 0.9)',
                    boxShadow: '0 0 0 1px rgba(56, 189, 248, 0.18)',
                  }
                : {
                    top: `${guide.position}px`,
                    left: `${guide.start}px`,
                    width: `${Math.max(1, guide.end - guide.start)}px`,
                    height: '1px',
                    background: 'rgba(56, 189, 248, 0.9)',
                    boxShadow: '0 0 0 1px rgba(56, 189, 248, 0.18)',
                  }
            }
          />
        ))}

        {cropPreview && (
          <>
            <div className="absolute inset-0 pointer-events-none bg-black/40" />
            <div
              className="absolute pointer-events-none border border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
              style={{
                left: `${cropPreview.x}px`,
                top: `${cropPreview.y}px`,
                width: `${cropPreview.width}px`,
                height: `${cropPreview.height}px`,
              }}
            >
              <div className="absolute -top-7 left-0 px-2 py-1 rounded bg-ui-950/90 text-[10px] tracking-[0.12em] text-white border border-ui-700">
                CROP {cropPreview.width} x {cropPreview.height} | ENTER APPLY | ESC CANCEL
              </div>
            </div>
          </>
        )}

        {activeDoc.interactionMode === 'gradient' && activeSceneLayer && (
          <div
            className="absolute pointer-events-none border-t border-dashed border-ui-300"
            style={{
              left: `${Math.min(activeSceneLayer.transform.x, activeSceneLayer.transform.x + activeSceneLayer.transform.width)}px`,
              top: `${Math.max(0, activeSceneLayer.transform.y + activeSceneLayer.transform.height / 2)}px`,
              width: `${Math.max(activeSceneLayer.transform.width, 1)}px`,
            }}
          />
        )}

        {layerMarqueePreview && (
          <div
            className="absolute pointer-events-none border border-sky-300/90 bg-sky-400/10 shadow-[0_0_0_1px_rgba(56,189,248,0.18)]"
            style={{
              left: `${layerMarqueePreview.x}px`,
              top: `${layerMarqueePreview.y}px`,
              width: `${layerMarqueePreview.width}px`,
              height: `${layerMarqueePreview.height}px`,
            }}
          >
            <div className="absolute -top-6 left-0 px-2 py-1 rounded bg-ui-950/85 text-[10px] tracking-[0.12em] text-sky-200 border border-sky-400/20">
              LAYER MARQUEE
            </div>
          </div>
        )}

        {editingTextLayer && (
          <textarea
            ref={textEditorRef}
            value={textDraft}
            onChange={(event) => setTextDraft(event.target.value)}
            onBlur={commitTextEdit}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                cancelTextEdit();
              }

              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                commitTextEdit();
              }
            }}
            className="absolute bg-transparent text-white outline-none resize-none overflow-hidden border border-ui-500/80 shadow-[0_0_0_1px_rgba(0,122,204,0.25)]"
            style={{
              left: `${editingTextBounds?.x ?? editingTextLayer.transform.x}px`,
              top: `${editingTextBounds?.y ?? editingTextLayer.transform.y}px`,
              width: `${Math.max(120, editingTextBounds?.width ?? editingTextLayer.transform.width)}px`,
              height: `${editingTextBounds?.height ?? editingTextLayer.transform.height}px`,
              fontFamily: editingTextLayer.fontFamily,
              fontSize: `${editingTextLayer.fontSize ?? 48}px`,
              color: editingTextLayer.textColor ?? '#ffffff',
                fontWeight: 400,
              letterSpacing: editingTextLayer.tracking ? `${editingTextLayer.tracking / 100}em` : 'normal',
              lineHeight: editingTextLayer.leading ?? 1.1,
              textAlign: editingTextLayer.textAlign ?? 'left',
              padding: 0,
              transform: `scale(${editingTextLayer.transform.flipX ? -1 : 1}, ${editingTextLayer.transform.flipY ? -1 : 1})`,
              transformOrigin: 'center',
            }}
          />
        )}

        {textPlacementDraft && (
          <div
            className="absolute pointer-events-none border border-ui-400/90 bg-ui-500/10 shadow-[0_0_0_1px_rgba(56,189,248,0.18)]"
            style={{
              left: `${normalizeBounds(textPlacementDraft.origin, textPlacementDraft.current).x}px`,
              top: `${normalizeBounds(textPlacementDraft.origin, textPlacementDraft.current).y}px`,
              width: `${Math.max(1, normalizeBounds(textPlacementDraft.origin, textPlacementDraft.current).width)}px`,
              height: `${Math.max(1, normalizeBounds(textPlacementDraft.origin, textPlacementDraft.current).height)}px`,
            }}
          />
        )}

        {activeSceneLayer &&
          activeSceneLayer.kind !== 'group' &&
          activeSceneLayer.kind !== 'adjustment' &&
          activeSceneLayer.name !== 'Background' &&
          selectedSceneLayers.length <= 1 && (
            <div
              className="absolute pointer-events-none border border-ui-400/90 shadow-[0_0_0_1px_rgba(56,189,248,0.18)]"
              style={{
                left: `${activeSceneBounds?.x ?? activeSceneLayer.transform.x}px`,
                top: `${activeSceneBounds?.y ?? activeSceneLayer.transform.y}px`,
                width: `${activeSceneBounds?.width ?? activeSceneLayer.transform.width}px`,
                height: `${activeSceneBounds?.height ?? activeSceneLayer.transform.height}px`,
              }}
            >
              {activeDoc.activeEditTarget === 'mask' && (
                <div className="absolute top-2 right-2 px-2 py-1 rounded bg-black/60 text-[10px] tracking-[0.18em] text-white/85 border border-white/15">
                  MASK
                </div>
              )}
              {(activeSceneLayer.transform.flipX || activeSceneLayer.transform.flipY) && (
                <div className="absolute top-2 left-2 px-2 py-1 rounded bg-black/60 text-[10px] tracking-[0.18em] text-white/85 border border-white/15">
                  {activeSceneLayer.transform.flipX ? 'FLIP X' : ''}
                  {activeSceneLayer.transform.flipX && activeSceneLayer.transform.flipY ? ' ' : ''}
                  {activeSceneLayer.transform.flipY ? 'FLIP Y' : ''}
                </div>
              )}
              {activeTool === 'move' && activeDoc.activeEditTarget === 'layer' && (
                <>
                  {resizeHandles.map((handle) => (
                    <button
                      key={handle.id}
                      type="button"
                      aria-label={`Resize ${handle.id}`}
                      onPointerDown={(event) => handleResizePointerDown(event, activeSceneLayer.id, handle.id)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerUp}
                      onPointerCancel={handleResizePointerUp}
                      className={cn(
                        'absolute pointer-events-auto w-3 h-3 rounded-full border border-white bg-ui-500 shadow-md',
                        handle.className,
                      )}
                    />
                  ))}
                </>
              )}
            </div>
          )}

        {multiSelectionBounds && (
          <div
            className="absolute pointer-events-none border border-ui-400/90 shadow-[0_0_0_1px_rgba(56,189,248,0.18)]"
            style={{
              left: `${multiSelectionBounds.x}px`,
              top: `${multiSelectionBounds.y}px`,
              width: `${multiSelectionBounds.right - multiSelectionBounds.x}px`,
              height: `${multiSelectionBounds.bottom - multiSelectionBounds.y}px`,
            }}
          >
            <div className="absolute -top-6 left-0 px-2 py-1 rounded bg-ui-950/85 text-[10px] tracking-[0.12em] text-ui-300 border border-ui-700">
              {selectedSceneLayers.length} LAYERS
            </div>
            {activeTool === 'move' && activeDoc.activeEditTarget === 'layer' && (activeDoc.activeLayerId ?? selectedSceneLayers.at(-1)?.id) && (
              <>
                {resizeHandles.map((handle) => (
                  <button
                    key={`multi-${handle.id}`}
                    type="button"
                    aria-label={`Resize selection ${handle.id}`}
                    onPointerDown={(event) =>
                      handleResizePointerDown(event, activeDoc.activeLayerId ?? selectedSceneLayers.at(-1)?.id ?? '', handle.id)
                    }
                    onPointerMove={handleResizePointerMove}
                    onPointerUp={handleResizePointerUp}
                    onPointerCancel={handleResizePointerUp}
                    className={cn(
                      'absolute pointer-events-auto w-3 h-3 rounded-full border border-white bg-ui-500 shadow-md',
                      handle.className,
                    )}
                  />
                ))}
              </>
            )}
          </div>
        )}

        {(activeSceneLayer || multiSelectionBounds || activeDoc.selection.bounds) &&
          (activeDoc.interactionMode === 'moveLayer' ||
            activeDoc.interactionMode === 'moveSelection' ||
            activeDoc.interactionMode === 'resizeLayer') && (
          <div
            className="absolute pointer-events-none px-2 py-1 rounded bg-black/70 text-[10px] tracking-[0.12em] text-white/90 border border-white/10"
            style={{
              left: `${Math.max(8, multiSelectionBounds?.x ?? activeSceneLayer?.transform.x ?? 0)}px`,
              top: `${Math.max(8, (multiSelectionBounds?.y ?? activeSceneLayer?.transform.y ?? 0) - 28)}px`,
            }}
          >
            X {multiSelectionBounds?.x ?? activeSceneLayer?.transform.x ?? 0} Y {multiSelectionBounds?.y ?? activeSceneLayer?.transform.y ?? 0} W {(multiSelectionBounds?.right ? multiSelectionBounds.right - multiSelectionBounds.x : activeSceneLayer?.transform.width) ?? 0} H {(multiSelectionBounds?.bottom ? multiSelectionBounds.bottom - multiSelectionBounds.y : activeSceneLayer?.transform.height) ?? 0}
          </div>
        )}

        {activeDoc.selection.mode !== 'none' && activeDoc.selection.bounds && (
          <>
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {selectionContourPath && (
                <>
                  <path
                    d={selectionContourPath}
                    fill="none"
                    stroke="rgba(0,0,0,0.9)"
                    strokeWidth={1}
                    strokeDasharray="6 6"
                    className="selection-ants-back"
                  />
                  <path
                    d={selectionContourPath}
                    fill="none"
                    stroke={activeDoc.quickMaskEnabled ? 'rgba(253, 224, 71, 0.96)' : 'rgba(255,255,255,0.96)'}
                    strokeWidth={1}
                    strokeDasharray="6 6"
                    className="selection-ants-front"
                  />
                </>
              )}
            </svg>
            {!selectionContourPath && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: `${activeDoc.selection.bounds.x}px`,
                  top: `${activeDoc.selection.bounds.y}px`,
                  width: `${activeDoc.selection.bounds.width}px`,
                  height: `${activeDoc.selection.bounds.height}px`,
                  border: activeDoc.quickMaskEnabled ? '1px solid rgba(253, 224, 71, 0.92)' : '1px dashed rgba(255,255,255,0.95)',
                  boxShadow: activeDoc.selection.inverted ? '0 0 0 9999px rgba(15,23,42,0.28)' : '0 0 0 1px rgba(0,0,0,0.18)',
                }}
              />
            )}
          </>
        )}
      </div>
      </div>
    </div>
  );
};
