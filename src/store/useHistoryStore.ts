import { create } from 'zustand';
import { CommandStack } from '@/core/CommandStack';
import type { ICommand, HistoryEntry } from '@/types/history';
import type { CanvasDocument, Stroke } from '@/types/canvas';
import { saveDocument, getDocument } from '@/db/canvasDB';
import { useCanvasStore } from './useCanvasStore';
import { useLayerStore } from './useLayerStore';

interface AutoSaveConfig {
  enabled: boolean;
  interval: number;
  lastSaved: number | null;
}

interface HistoryStore {
  commandStack: CommandStack;
  history: HistoryEntry[];
  canUndo: boolean;
  canRedo: boolean;
  autoSave: AutoSaveConfig;
  executeCommand: (command: ICommand) => void;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
  setAutoSave: (config: Partial<AutoSaveConfig>) => void;
  saveToDB: () => Promise<void>;
  loadFromDB: (id: string) => Promise<void>;
}

let autoSaveTimer: ReturnType<typeof setInterval> | null = null;

export const useHistoryStore = create<HistoryStore>((set, get) => {
  const commandStack = new CommandStack();

  const updateHistoryState = () => {
    set({
      history: commandStack.getHistory(),
      canUndo: commandStack.canUndo(),
      canRedo: commandStack.canRedo(),
    });
  };

  const triggerAutoSave = async () => {
    const { autoSave } = get();
    if (autoSave.enabled) {
      await get().saveToDB();
    }
  };

  return {
    commandStack,
    history: [],
    canUndo: false,
    canRedo: false,
    autoSave: { enabled: false, interval: 30000, lastSaved: null },
    executeCommand: (command) => {
      commandStack.execute(command);
      updateHistoryState();
      triggerAutoSave();
    },
    undo: () => {
      commandStack.undo();
      updateHistoryState();
      triggerAutoSave();
    },
    redo: () => {
      commandStack.redo();
      updateHistoryState();
      triggerAutoSave();
    },
    clearHistory: () => {
      commandStack.clear();
      updateHistoryState();
    },
    setAutoSave: (config) => set((state) => {
      const newAutoSave = { ...state.autoSave, ...config };
      if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
        autoSaveTimer = null;
      }
      if (newAutoSave.enabled && newAutoSave.interval > 0) {
        autoSaveTimer = setInterval(() => {
          get().saveToDB();
        }, newAutoSave.interval);
      }
      return { autoSave: newAutoSave };
    }),
    saveToDB: async () => {
      const canvasState = useCanvasStore.getState();
      const layerState = useLayerStore.getState();
      const strokes: Stroke[] = [];
      layerState.layers
        .slice()
        .sort((a, b) => a.order - b.order)
        .forEach((layer) => {
          if (layer.visible) {
            layer.strokes.forEach((stroke) => {
              strokes.push({
                ...stroke,
                opacity: stroke.opacity * layer.opacity,
              } as Stroke);
            });
          }
        });
      const doc: CanvasDocument = {
        id: 'current-doc',
        name: 'Untitled',
        strokes,
        width: canvasState.canvasSize.w,
        height: canvasState.canvasSize.h,
        background: canvasState.background.color,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await saveDocument(doc);
      set((state) => ({ autoSave: { ...state.autoSave, lastSaved: Date.now() } }));
    },
    loadFromDB: async (id) => {
      const doc = await getDocument(id);
      if (!doc) return;
      useCanvasStore.getState().setCanvasSize(doc.width, doc.height);
      useCanvasStore.getState().setBackground({ color: doc.background });
      const layerState = useLayerStore.getState();
      layerState.layers.forEach((l) => {
        if (l.id !== layerState.activeLayerId) {
          layerState.removeLayer(l.id);
        }
      });
      if (layerState.layers.length > 0) {
        layerState.updateLayer(layerState.layers[0].id, { strokes: doc.strokes });
      }
      get().clearHistory();
    },
  };
});
