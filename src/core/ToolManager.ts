import type { ITool, ToolContext } from '../types/tools';

export class ToolManager {
  private tools: Map<string, ITool> = new Map();
  private activeToolId: string | null = null;

  registerTool(tool: ITool): void {
    this.tools.set(tool.id, tool);
  }

  unregisterTool(id: string): void {
    if (this.activeToolId === id) {
      const tool = this.tools.get(id);
      if (tool?.onDeactivate) {
        tool.onDeactivate();
      }
      this.activeToolId = null;
    }
    this.tools.delete(id);
  }

  getTool(id: string): ITool | undefined {
    return this.tools.get(id);
  }

  setActiveTool(id: string): void {
    if (this.activeToolId === id) return;
    const prevTool = this.activeToolId ? this.tools.get(this.activeToolId) : null;
    if (prevTool?.onDeactivate) {
      prevTool.onDeactivate();
    }
    this.activeToolId = id;
    const nextTool = this.tools.get(id);
    if (nextTool?.onActivate) {
      nextTool.onActivate();
    }
  }

  getActiveTool(): ITool | null {
    return this.activeToolId ? this.tools.get(this.activeToolId) ?? null : null;
  }

  listTools(): ITool[] {
    return Array.from(this.tools.values());
  }

  dispatchPointerDown(ctx: ToolContext): void {
    const tool = this.getActiveTool();
    if (tool) {
      tool.onPointerDown(ctx);
    }
  }

  dispatchPointerMove(ctx: ToolContext): void {
    const tool = this.getActiveTool();
    if (tool) {
      tool.onPointerMove(ctx);
    }
  }

  dispatchPointerUp(ctx: ToolContext): void {
    const tool = this.getActiveTool();
    if (tool) {
      tool.onPointerUp(ctx);
    }
  }
}
