import { useState, useEffect } from 'react';
import { useCanvasStore } from '@/store/useCanvasStore';
import { useLayerStore } from '@/store/useLayerStore';

export default function StatusBar() {
  const { view, setView } = useCanvasStore();
  const { layers } = useLayerStore();
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [isSaving, setIsSaving] = useState(false);

  const scalePercent = Math.round(view.scale * 100);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newScale = Number(e.target.value) / 100;
    setView({ scale: newScale });
  };

  const handleResetScale = () => {
    setView({ scale: 1 });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setIsSaving(true);
      setTimeout(() => setIsSaving(false), 500);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="h-7 bg-[#1e1e22] border-t border-[#3a3a3e] flex items-center justify-between px-3 text-xs">
      <div className="flex items-center gap-3">
        <span className="text-gray-400">{scalePercent}%</span>
        <input
          type="range"
          min="10"
          max="400"
          value={scalePercent}
          onChange={handleSliderChange}
          className="w-24"
        />
        <button
          onClick={handleResetScale}
          className="px-2 py-0.5 rounded bg-[#3a3a3e] text-gray-300 hover:bg-[#4a4a4e] hover:text-white transition-colors"
        >
          1:1
        </button>
      </div>

      <div className="text-gray-400">
        X: {cursorPos.x}, Y: {cursorPos.y}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full transition-colors ${
              isSaving ? 'bg-green-500 animate-pulse' : 'bg-gray-500'
            }`}
          />
          <span className="text-gray-400">{isSaving ? '保存中' : '已保存'}</span>
        </div>
        <span className="text-gray-400">图层: {layers.length}</span>
      </div>
    </div>
  );
}
