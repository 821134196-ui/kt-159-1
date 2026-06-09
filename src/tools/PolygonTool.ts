import type { ITool, ToolContext } from '@/types/tools';
import type { Point, ShapeStroke } from '@/types/canvas';

interface PolygonToolContext extends ToolContext {
  addStrokeToLayer: (stroke: ShapeStroke) => void;
  setPreviewStroke: (stroke: ShapeStroke | null) => void;
  getShapeFillColor: () => string;
  getShapeStrokeColor: () => string;
  getShapeStrokeWidth: () => number;
}

export default class PolygonTool implements ITool {
  id: string = 'polygon';
  name: string = 'Polygon';
  icon: string = 'Polygon';
  cursor: string = 'crosshair';
  private points: Point[] = [];
  private lastClickTime: number = 0;
  private isDrawing: boolean = false;

  onActivate(): void {
    this.points = [];
    this.isDrawing = false;
  }

  onDeactivate(): void {
    this.points = [];
    this.isDrawing = false;
  }

  onPointerDown(_ctx: PolygonToolContext): void {
    void _ctx;
  }

  onPointerMove(ctx: PolygonToolContext): void {
    if (!this.isDrawing || this.points.length === 0) return;

    const fillColor = ctx.getShapeFillColor();
    const strokeColor = ctx.getShapeStrokeColor();
    const strokeWidth = ctx.getShapeStrokeWidth();

    const previewPoints = [...this.points, { x: ctx.canvasX, y: ctx.canvasY }];
    const bounds = this.calculateBounds(previewPoints);

    const tempStroke: ShapeStroke = {
      id: `temp-polygon`,
      type: 'shape',
      shapeType: 'polygon',
      bounds,
      points: previewPoints,
      fillColor,
      strokeColor,
      strokeWidth,
      opacity: 1,
    };
    ctx.setPreviewStroke(tempStroke);
  }

  onPointerUp(ctx: PolygonToolContext): void {
    const now = Date.now();
    const isDoubleClick = now - this.lastClickTime < 300;
    this.lastClickTime = now;

    const point: Point = { x: ctx.canvasX, y: ctx.canvasY };

    if (isDoubleClick) {
      this.closePolygon(ctx);
      return;
    }

    this.isDrawing = true;
    this.points.push(point);

    const fillColor = ctx.getShapeFillColor();
    const strokeColor = ctx.getShapeStrokeColor();
    const strokeWidth = ctx.getShapeStrokeWidth();
    const bounds = this.calculateBounds(this.points);

    const tempStroke: ShapeStroke = {
      id: `temp-polygon`,
      type: 'shape',
      shapeType: 'polygon',
      bounds,
      points: [...this.points],
      fillColor,
      strokeColor,
      strokeWidth,
      opacity: 1,
    };
    ctx.setPreviewStroke(tempStroke);
  }

  private closePolygon(ctx: PolygonToolContext): void {
    if (this.points.length < 3) {
      this.points = [];
      this.isDrawing = false;
      ctx.setPreviewStroke(null);
      return;
    }

    const fillColor = ctx.getShapeFillColor();
    const strokeColor = ctx.getShapeStrokeColor();
    const strokeWidth = ctx.getShapeStrokeWidth();
    const bounds = this.calculateBounds(this.points);

    const finalStroke: ShapeStroke = {
      id: `stroke-${Date.now()}-${Math.random()}`,
      type: 'shape',
      shapeType: 'polygon',
      bounds,
      points: [...this.points],
      fillColor,
      strokeColor,
      strokeWidth,
      opacity: 1,
    };

    ctx.addStrokeToLayer(finalStroke);
    this.points = [];
    this.isDrawing = false;
    ctx.setPreviewStroke(null);
  }

  private calculateBounds(points: Point[]): { x: number; y: number; width: number; height: number } {
    if (points.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }

    let minX = points[0].x;
    let minY = points[0].y;
    let maxX = points[0].x;
    let maxY = points[0].y;

    for (const p of points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }

  renderPreview(ctx: CanvasRenderingContext2D): void {
    if (this.points.length === 0) return;

    ctx.save();

    if (this.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(this.points[0].x, this.points[0].y);
      for (let i = 1; i < this.points.length; i++) {
        ctx.lineTo(this.points[i].x, this.points[i].y);
      }
      ctx.strokeStyle = '#4f8cff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const p of this.points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#4f8cff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  handleKeyDown(e: KeyboardEvent, ctx: PolygonToolContext): void {
    if (e.key === 'Escape') {
      this.points = [];
      this.isDrawing = false;
      ctx.setPreviewStroke(null);
    } else if (e.key === 'Enter' && this.points.length >= 3) {
      this.closePolygon(ctx);
    }
  }
}
