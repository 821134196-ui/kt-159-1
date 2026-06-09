import { useLayerStore } from '@/store/useLayerStore';

export default function RightPanel() {
  const { layers, activeLayerId, setActiveLayer, addLayer, removeLayer } = useLayerStore();

  return (
    <div className="w-64 bg-[#1e1e22] border-l border-[#3a3a3e] flex flex-col">
      <div className="p-3 border-b border-[#3a3a3e]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">图层</span>
          <div className="flex gap-1">
            <button
              onClick={() => addLayer()}
              className="tool-btn w-7 h-7 text-xs"
              title="新建图层"
            >
              +
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {[...layers].reverse().map((layer) => (
          <div
            key={layer.id}
            onClick={() => setActiveLayer(layer.id)}
            className={`px-3 py-2 border-b border-[#3a3a3e] cursor-pointer transition-colors ${
              activeLayerId === layer.id
                ? 'bg-[#3a3a3e]'
                : 'hover:bg-[#2a2a2e]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs truncate">{layer.name}</span>
              {layers.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLayer(layer.id);
                  }}
                  className="text-gray-500 hover:text-red-400 text-xs"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
