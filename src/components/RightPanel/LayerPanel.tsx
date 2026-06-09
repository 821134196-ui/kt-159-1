import { Eye, EyeOff, Lock, Unlock, Plus, ChevronUp, ChevronDown, Merge } from 'lucide-react';
import { useLayerStore } from '@/store/useLayerStore';
import { cn } from '@/lib/utils';

export default function LayerPanel() {
  const layers = useLayerStore((s) => s.layers);
  const activeLayerId = useLayerStore((s) => s.activeLayerId);
  const addLayer = useLayerStore((s) => s.addLayer);
  const updateLayer = useLayerStore((s) => s.updateLayer);
  const reorderLayer = useLayerStore((s) => s.reorderLayer);
  const mergeLayer = useLayerStore((s) => s.mergeLayer);
  const setActiveLayer = useLayerStore((s) => s.setActiveLayer);

  const sortedLayers = [...layers].sort((a, b) => b.order - a.order);

  const moveUp = (id: string) => {
    const layer = layers.find((l) => l.id === id);
    if (!layer) return;
    const newIndex = layer.order + 1;
    if (newIndex < layers.length) {
      reorderLayer(id, newIndex);
    }
  };

  const moveDown = (id: string) => {
    const layer = layers.find((l) => l.id === id);
    if (!layer) return;
    const newIndex = layer.order - 1;
    if (newIndex >= 0) {
      reorderLayer(id, newIndex);
    }
  };

  const handleMerge = () => {
    const activeIndex = layers.findIndex((l) => l.id === activeLayerId);
    if (activeIndex > 0) {
      const belowLayer = layers.find((l) => l.order === activeIndex - 1);
      if (belowLayer) {
        mergeLayer(activeLayerId!, belowLayer.id);
      }
    }
  };

  return (
    <div className="p-2 flex flex-col h-full">
      <div className="flex items-center gap-1 mb-2">
        <button
          onClick={() => addLayer()}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700"
          title="Add Layer"
        >
          <Plus size={14} />
        </button>
        <button
          onClick={() => activeLayerId && moveUp(activeLayerId)}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700"
          title="Move Up"
        >
          <ChevronUp size={14} />
        </button>
        <button
          onClick={() => activeLayerId && moveDown(activeLayerId)}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700"
          title="Move Down"
        >
          <ChevronDown size={14} />
        </button>
        <button
          onClick={handleMerge}
          className="p-1.5 rounded text-gray-400 hover:text-white hover:bg-gray-700"
          title="Merge Down"
        >
          <Merge size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-1">
        {sortedLayers.map((layer) => (
          <div
            key={layer.id}
            onClick={() => setActiveLayer(layer.id)}
            className={cn(
              'rounded p-2 cursor-pointer border',
              activeLayerId === layer.id
                ? 'bg-gray-800 border-blue-500'
                : 'bg-gray-900 border-transparent hover:bg-gray-800'
            )}
          >
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(layer.id, { visible: !layer.visible });
                }}
                className="p-1 rounded text-gray-400 hover:text-white"
              >
                {layer.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  updateLayer(layer.id, { locked: !layer.locked });
                }}
                className="p-1 rounded text-gray-400 hover:text-white"
              >
                {layer.locked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>

              <div className="flex-1 min-w-0">
                <div className="text-white text-sm truncate">{layer.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <span className="text-gray-400 text-xs w-10">透明</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(layer.opacity * 100)}
                onChange={(e) => {
                  e.stopPropagation();
                  updateLayer(layer.id, { opacity: Number(e.target.value) / 100 });
                }}
                onClick={(e) => e.stopPropagation()}
                className="flex-1"
              />
              <span className="text-gray-400 text-xs w-8 text-right">
                {Math.round(layer.opacity * 100)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
