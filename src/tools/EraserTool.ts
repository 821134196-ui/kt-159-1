import type { ITool, ToolContext } from '@/types/tools';
import type { BrushStroke, Point } from '@/types/canvas';
import { StrokeProcessor } from '@/core/StrokeProcessor';

interface EraserToolContext extends ToolContext {
  addStrokeToLayer: (stroke: BrushStroke) => void;
  setPreviewStroke: (stroke: BrushStroke | null) => void;
  getBrushThickness: () => number;
}

export default class EraserTool implements ITool {
  id: string = 'eraser';
  name: string = 'Eraser';
  icon: string = 'Eraser';
  cursor: string = 'cell';
  private tempStroke: BrushStroke | null = null;
  private lastPoint: Point | null = null;

  onPointerDown(ctx: EraserToolContext): void {
    const thickness = ctx.getBrushThickness() * 3;
    const point: Point = {
      x: ctx.canvasX,
      y: ctx.canvasY,
      pressure: ctx.pressure,
    };
    this.lastPoint = point;

    this.tempStroke = {
      id: `temp-${Date.now()}-${Math.random()}`,
      type: 'brush',
      points: [point],
      thickness,
      color: '#ffffff',
      mode: 'eraser',
      opacity: 1,
    };
    ctx.setPreviewStroke(this.tempStroke);
  }

  onPointerMove(ctx: EraserToolContext): void {
    if (!this.tempStroke) return;
    const point: Point = {
      x: ctx.canvasX,
      y: ctx.canvasY,
      pressure: ctx.pressure,
    };
    this.tempStroke.points.push(point);
    this.lastPoint = point;
    ctx.setPreviewStroke({ ...this.tempStroke });
  }

  onPointerUp(ctx: EraserToolContext): void {
    if (!this.tempStroke) return;

    let points = this.tempStroke.points;
    points = StrokeProcessor.simplifyPoints(points, 2);
    points = StrokeProcessor.smoothPoints(points);
    points = StrokeProcessor.applyPressureThickness(points, this.tempStroke.thickness, 1);

    const finalStroke: BrushStroke = {
      ...this.tempStroke,
      id: `stroke-${Date.now()}-${Math.random()}`,
      points,
    };

    ctx.addStrokeToLayer(finalStroke);
    this.tempStroke = null;
    this.lastPoint = null;
    ctx.setPreviewStroke(null);
  }

  renderPreview(ctx: CanvasRenderingContext2D): void {
    if (!this.lastPoint) return;

    const previewStroke = this.tempStroke;
    if (previewStroke && previewStroke.points.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = previewStroke.thickness;
      const path = StrokeProcessor.generateBrushPathData(previewStroke.points);
      ctx.stroke(path);
      ctx.restore();
    }

    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 1;
    const radius = (this.tempStroke?.thickness ?? 20) / 2;
    ctx.beginPath();
    ctx.arc(this.lastPoint.x, this.lastPoint.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
