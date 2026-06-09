import type { Layer } from '../types/layers';
import type {
  BaseStroke,
  BrushStroke,
  ShapeStroke,
  ViewState,
  CanvasBackground,
  Selection,
  Rect,
  Point
} from '../types/canvas';
import { StrokeProcessor } from './StrokeProcessor';

export class CanvasRenderer {
  private mainCtx: CanvasRenderingContext2D;
  private offscreenCanvases: Map<string, HTMLCanvasElement> = new Map();
  private width: number;
  private height: number;

  constructor(mainCanvas: HTMLCanvasElement) {
    const ctx = mainCanvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get 2d context');
    this.mainCtx = ctx;
    this.width = mainCanvas.width;
    this.height = mainCanvas.height;
  }

  render(
    layers: Layer[],
    view: ViewState,
    background: CanvasBackground,
    selection: Selection | null,
    previewStroke: BaseStroke | null
  ): void {
    this.mainCtx.save();
    this.mainCtx.clearRect(0, 0, this.width, this.height);
    this.renderBackground(this.mainCtx, view, background);

    this.mainCtx.save();
    this.mainCtx.translate(view.offsetX, view.offsetY);
    this.mainCtx.scale(view.zoom, view.zoom);

    for (const layer of layers) {
      if (!layer.visible) continue;
      this.renderLayer(this.mainCtx, layer, view);
    }

    if (previewStroke) {
      this.renderPreview(this.mainCtx, previewStroke, view);
    }

    if (selection) {
      this.renderSelection(this.mainCtx, selection, view);
    }

    this.mainCtx.restore();
    this.mainCtx.restore();
  }

  renderBackground(
    ctx: CanvasRenderingContext2D,
    view: ViewState,
    bg: CanvasBackground
  ): void {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, this.width, this.height);

