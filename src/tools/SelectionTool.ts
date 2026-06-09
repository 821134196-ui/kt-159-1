import type { ITool, ToolContext } from '@/types/tools';
import type { Point, Rect, Stroke } from '@/types/canvas';
import { useCanvasStore } from '@/store/useCanvasStore';

interface SelectionToolContext extends ToolContext {
  getAllStrokes: () => Stroke[];
  moveStrokes: (strokeIds: string[], dx: number, dy: number) => void;
}

export default class SelectionTool implements ITool {
  id: string = 'selection';
  name: string = 'Selection';
  icon: string = 'MousePointer2';
  cursor: string = 'default';
  private startPoint: Point | null = null;
  private currentPoint: Point | null = null;
  private isDraggingSelection: boolean = false;
  private dragOffset: Point = { x: 0, y: 0 };
  private selectionBounds: Rect | null = null;

  onPointerDown(ctx: SelectionToolContext): void {
    this.startPoint = { x: ctx.canvasX, y: ctx.canvasY };
    this.currentPoint = { x: ctx.canvasX, y: ctx.canvasY };

    const store = useCanvasStore.getState();
    const selection = store.selection;

    if (selection && this.isPointInRect(this.startPoint, selection.bounds)) {
      this.isDraggingSelection = true;
      this.dragOffset = {
        x: ctx.canvasX - selection.bounds.x,
        y: ctx.canvasY - selection.bounds.y,
      };
    } else {
      this.isDraggingSelection = false;
      this.selectionBounds = { x: ctx.canvasX, y: ctx.canvasY, width: 0, height: 0 };
    }
  }

  onPointerMove(ctx: SelectionToolContext): void {
    this.currentPoint = { x: ctx.canvasX, y: ctx.canvasY };

    if (!this.startPoint) return;

    if (this.isDraggingSelection) {
      const store = useCanvasStore.getState();
      const selection = store.selection;
      if (selection) {
        const dx = ctx.canvasX - this.startPoint.x;
        const dy = ctx.canvasY - this.startPoint.y;
        if (selection.strokeIds.length > 0 && (Math.abs(dx) > 0 || Math.abs(dy) > 0)) {
          ctx.moveStrokes(selection.strokeIds, dx, dy);
          this.startPoint = { x: ctx.canvasX, y: ctx.canvasY };
        }
      }
    } else if (this.selectionBounds) {
      this.selectionBounds = this.calculateRect(this.startPoint, this.currentPoint);
    }
  }

  onPointerUp(ctx: SelectionToolContext): void {
    if (this.isDraggingSelection) {
      this.isDraggingSelection = false;
    } else if (this.selectionBounds) {
      const b = this.selectionBounds;
      if (b.width > 5 || b.height > 5) {
        const strokes = ctx.getAllStrokes();
        const selectedIds: string[] = [];

        for (const stroke of strokes) {
          const strokeBounds = this.getStrokeBounds(stroke);
          if (strokeBounds && this.rectsIntersect(b, strokeBounds)) {
            selectedIds.push(stroke.id);
          }
        }

        const store = useCanvasStore.getState();
        if (selectedIds.length > 0) {
          const unionBounds = this.calculateUnionBounds(
            selectedIds.map(id => {
              const s = strokes.find(st => st.id === id);
              return s ? this.getStrokeBounds(s) : null;
            }).filter((b): b is Rect => b !== null)
          );
          store.setSelection({ strokeIds: selectedIds, bounds: unionBounds });
        } else {
          store.setSelection(null);
        }
      } else {
        const store = useCanvasStore.getState();
        store.setSelection(null);
      }
    }

    this.startPoint = null;
    this.currentPoint = null;
    this.selectionBounds = null;
  }

  renderPreview(ctx: CanvasRenderingContext2D): void {
    if (!this.selectionBounds || this.isDraggingSelection) return;

    const b = this.selectionBounds;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#4f8cff';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    ctx.fillStyle = 'rgba(79, 140, 255, 0.1)';
    ctx.fillRect(b.x, b.y, b.width, b.height);
    ctx.restore();
  }

  private isPointInRect(point: Point, rect: Rect): boolean {
    return (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    );
  }

  private calculateRect(p1: Point, p2: Point): Rect {
    const x = Math.min(p1.x, p2.x);
    const y = Math.min(p1.y, p2.y);
    const width = Math.abs(p2.x - p1.x);
    const height = Math.abs(p2.y - p1.y);
    return { x, y, width, height };
  }

  private rectsIntersect(a: Rect, b: Rect): boolean {
    return !(
      a.x + a.width < b.x ||
      b.x + b.width < a.x ||
      a.y + a.height < b.y ||
      b.y + b.height < a.y
    );
  }

  private getStrokeBounds(stroke: Stroke): Rect | null {
    if (stroke.type === 'shape') {
      return stroke.bounds;
    } else if (stroke.type === 'brush' && stroke.points.length > 0) {
      let minX = stroke.points[0].x;
      let minY = stroke.points[0].y;
      let maxX = stroke.points[0].x;
      let maxY = stroke.points[0].y;

      for (const p of stroke.points) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }

      const thickness = stroke.thickness;
      return {
        x: minX - thickness / 2,
        y: minY - thickness / 2,
        width: maxX - minX + thickness,
        height: maxY - minY + thickness,
      };
    }
    return null;
  }

  private calculateUnionBounds(rects: Rect[]): Rect {
    if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };

    let minX = rects[0].x;
    let minY = rects[0].y;
    let maxX = rects[0].x + rects[0].width;
    let maxY = rects[0].y + rects[0].height;

    for (const r of rects) {
      minX = Math.min(minX, r.x);
      minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.width);
      maxY = Math.max(maxY, r.y + r.height);
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    };
  }
}
