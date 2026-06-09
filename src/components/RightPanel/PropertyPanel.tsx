import { useCanvasStore } from '@/store/useCanvasStore';
import { useToolStore } from '@/store/useToolStore';

export default function PropertyPanel() {
  const selection = useCanvasStore((s) => s.selection);
  const setSelection = useCanvasStore((s) => s.setSelection);
  const activeToolId = useToolStore((s) => s.activeToolId);
  const brushParams = useToolStore((s) => s.brushParams);
  const shapeParams = useToolStore((s) => s.shapeParams);
  const setBrushParams = useToolStore((s) => s.setBrushParams);
  const setShapeParams = useToolStore((s) => s.setShapeParams);

  const handleTransformChange = (key: 'x' | 'y' | 'width' | 'height' | 'rotation', value: number) => {
    if (!selection) return;
    setSelection({
      ...selection,
      bounds: {
        ...selection.bounds,
        [key]: value,
      },
    });
  };

  const toolNames: Record<string, string> = {
    brush: '画笔',
    eraser: '橡皮擦',
    shape: '图形',
    polygon: '多边形',
    selection: '选择',
    hand: '手型',
    zoom: '缩放',
  };

  return (
    <div className="p-3 flex flex-col gap-4">
      <div>
        <div className="text-gray-400 text-xs mb-2">当前工具</div>
        <div className="text-white text-sm">{toolNames[activeToolId] || activeToolId}</div>
      </div>

      {selection && (
        <div className="border-t border-gray-700 pt-4">
          <div className="text-gray-400 text-xs mb-3">变换</div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-gray-400 text-xs block mb-1">X</label>
              <input
                type="number"
                value={Math.round(selection.bounds.x)}
                onChange={(e) => handleTransformChange('x', Number(e.target.value))}
                className="w-full bg-gray-800 text-white text-sm rounded px-2 py-1 border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">Y</label>
              <input
                type="number"
                value={Math.round(selection.bounds.y)}
                onChange={(e) => handleTransformChange('y', Number(e.target.value))}
                className="w-full bg-gray-800 text-white text-sm rounded px-2 py-1 border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">宽度</label>
              <input
                type="number"
                value={Math.round(selection.bounds.width)}
                onChange={(e) => handleTransformChange('width', Number(e.target.value))}
                className="w-full bg-gray-800 text-white text-sm rounded px-2 py-1 border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">高度</label>
              <input
                type="number"
                value={Math.round(selection.bounds.height)}
                onChange={(e) => handleTransformChange('height', Number(e.target.value))}
                className="w-full bg-gray-800 text-white text-sm rounded px-2 py-1 border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
          <div className="mt-2">
            <label className="text-gray-400 text-xs block mb-1">旋转</label>
            <input
              type="number"
              value={0}
              disabled
              className="w-full bg-gray-800 text-gray-500 text-sm rounded px-2 py-1 border border-gray-700"
            />
          </div>
        </div>
      )}

      {!selection && activeToolId === 'brush' && (
        <div className="border-t border-gray-700 pt-4">
          <div className="text-gray-400 text-xs mb-3">画笔属性</div>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-gray-400 text-xs block mb-1">颜色</label>
              <input
                type="color"
                value={brushParams.color}
                onChange={(e) => setBrushParams({ color: e.target.value })}
                className="w-full h-8 rounded cursor-pointer border-0 bg-transparent"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">粗细</label>
              <input
                type="range"
                min={1}
                max={50}
                value={brushParams.thickness}
                onChange={(e) => setBrushParams({ thickness: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">透明度</label>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(brushParams.opacity * 100)}
                onChange={(e) => setBrushParams({ opacity: Number(e.target.value) / 100 })}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}

      {!selection && (activeToolId === 'shape' || activeToolId === 'polygon') && (
        <div className="border-t border-gray-700 pt-4">
          <div className="text-gray-400 text-xs mb-3">图形属性</div>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-gray-400 text-xs block mb-1">描边色</label>
              <input
                type="color"
                value={shapeParams.strokeColor}
                onChange={(e) => setShapeParams({ strokeColor: e.target.value })}
                className="w-full h-8 rounded cursor-pointer border-0 bg-transparent"
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs block mb-1">描边宽度</label>
              <input
                type="range"
                min={1}
                max={50}
                value={shapeParams.strokeWidth}
                onChange={(e) => setShapeParams({ strokeWidth: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            {shapeParams.filled && (
              <div>
                <label className="text-gray-400 text-xs block mb-1">填充色</label>
                <input
                  type="color"
                  value={shapeParams.fillColor || '#ffffff'}
                  onChange={(e) => setShapeParams({ fillColor: e.target.value })}
                  className="w-full h-8 rounded cursor-pointer border-0 bg-transparent"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
