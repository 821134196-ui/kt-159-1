import { useRef, useEffect, useCallback, useState } from 'react';
import { useCanvasStore, useToolStore, useLayerStore, useHistoryStore } from '@/store';
import { CanvasRenderer, ToolManager } from '@/core';
import BrushTool from '@/tools/BrushTool';
import EraserTool from '@/tools/EraserTool';
import ShapeTool from '@/tools/ShapeTool';
import PolygonTool from '@/tools/PolygonTool';
import SelectionTool from '@/tools/SelectionTool';
import HandTool from '@/tools/HandTool';
import ZoomTool from '@/tools/ZoomTool';
import type { BaseStroke, Stroke, ToolContext, ViewState } from '@/types';

interface ExtendedToolContext extends ToolContext {
  addStrokeToLayer: (stroke: BaseStroke) => void;
  setPreviewStroke: (stroke: BaseStroke | null) => void;
  getBrushColor: () => string;
  getBrushThickness: () => number;
  getShapeFillColor: () => string;
  getShapeStrokeColor: () => string;
  getShapeStrokeWidth: () => number;
  getAllStrokes: () => Stroke[];
  moveStrokes: (strokeIds: string[], dx: number, dy: number) => void;
}

export default function CanvasView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const toolManagerRef = useRef<ToolManager | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const previewStrokeRef = useRef<BaseStroke | null>(null);
  const forceRenderRef = useRef(0);

  const view = useCanvasStore((s) => s.view);
  const background = useCanvasStore((s) => s.background);
  const selection = useCanvasStore((s) => s.selection);
  const zoomAt = useCanvasStore((s) => s.zoomAt);
  const pan = useCanvasStore((s) => s.pan);
  const setSelection = useCanvasStore((s) => s.setSelection);

  const activeToolId = useToolStore((s) => s.activeToolId);
  const brushParams = useToolStore((s) => s.brushParams);
  const shapeParams = useToolStore((s) => s.shapeParams);

  const layers = useLayerStore((s) => s.layers);
  const activeLayerId = useLayerStore((s) => s.activeLayerId);
  const addStrokeToLayer = useLayerStore((s) => s.addStrokeToLayer);
  const removeStrokesFromLayer = useLayerStore((s) => s.removeStrokesFromLayer);

  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);

  const triggerRenderRef = useRef<() => void>(() => {});

  const setPreviewStrokeSync = useCallback((stroke: BaseStroke | null) => {
    previewStrokeRef.current = stroke;
    forceRenderRef.current += 1;
    triggerRenderRef.current();
  }, []);

  const screenToCanvas = useCallback(
    (x: number, y: number) => {
      if (!rendererRef.current) return { x: 0, y: 0 };
      return rendererRef.current.screenToCanvas(x, y, {
        zoom: view.scale,
        offsetX: view.offsetX,
        offsetY: view.offsetY,
      });
    },
    [view]
  );

  const getAllStrokes = useCallback((): Stroke[] => {
    const result: Stroke[] = [];
    layers
      .slice()
      .sort((a, b) => a.order - b.order)
      .forEach((layer) => {
        if (layer.visible) {
          layer.strokes.forEach((stroke) => {
            result.push(stroke as Stroke);
          });
        }
      });
    return result;
  }, [layers]);

  const moveStrokes = useCallback(
    (strokeIds: string[], dx: number, dy: number) => {
      const storeLayers = useLayerStore.getState().layers;
      for (const layer of storeLayers) {
        const ids = layer.strokes.filter((s) => strokeIds.includes(s.id)).map((s) => s.id);
        if (ids.length > 0) {
          useLayerStore.getState().transformStrokes(layer.id, ids, [1, 0, 0, 1, dx, dy]);
        }
      }
      if (selection) {
        useCanvasStore.getState().setSelection({
          strokeIds: selection.strokeIds,
          bounds: {
            x: selection.bounds.x + dx,
            y: selection.bounds.y + dy,
            width: selection.bounds.width,
            height: selection.bounds.height,
          },
        });
      }
    },
    [selection]
  );

  const buildToolContext = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>): ExtendedToolContext => {
      const rect = canvasRef.current?.getBoundingClientRect();
      const screenX = rect ? e.clientX - rect.left : e.clientX;
      const screenY = rect ? e.clientY - rect.top : e.clientY;
      const canvasPt = screenToCanvas(screenX, screenY);
      const viewState: ViewState = { zoom: view.scale, offsetX: view.offsetX, offsetY: view.offsetY };

      return {
        point: { x: canvasPt.x, y: canvasPt.y },
        canvasX: canvasPt.x,
        canvasY: canvasPt.y,
        pressure: e.pressure || 0.5,
        buttons: e.buttons,
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey || e.metaKey,
        altKey: e.altKey,
        view: viewState,
        addStrokeToLayer: (stroke: BaseStroke) => {
          if (activeLayerId) {
            addStrokeToLayer(activeLayerId, stroke);
          }
        },
        setPreviewStroke: setPreviewStrokeSync,
        getBrushColor: () => brushParams.color,
        getBrushThickness: () => brushParams.thickness,
        getShapeFillColor: () => shapeParams.fillColor,
        getShapeStrokeColor: () => shapeParams.strokeColor,
        getShapeStrokeWidth: () => shapeParams.strokeWidth,
        getAllStrokes,
        moveStrokes,
      };
    },
    [view, activeLayerId, addStrokeToLayer, setPreviewStrokeSync, brushParams, shapeParams, screenToCanvas, getAllStrokes, moveStrokes]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      toolManagerRef.current?.dispatchPointerDown(buildToolContext(e));
    },
    [buildToolContext]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      toolManagerRef.current?.dispatchPointerMove(buildToolContext(e));
    },
    [buildToolContext]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      toolManagerRef.current?.dispatchPointerUp(buildToolContext(e));
    },
    [buildToolContext]
  );

  const handlePointerLeave = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.buttons > 0) {
        toolManagerRef.current?.dispatchPointerUp(buildToolContext(e));
      }
    },
    [buildToolContext]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const rect = canvasRef.current?.getBoundingClientRect();
      const screenX = rect ? e.clientX - rect.left : 0;
      const screenY = rect ? e.clientY - rect.top : 0;

      if (e.ctrlKey || e.metaKey) {
        const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
        zoomAt(screenX, screenY, factor);
      } else {
        pan(-e.deltaX, -e.deltaY);
      }
    },
    [zoomAt, pan]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
        } else if (e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redo();
        } else if (e.key.toLowerCase() === 'd') {
          e.preventDefault();
          setSelection(null);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selection && selection.strokeIds.length > 0) {
          const state = useLayerStore.getState();
          for (const layer of state.layers) {
            const ids = layer.strokes.filter((s) => selection.strokeIds.includes(s.id)).map((s) => s.id);
            if (ids.length > 0) {
              removeStrokesFromLayer(layer.id, ids);
            }
          }
          setSelection(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selection, setSelection, removeStrokesFromLayer]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeObserver = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = container;
      if (rendererRef.current) {
        rendererRef.current.resize(clientWidth, clientHeight);
      } else {
        canvas.width = clientWidth;
        canvas.height = clientHeight;
      }
      triggerRenderRef.current();
    });

    resizeObserver.observe(container);

    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    rendererRef.current = new CanvasRenderer(canvas);

    const toolManager = new ToolManager();
    toolManager.registerTool(new BrushTool('pencil'));
    toolManager.registerTool(new BrushTool('marker'));
    toolManager.registerTool(new BrushTool('highlighter'));
    toolManager.registerTool(new EraserTool());
    toolManager.registerTool(new ShapeTool('line'));
    toolManager.registerTool(new ShapeTool('rectangle'));
    toolManager.registerTool(new ShapeTool('ellipse'));
    toolManager.registerTool(new ShapeTool('arrow'));
    toolManager.registerTool(new PolygonTool());
    toolManager.registerTool(new SelectionTool());
    toolManager.registerTool(new HandTool());
    toolManager.registerTool(new ZoomTool());

    const currentActiveTool = useToolStore.getState().activeToolId;
    const initialTool = currentActiveTool === 'brush' ? 'pencil' : currentActiveTool || 'pencil';
    toolManager.setActiveTool(initialTool);
    if (currentActiveTool === 'brush') {
      useToolStore.getState().setActiveTool('pencil');
    }
    toolManagerRef.current = toolManager;

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  const triggerRender = useCallback(() => {
    if (!rendererRef.current) return;
    const rendererView = {
      zoom: view.scale,
      offsetX: view.offsetX,
      offsetY: view.offsetY,
    };
    const rendererBg = {
      color: background.color,
      showGrid: background.gridEnabled,
      gridSize: background.gridSize,
      gridColor: background.gridColor,
    };
    rendererRef.current.render(
      layers,
      rendererView,
      rendererBg,
      selection,
      previewStrokeRef.current
    );
  }, [view, background, layers, selection]);

  useEffect(() => {
    triggerRenderRef.current = triggerRender;
  }, [triggerRender]);

  useEffect(() => {
    triggerRender();
  }, [triggerRender]);

  useEffect(() => {
    if (toolManagerRef.current && activeToolId) {
      toolManagerRef.current.setActiveTool(activeToolId);
    }
  }, [activeToolId]);

  const [cursor, setCursor] = useState<string>('default');
  useEffect(() => {
    const updateCursor = () => {
      setCursor(toolManagerRef.current?.getActiveTool()?.cursor || 'default');
    };
    updateCursor();
  }, [activeToolId]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-[#1e1e22]"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onWheel={handleWheel}
        className="block w-full h-full touch-none"
        style={{ cursor }}
      />
    </div>
  );
}
