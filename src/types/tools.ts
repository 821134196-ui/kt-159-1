import type { Point, ViewState } from './canvas';

export interface ToolContext {
  point: Point;
  canvasX: number;
  canvasY: number;
  pressure: number;
  buttons: number;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  view: ViewState;
}

export interface ITool {
  id: string;
  name: string;
  icon: string;
  cursor: string;
  onActivate?(): void;
  onDeactivate?(): void;
  onPointerDown(ctx: ToolContext): void;
  onPointerMove(ctx: ToolContext): void;
  onPointerUp(ctx: ToolContext): void;
  renderPreview?(ctx: CanvasRenderingContext2D): void;
}
