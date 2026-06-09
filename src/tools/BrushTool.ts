import type { ITool, ToolContext } from '@/types/tools';
import type { BrushMode, BrushStroke, Point } from '@/types/canvas';
import { StrokeProcessor } from '@/core/StrokeProcessor';

interface BrushToolContext extends ToolContext {
  addStrokeToLayer: (stroke: BrushStroke) => void;
  previewStroke: BrushStroke | null;
  setPreviewStroke: (stroke: BrushStroke | null) => void;
  getBrushColor: () => string;
  getBrushThickness: () => number;
}

export default class BrushTool implements ITool {
  id: string;
  name: string;
  icon: string;
  cursor: string;
  mode: BrushMode;
  private tempStroke: BrushStroke | null = null;

  constructor(mode: BrushMode) {
    this.mode = mode;
    switch (mode) {
      case 'pencil':
        this.id = 'pencil';
        this.name = 'Pencil';
        this.icon = 'Pencil';
        this.cursor = 'crosshair';
        break;
      case 'marker':
        this.id = 'marker';
        this.name = 'Marker';
        this.icon = 'PenTool';
        this.cursor = 'crosshair';
        break;
      case 'highlighter':
        this.id = 'highlighter';
        this.name = 'Highlighter';
        this.icon = 'Highlighter';
        this.cursor = 'crosshair';
        break;
      default:
        this.id = 'pencil';
        this.name = 'Pencil';
        this.icon = 'Pencil';
        this.cursor = 'crosshair';
    }
  }

  onPointerDown(ctx: BrushToolContext): void {
    const color = ctx.getBrushColor();
    const thickness = ctx.getBrushThickness();
    const point: Point = {
      x: ctx.canvasX,
      y: ctx.canvasY,
      pressure: ctx.pressure,
    };

    const finalThickness = this.mode === 'pencil' ? thickness :
      this.mode === 'marker' ? thickness * 2.5 :
      thickness * 4;

    const finalColor = this.mode === 'highlighter'
      ? color || '#ffff00'
      : color;

    this.tempStroke = {
      id: `temp-${Date.now()}-${Math.random()}`,
      type: 'brush',
      points: [point],
      thickness: finalThickness,
      color: finalColor,
      mode: this.mode,
      opacity: this.mode === 'highlighter' ? 0.35 : 1,
    };
    ctx.setPreviewStroke(this.tempStroke);
  }

  onPointerMove(ctx: BrushToolContext): void {
    if (!this.tempStroke) return;
    const point: Point = {
      x: ctx.canvasX,
      y: ctx.canvasY,
      pressure: ctx.pressure,
    };
    this.tempStroke.points.push(point);

    const processedPoints = StrokeProcessor.applyPressureThickness(
      this.tempStroke.points,
      this.tempStroke.thickness,
      1
    );
    this.tempStroke.points = processedPoints;
    ctx.setPreviewStroke({ ...this.tempStroke });
  }

  onPointerUp(ctx: BrushToolContext): void {
    if (!this.tempStroke) return;

    let points = this.tempStroke.points;
    if (this.mode !== 'highlighter') {
      points = StrokeProcessor.simplifyPoints(points, 1.5);
      points = StrokeProcessor.smoothPoints(points);
    }
    points = StrokeProcessor.applyPressureThickness(points, this.tempStroke.thickness, 1);

    const finalStroke: BrushStroke = {
      ...this.tempStroke,
      id: `stroke-${Date.now()}-${Math.random()}`,
      points,
    };

    ctx.addStrokeToLayer(finalStroke);
    this.tempStroke = null;
    ctx.setPreviewStroke(null);
  }

  renderPreview(ctx: CanvasRenderingContext2D): void {
    const previewStroke = this.tempStroke;
    if (!previewStroke || previewStroke.points.length === 0) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let alpha = previewStroke.opacity;
    if (this.mode === 'highlighter') {
      alpha = 0.35;
    }
    ctx.globalAlpha = alpha;

    if (previewStroke.points.length === 1) {
      const p = previewStroke.points[0];
      const radius = (p.thickness ?? previewStroke.thickness) / 2;
      ctx.fillStyle = previewStroke.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const hasVariableThickness = previewStroke.points.some(p => p.thickness !== undefined);

      if (hasVariableThickness) {
        ctx.fillStyle = previewStroke.color;
        for (let i = 0; i < previewStroke.points.length - 1; i++) {
          const p1 = previewStroke.points[i];
          const p2 = previewStroke.points[i + 1];
          const t1 = p1.thickness ?? previewStroke.thickness;
          const t2 = p2.thickness ?? previewStroke.thickness;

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
        ctx.strokeStyle = previewStroke.color;
        ctx.lineWidth = previewStroke.thickness;
        const path = StrokeProcessor.generateBrushPathData(previewStroke.points);
        ctx.stroke(path);
      }
    }

    ctx.restore();
  }
}
