import { create } from 'zustand';
import type { Layer } from '@/types/layers';
import type { BaseStroke, Mat2d, Stroke, BrushStroke, ShapeStroke } from '@/types/canvas';

const generateId = () => crypto.randomUUID();

interface LayerStore {
  layers: Layer[];
  activeLayerId: string | null;
  addLayer: (insertAt?: number) => void;
  removeLayer: (id: string) => void;
  updateLayer: (id: string, partial: Partial<Layer>) => void;
  reorderLayer: (id: string, newIndex: number) => void;
  mergeLayer: (id: string, targetId: string) => void;
  setActiveLayer: (id: string) => void;
  addStrokeToLayer: (layerId: string, stroke: BaseStroke) => void;
  updateStrokeInLayer: (layerId: string, strokeId: string, partial: Partial<BaseStroke>) => void;
  removeStrokesFromLayer: (layerId: string, strokeIds: string[]) => void;
  transformStrokes: (layerId: string, strokeIds: string[], transformMatrix: Mat2d) => void;
}

const createDefaultLayer = (order: number): Layer => ({
  id: generateId(),
  name: `Layer ${order + 1}`,
  opacity: 1,
  visible: true,
  locked: false,
  order,
  strokes: [],
});

export const useLayerStore = create<LayerStore>((set, get) => {
  const defaultLayer = createDefaultLayer(0);
  return {
    layers: [defaultLayer],
    activeLayerId: defaultLayer.id,
    addLayer: (insertAt) => set((state) => {
      const index = insertAt !== undefined ? insertAt : state.layers.length;
      const newLayer = createDefaultLayer(index);
      const newLayers = [...state.layers];
      newLayers.splice(index, 0, newLayer);
      newLayers.forEach((layer, i) => { layer.order = i; });
      return { layers: newLayers, activeLayerId: newLayer.id };
    }),
    removeLayer: (id) => set((state) => {
      if (state.layers.length <= 1) return state;
      const newLayers = state.layers.filter((l) => l.id !== id);
      newLayers.forEach((layer, i) => { layer.order = i; });
      const newActiveId = state.activeLayerId === id
        ? newLayers[Math.max(0, newLayers.findIndex((l) => l.id === id) - 1)]?.id ?? newLayers[0]?.id
        : state.activeLayerId;
      return { layers: newLayers, activeLayerId: newActiveId };
    }),
    updateLayer: (id, partial) => set((state) => ({
      layers: state.layers.map((l) => l.id === id ? { ...l, ...partial } : l)
    })),
    reorderLayer: (id, newIndex) => set((state) => {
      const currentIndex = state.layers.findIndex((l) => l.id === id);
      if (currentIndex === -1) return state;
      const newLayers = [...state.layers];
      const [layer] = newLayers.splice(currentIndex, 1);
      newLayers.splice(newIndex, 0, layer);
      newLayers.forEach((l, i) => { l.order = i; });
      return { layers: newLayers };
    }),
    mergeLayer: (id, targetId) => set((state) => {
      const source = state.layers.find((l) => l.id === id);
      const target = state.layers.find((l) => l.id === targetId);
      if (!source || !target || id === targetId) return state;
      const newLayers = state.layers
        .filter((l) => l.id !== id)
        .map((l) => l.id === targetId ? { ...l, strokes: [...l.strokes, ...source.strokes] } : l);
      newLayers.forEach((l, i) => { l.order = i; });
      return { layers: newLayers, activeLayerId: targetId };
    }),
    setActiveLayer: (id) => set({ activeLayerId: id }),
    addStrokeToLayer: (layerId, stroke) => set((state) => ({
      layers: state.layers.map((l) => l.id === layerId ? { ...l, strokes: [...l.strokes, stroke] } : l)
    })),
    updateStrokeInLayer: (layerId, strokeId, partial) => set((state) => ({
      layers: state.layers.map((l) => l.id === layerId
        ? { ...l, strokes: l.strokes.map((s) => s.id === strokeId ? { ...s, ...partial } as BaseStroke : s) }
        : l)
    })),
    removeStrokesFromLayer: (layerId, strokeIds) => set((state) => ({
      layers: state.layers.map((l) => l.id === layerId
        ? { ...l, strokes: l.strokes.filter((s) => !strokeIds.includes(s.id)) }
        : l)
    })),
    transformStrokes: (layerId, strokeIds, transformMatrix) => {
      const state = get();
      const layer = state.layers.find((l) => l.id === layerId);
      if (!layer) return;
      const [a, b, c, d, e, f] = transformMatrix;
      set({
        layers: state.layers.map((l) => l.id === layerId
          ? {
              ...l,
              strokes: l.strokes.map((s) => {
                if (!strokeIds.includes(s.id)) return s;
                const stroke = s as Stroke;
                if (stroke.type === 'brush') {
                  const brushStroke = stroke as BrushStroke;
                  return {
                    ...brushStroke,
                    points: brushStroke.points.map((p) => ({
                      ...p,
                      x: a * p.x + c * p.y + e,
                      y: b * p.x + d * p.y + f,
                    }))
                  } as BaseStroke;
                }
                if (stroke.type === 'shape') {
                  const shapeStroke = stroke as ShapeStroke;
                  const { x, y, width, height } = shapeStroke.bounds;
                  const corners = [
                    { x, y },
                    { x: x + width, y },
                    { x, y: y + height },
                    { x: x + width, y: y + height },
                  ].map((p) => ({
                    x: a * p.x + c * p.y + e,
                    y: b * p.x + d * p.y + f,
                  }));
                  const xs = corners.map((p) => p.x);
                  const ys = corners.map((p) => p.y);
                  const newX = Math.min(...xs);
                  const newY = Math.min(...ys);
                  return {
                    ...shapeStroke,
                    bounds: {
                      x: newX,
                      y: newY,
                      width: Math.max(...xs) - newX,
                      height: Math.max(...ys) - newY,
                    },
                    points: shapeStroke.points?.map((p) => ({
                      ...p,
                      x: a * p.x + c * p.y + e,
                      y: b * p.x + d * p.y + f,
                    }))
                  } as BaseStroke;
                }
                return s;
              })
            }
          : l)
      });
    },
  };
});
