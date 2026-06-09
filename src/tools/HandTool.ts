import type { ITool, ToolContext } from '@/types/tools';
import type { Point } from '@/types/canvas';
import { useCanvasStore } from '@/store/useCanvasStore';

export default class HandTool implements ITool {
  id: string = 'hand';
  name: string = 'Hand';
  icon: string = 'Hand';
  cursor: string = 'grab';
  private startPoint: Point | null = null;
  private startOffsetX: number = 0;
  private startOffsetY: number = 0;

  onPointerDown(ctx: ToolContext): void {
    this.startPoint = { x: ctx.canvasX, y: ctx.canvasY };
    this.cursor = 'grabbing';
    const store = useCanvasStore.getState();
    this.startOffsetX = store.view.offsetX;
    this.startOffsetY = store.view.offsetY;
  }

  onPointerMove(ctx: ToolContext): void {
    if (!this.startPoint) return;

    const store = useCanvasStore.getState();
    const dx = ctx.canvasX - this.startPoint.x;
    const dy = ctx.canvasY - this.startPoint.y;

    store.setView({
      offsetX: this.startOffsetX + dx * store.view.scale,
      offsetY: this.startOffsetY + dy * store.view.scale,
    });
  }

  onPointerUp(_ctx: ToolContext): void {
    void _ctx;
    this.startPoint = null;
    this.cursor = 'grab';
  }

  renderPreview(_ctx: CanvasRenderingContext2D): void {
    void _ctx;
  }
}
