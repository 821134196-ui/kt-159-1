import { create } from 'zustand';
import type { Selection } from '@/types/canvas';

interface ViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

interface BackgroundState {
  color: string;
  gridEnabled: boolean;
  gridSize: number;
  gridColor: string;
  rulerEnabled: boolean;
}

interface CanvasSize {
  w: number;
  h: number;
}

interface CanvasStore {
  view: ViewState;
  background: BackgroundState;
  selection: Selection | null;
  canvasSize: CanvasSize;
  setView: (partial: Partial<ViewState>) => void;
  zoomAt: (screenX: number, screenY: number, factor: number) => void;
  pan: (dx: number, dy: number) => void;
  setBackground: (partial: Partial<BackgroundState>) => void;
  setSelection: (selection: Selection | null) => void;
  setCanvasSize: (w: number, h: number) => void;
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  view: { scale: 1, offsetX: 0, offsetY: 0 },
  background: { color: '#2a2a2e', gridEnabled: true, gridSize: 20, gridColor: '#3a3a3e', rulerEnabled: false },
  selection: null,
  canvasSize: { w: 1920, h: 1080 },
  setView: (partial) => set((state) => ({ view: { ...state.view, ...partial } })),
  zoomAt: (screenX, screenY, factor) => {
    const { view } = get();
    const newScale = Math.max(0.1, Math.min(10, view.scale * factor));
    const scaleRatio = newScale / view.scale;
    const newOffsetX = screenX - (screenX - view.offsetX) * scaleRatio;
    const newOffsetY = screenY - (screenY - view.offsetY) * scaleRatio;
    set({ view: { scale: newScale, offsetX: newOffsetX, offsetY: newOffsetY } });
  },
  pan: (dx, dy) => set((state) => ({
    view: { ...state.view, offsetX: state.view.offsetX + dx, offsetY: state.view.offsetY + dy }
  })),
  setBackground: (partial) => set((state) => ({ background: { ...state.background, ...partial } })),
  setSelection: (selection) => set({ selection }),
  setCanvasSize: (w, h) => set({ canvasSize: { w, h } }),
}));
