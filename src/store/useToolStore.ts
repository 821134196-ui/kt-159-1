import { create } from 'zustand';

interface BrushParams {
  thickness: number;
  opacity: number;
  color: string;
  pressureSensitivity: boolean;
}

interface ShapeParams {
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  filled: boolean;
}

interface ToolStore {
  activeToolId: string;
  brushParams: BrushParams;
  shapeParams: ShapeParams;
  setActiveTool: (id: string) => void;
  setBrushParams: (partial: Partial<BrushParams>) => void;
  setShapeParams: (partial: Partial<ShapeParams>) => void;
  setColor: (color: string) => void;
}

export const useToolStore = create<ToolStore>((set) => ({
  activeToolId: 'brush',
  brushParams: { thickness: 3, opacity: 1, color: '#ffffff', pressureSensitivity: true },
  shapeParams: { fillColor: '', strokeColor: '#ffffff', strokeWidth: 2, filled: false },
  setActiveTool: (id) => set({ activeToolId: id }),
  setBrushParams: (partial) => set((state) => ({ brushParams: { ...state.brushParams, ...partial } })),
  setShapeParams: (partial) => set((state) => ({ shapeParams: { ...state.shapeParams, ...partial } })),
  setColor: (color) => set((state) => ({
    brushParams: { ...state.brushParams, color },
    shapeParams: { ...state.shapeParams, strokeColor: color }
  })),
}));
