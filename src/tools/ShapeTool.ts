import type { ITool, ToolContext } from '@/types/tools';
import type { Point, Rect, ShapeStroke, ShapeType } from '@/types/canvas';

interface ShapeToolContext extends ToolContext {
  addStrokeToLayer: (stroke: ShapeStroke) => void;
  setPreviewStroke: (stroke: ShapeStroke | null) => void;
  getShapeFillColor: () => string;
  getShapeStrokeColor: () => string;
  getShapeStrokeWidth: () => number;
}

export default class ShapeTool implements ITool {
  id: string;
  name: string;
  icon: string;
  cursor: string;
  shapeType: ShapeType;
  private startPoint: Point | null = null;
  private tempStroke: ShapeStroke | null = null;

  constructor(shapeType: ShapeType) {
    this.shapeType = shapeType;
    switch (shapeType) {
      case 'line':
        this.id = 'line';
        this.name = 'Line';
        this.icon = 'Minus';
        break;
      case 'rectangle':
        this.id = 'rectangle';
        this.name = 'Rectangle';
        this.icon = 'Square';
        break;
      case 'ellipse':
        this.id = 'ellipse';
        this.name = 'Ellipse';
        this.icon = 'Circle';
        break;
      case 'arrow':
        this.id = 'arrow';
        this.name = 'Arrow';
        this.icon = 'ArrowRight';
        break;
      default:
        this.id = 'rectangle';
        this.name = 'Rectangle';
        this.icon = 'Square';
    }
    this.cursor = 'crosshair';
  }

  onPointerDown(ctx: ShapeToolContext): void {
    this.startPoint = { x: ctx.canvasX, y: ctx.canvasY };
    const fillColor = ctx.getShapeFillColor();
    const strokeColor = ctx.getShapeStrokeColor();
    const strokeWidth = ctx.getShapeStrokeWidth();

    this.tempStroke = {
      id: `temp-${Date.now()}-${Math.random()}`,
      type: 'shape',
      shapeType: this.shapeType,
      bounds: { x: ctx.canvasX, y: ctx.canvasY, width: 0, height: 0 },
      fillColor,
      strokeColor,
      strokeWidth,
      opacity: 1,
    };
    ctx.setPreviewStroke(this.tempStroke);
  }

  onPointerMove(ctx: ShapeToolContext): void {
    if (!this.startPoint || !this.tempStroke) return;

    let x = this.startPoint.x;
    let y = this.startPoint.y;
    let width = ctx.canvasX - this.startPoint.x;
    let height = ctx.canvasY - this.startPoint.y;

    if (ctx.shiftKey && this.shapeType !== 'line' && this.shapeType !== 'arrow') {
      const size = Math.max(Math.abs(width), Math.abs(height));
      width = Math.sign(width) * size;
      height = Math.sign(height) * size;
    }

    if (width < 0) {
      x = this.startPoint.x + width;
      width = Math.abs(width);
    }
    if (height < 0) {
      y = this.startPoint.y + height;
      height = Math.abs(height);
    }

    if (this.shapeType === 'line' || this.shapeType === 'arrow') {
      x = this.startPoint.x;
      y = this.startPoint.y;
      width = ctx.canvasX - this.startPoint.x;
      height = ctx.canvasY - this.startPoint.y;
    }

    this.tempStroke.bounds = { x, y, width, height };
    ctx.setPreviewStroke({ ...this.tempStroke });
  }

  onPointerUp(ctx: ShapeToolContext): void {
    if (!this.tempStroke) return;

    const bounds = this.tempStroke.bounds;
    const isEmpty = this.shapeType === 'line' || this.shapeType === 'arrow'
      ? (bounds.width === 0 && bounds.height === 0)
      : (bounds.width === 0 || bounds.height === 0);

    if (!isEmpty) {
      const finalStroke: ShapeStroke = {
        ...this.tempStroke,
        id: `stroke-${Date.now()}-${Math.random()}`,
      };
      ctx.addStrokeToLayer(finalStroke);
    }

    this.tempStroke = null;
    this.startPoint = null;
    ctx.setPreviewStroke(null);
  }

  renderPreview(ctx: CanvasRenderingContext2D): void {
    if (!this.tempStroke) return;

    const b = this.tempStroke.bounds;
    ctx.save();

    if (this.tempStroke.fillColor) {
      ctx.fillStyle = this.tempStroke.fillColor;
    }
    if (this.tempStroke.strokeColor) {
      ctx.strokeStyle = this.tempStroke.strokeColor;
      ctx.lineWidth = this.tempStroke.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }

    ctx.beginPath();

    switch (this.shapeType) {
      case 'line':
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.width, b.y + b.height);
        break;
      case 'rectangle': {
        const radius = Math.min(8, b.width / 4, b.height / 4);
        this.roundRect(ctx, b, radius);
        break;
      }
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
    }

    if (this.tempStroke.fillColor && this.shapeType !== 'line' && this.shapeType !== 'arrow') {
      ctx.fill();
    }
    if (this.tempStroke.strokeColor) {
      ctx.stroke();
    }

    ctx.restore();
  }

  private roundRect(ctx: CanvasRenderingContext2D, b: Rect, r: number): void {
    ctx.moveTo(b.x + r, b.y);
    ctx.lineTo(b.x + b.width - r, b.y);
    ctx.quadraticCurveTo(b.x + b.width, b.y, b.x + b.width, b.y + r);
    ctx.lineTo(b.x + b.width, b.y + b.height - r);
    ctx.quadraticCurveTo(b.x + b.width, b.y + b.height, b.x + b.width - r, b.y + b.height);
    ctx.lineTo(b.x + r, b.y + b.height);
    ctx.quadraticCurveTo(b.x, b.y + b.height, b.x, b.y + b.height - r);
    ctx.lineTo(b.x, b.y + r);
    ctx.quadraticCurveTo(b.x, b.y, b.x + r, b.y);
    ctx.closePath();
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
}
