import type { ITool, ToolContext } from '@/types/tools';
import { useCanvasStore } from '@/store/useCanvasStore';

interface ExtendedToolContext extends Omit<ToolContext, 'point'> {
  point?: { x: number; y: number };
}

export default class ZoomTool implements ITool {
  id: string = 'zoom';
  name: string = 'Zoom';
  icon: string = 'ZoomIn';
  cursor: string = 'zoom-in';

  onPointerDown(ctx: ToolContext): void {
    const store = useCanvasStore.getState();
    const factor = ctx.altKey ? 1 / 1.2 : 1.2;
    const extCtx = ctx as ExtendedToolContext;

    let screenX: number;
    let screenY: number;

    if (extCtx.point) {
      screenX = extCtx.point.x;
      screenY = extCtx.point.y;
    } else {
      screenX = ctx.canvasX * store.view.scale + store.view.offsetX;
      screenY = ctx.canvasY * store.view.scale + store.view.offsetY;
    }

    store.zoomAt(screenX, screenY, factor);
    this.cursor = ctx.altKey ? 'zoom-out' : 'zoom-in';
  }

  onPointerMove(ctx: ToolContext): void {
    this.cursor = ctx.altKey ? 'zoom-out' : 'zoom-in';
  }

  onPointerUp(_ctx: ToolContext): void {
    void _ctx;
  }

  renderPreview(_ctx: CanvasRenderingContext2D): void {
    void _ctx;
  }
}
