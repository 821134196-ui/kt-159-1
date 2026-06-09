import type { Layer } from '../types/layers';
import type {
  BaseStroke,
  BrushStroke,
  ShapeStroke,
  ViewState,
  CanvasBackground,
  Selection,
  Rect,
  Point,
  Stroke
} from '../types/canvas';
import { strokesToSvg } from '../utils/svg';
import { StrokeProcessor } from './StrokeProcessor';

export class Exporter {
  static async exportPNG(
    layers: Layer[],
    view: ViewState,
    background: CanvasBackground,
    scale: number = 1,
    selection?: Selection
  ): Promise<void> {
    const { width, height } = selection
      ? { width: selection.bounds.width, height: selection.bounds.height }
      : { width: view.zoom > 0 ? 1920 / view.zoom : 1920, height: view.zoom > 0 ? 1080 / view.zoom : 1080 };

    const exportWidth = Math.ceil(width * scale);
    const exportHeight = Math.ceil(height * scale);

    const canvas = this.renderToCanvas(layers, view, background, exportWidth, exportHeight, selection);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (blob) {
      this.downloadBlob(blob, this.generateFileName('png'));
    }
  }

  static async exportJPEG(
    layers: Layer[],
    view: ViewState,
    background: CanvasBackground,
    quality: number = 0.92,
    selection?: Selection
  ): Promise<void> {
    const { width, height } = selection
      ? { width: selection.bounds.width, height: selection.bounds.height }
      : { width: view.zoom > 0 ? 1920 / view.zoom : 1920, height: view.zoom > 0 ? 1080 / view.zoom : 1080 };

    const whiteBg = { ...background, color: '#ffffff' };
    const canvas = this.renderToCanvas(layers, view, whiteBg, width, height, selection);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob) {
      this.downloadBlob(blob, this.generateFileName('jpg'));
    }
  }

  static async exportSVG(
    layers: Layer[],
    view: ViewState,
    background: CanvasBackground,
    selection?: Selection
  ): Promise<void> {
    const strokes: Stroke[] = [];
    for (const layer of layers) {
      if (!layer.visible) continue;
      for (const stroke of layer.strokes) {
        if (selection && !selection.strokeIds.includes(stroke.id)) continue;
        strokes.push(stroke as Stroke);
      }
    }

    const { width, height } = selection
      ? { width: selection.bounds.width, height: selection.bounds.height }
      : { width: view.zoom > 0 ? 1920 / view.zoom : 1920, height: view.zoom > 0 ? 1080 / view.zoom : 1080 };

    const svgString = strokesToSvg(strokes, width, height, background.color);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    this.downloadBlob(blob, this.generateFileName('svg'));
  }

  private static downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  static generateFileName(format: string): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `whiteboard-${year}${month}${day}-${hours}${minutes}${seconds}.${format}`;
  }

  private static renderToCanvas(
    layers: Layer[],
    view: ViewState,
    background: CanvasBackground,
    width: number,
    height: number,
    selection?: Selection
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    ctx.fillStyle = background.color;
    ctx.fillRect(0, 0, width, height);

    if (background.showGrid && background.gridSize > 0) {
      ctx.strokeStyle = background.gridColor;
      ctx.lineWidth = 1;
      const gridSize = background.gridSize;
      const startX = 0;
      const startY = 0;

      ctx.beginPath();
      for (let x = startX; x < width; x += gridSize) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
      }
      for (let y = startY; y < height; y += gridSize) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
      }
      ctx.stroke();
    }

    let offsetX = 0;
    let offsetY = 0;
    let zoom = 1;

    if (selection) {
      offsetX = -selection.bounds.x;
      offsetY = -selection.bounds.y;
      zoom = 1;
    } else {
      offsetX = -view.offsetX / view.zoom;
      offsetY = -view.offsetY / view.zoom;
      zoom = 1;
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(zoom, zoom);

    for (const layer of layers) {
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity;

      for (const stroke of layer.strokes) {
        if (selection && !selection.strokeIds.includes(stroke.id)) continue;
        this.renderStroke(ctx, stroke);
      }

      ctx.restore();
    }

    ctx.restore();
    return canvas;
  }

  private static renderStroke(ctx: CanvasRenderingContext2D, stroke: BaseStroke): void {
    ctx.save();
    ctx.globalAlpha = stroke.opacity;

    if (stroke.type === 'brush') {
      this.renderBrushStroke(ctx, stroke as BrushStroke);
    } else if (stroke.type === 'shape') {
      this.renderShapeStroke(ctx, stroke as ShapeStroke);
    }

    ctx.restore();
  }

  private static renderBrushStroke(ctx: CanvasRenderingContext2D, stroke: BrushStroke): void {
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

  private static renderShapeStroke(ctx: CanvasRenderingContext2D, stroke: ShapeStroke): void {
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

  private static renderArrow(ctx: CanvasRenderingContext2D, b: Rect): void {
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
}