    if (bg.showGrid && bg.gridSize > 0) {
      ctx.strokeStyle = bg.gridColor;
      ctx.lineWidth = 1;
      const zoomedGrid = bg.gridSize * view.zoom;
      const startX = -(view.offsetX % zoomedGrid);
      const startY = -(view.offsetY % zoomedGrid);

      ctx.beginPath();
      for (let x = startX; x < this.width; x += zoomedGrid) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, this.height);
      }
      for (let y = startY; y < this.height; y += zoomedGrid) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(this.width, Math.round(y) + 0.5);
      }
      ctx.stroke();
    }
  }

  renderLayer(
    ctx: CanvasRenderingContext2D,
    layer: Layer,
    view: ViewState
  ): void {
    ctx.save();
    ctx.globalAlpha = layer.opacity;

    let offscreen = this.offscreenCanvases.get(layer.id);
    if (!offscreen) {
      offscreen = this.createOffscreenCanvas();
      this.offscreenCanvases.set(layer.id, offscreen);
      this.renderLayerToOffscreen(offscreen, layer);
    }

    ctx.drawImage(offscreen, 0, 0);
    ctx.restore();
  }

  private createOffscreenCanvas(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = this.width * 2;
    canvas.height = this.height * 2;
    return canvas;
  }

  private renderLayerToOffscreen(offscreen: HTMLCanvasElement, layer: Layer): void {
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, offscreen.width, offscreen.height);

    for (const stroke of layer.strokes) {
      ctx.save();
      ctx.translate(offscreen.width / 4, offscreen.height / 4);
      this.renderStroke(ctx, stroke, { zoom: 1, offsetX: 0, offsetY: 0 });
      ctx.restore();
    }
  }

  renderStroke(
    ctx: CanvasRenderingContext2D,
    stroke: BaseStroke,
    view: ViewState
  ): void {
    ctx.save();
    ctx.globalAlpha = stroke.opacity;

    if (stroke.type === 'brush') {
      this.renderBrushStroke(ctx, stroke as BrushStroke, view);
    } else if (stroke.type === 'shape') {
      this.renderShapeStroke(ctx, stroke as ShapeStroke, view);
    }

    ctx.restore();
  }

  renderBrushStroke(
    ctx: CanvasRenderingContext2D,
    stroke: BrushStroke,
    view: ViewState
  ): void {
    if (stroke.points.length === 0) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.mode === 'highlighter') {
      ctx.globalAlpha = 0.35 * stroke.opacity;
    }

    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      const radius = (p.thickness ?? stroke.thickness) / 2;
      ctx.fillStyle = stroke.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const hasVariableThickness = stroke.points.some(p => p.thickness !== undefined);

      if (hasVariableThickness) {
        ctx.fillStyle = stroke.color;
        for (let i = 0; i < stroke.points.length - 1; i++) {
          const p1 = stroke.points[i];
          const p2 = stroke.points[i + 1];
          const t1 = p1.thickness ?? stroke.thickness;
          const t2 = p2.thickness ?? stroke.thickness;

          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const steps = Math.max(1, Math.ceil(dist));

          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const x = p1.x + dx * t;
            const y = p1.y + dy * t;
            const radius = (t1 + (t2 - t1) * t) / 2;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.thickness;
        const path = StrokeProcessor.generateBrushPathData(stroke.points);
        ctx.stroke(path);
      }
    }

    ctx.restore();
  }

  renderShapeStroke(
    ctx: CanvasRenderingContext2D,
    stroke: ShapeStroke,
    view: ViewState
  ): void {
    const b = stroke.bounds;
    ctx.save();

    if (stroke.fillColor) {
      ctx.fillStyle = stroke.fillColor;
    }
    if (stroke.strokeColor) {
      ctx.strokeStyle = stroke.strokeColor;
      ctx.lineWidth = stroke.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    ctx.beginPath();

    switch (stroke.shapeType) {
      case 'line':
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.width, b.y + b.height);
        break;
      case 'rectangle':
        ctx.rect(b.x, b.y, b.width, b.height);
        break;
      case 'ellipse':
        ctx.ellipse(
          b.x + b.width / 2,
          b.y + b.height / 2,
          Math.abs(b.width) / 2,
          Math.abs(b.height) / 2,
          0,
          0,
          Math.PI * 2
        );
        break;
      case 'arrow':
        this.renderArrow(ctx, b);
        break;
      case 'polygon':
        if (stroke.points && stroke.points.length > 0) {
          ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
          }
          ctx.closePath();
        }
        break;
    }

    if (stroke.fillColor && stroke.shapeType !== 'line') {
      ctx.fill();
    }
    if (stroke.strokeColor) {
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderArrow(ctx: CanvasRenderingContext2D, b: Rect): void {
    const x1 = b.x;
    const y1 = b.y;
    const x2 = b.x + b.width;
    const y2 = b.y + b.height;

    const headLen = 12;
    const angle = Math.atan2(y2 - y1, x2 - x1);

    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle - Math.PI / 6),
      y2 - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(x2, y2);
    ctx.lineTo(
      x2 - headLen * Math.cos(angle + Math.PI / 6),
      y2 - headLen * Math.sin(angle + Math.PI / 6)
    );
  }

  renderSelection(
    ctx: CanvasRenderingContext2D,
    selection: Selection,
    view: ViewState
  ): void {
    const b = selection.bounds;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#4f8cff';
    ctx.lineWidth = 1 / view.zoom;
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    ctx.setLineDash([]);

    const handleSize = 6 / view.zoom;
    const halfHandle = handleSize / 2;
    const handles: Point[] = [
      { x: b.x, y: b.y },
      { x: b.x + b.width / 2, y: b.y },
      { x: b.x + b.width, y: b.y },
      { x: b.x + b.width, y: b.y + b.height / 2 },
      { x: b.x + b.width, y: b.y + b.height },
      { x: b.x + b.width / 2, y: b.y + b.height },
      { x: b.x, y: b.y + b.height },
      { x: b.x, y: b.y + b.height / 2 }
    ];

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#4f8cff';
    ctx.lineWidth = 1 / view.zoom;
    for (const h of handles) {
      ctx.beginPath();
      ctx.rect(h.x - halfHandle, h.y - halfHandle, handleSize, handleSize);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  renderPreview(
    ctx: CanvasRenderingContext2D,
    stroke: BaseStroke,
    view: ViewState
  ): void {
    this.renderStroke(ctx, stroke, view);
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.mainCtx.canvas.width = width;
    this.mainCtx.canvas.height = height;
    this.offscreenCanvases.clear();
  }

  clearLayerCache(layerId: string): void {
    this.offscreenCanvases.delete(layerId);
  }

  screenToCanvas(x: number, y: number, view: ViewState): { x: number; y: number } {
    return {
      x: (x - view.offsetX) / view.zoom,
      y: (y - view.offsetY) / view.zoom
    };
  }

  canvasToScreen(x: number, y: number, view: ViewState): { x: number; y: number } {
    return {
      x: x * view.zoom + view.offsetX,
      y: y * view.zoom + view.offsetY
    };
  }
}
