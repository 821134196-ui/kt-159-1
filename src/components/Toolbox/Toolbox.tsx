import {
  Pencil,
  PenTool,
  Highlighter,
  Eraser,
  Minus,
  Square,
  Circle,
  ArrowRight,
  Hexagon,
  MousePointer2,
  Hand,
  ZoomIn,
  type LucideIcon
} from 'lucide-react';
import { useToolStore } from '@/store';
import { cn } from '@/lib/utils';

interface ToolItem {
  id: string;
  icon: LucideIcon;
}

interface ToolGroupProps {
  title: string;
  tools: ToolItem[];
  activeToolId: string;
  onSelect: (id: string) => void;
}

function ToolGroup({ title, tools, activeToolId, onSelect }: ToolGroupProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="px-2 py-1 text-[10px] font-medium text-gray-500 uppercase tracking-wider">
        {title}
      </div>
      <div className="flex flex-col gap-1">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeToolId === tool.id;
          return (
            <button
              key={tool.id}
              onClick={() => onSelect(tool.id)}
              className={cn(
                'w-10 h-10 flex items-center justify-center rounded-lg transition-all duration-150',
                'hover:bg-gray-700/50',
                isActive
                  ? 'bg-blue-600 text-white hover:bg-blue-600'
                  : 'text-gray-300'
              )}
            >
              <Icon size={20} strokeWidth={1.75} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const BRUSH_TOOLS: ToolItem[] = [
  { id: 'pencil', icon: Pencil },
  { id: 'marker', icon: PenTool },
  { id: 'highlighter', icon: Highlighter },
  { id: 'eraser', icon: Eraser },
];

const SHAPE_TOOLS: ToolItem[] = [
  { id: 'line', icon: Minus },
  { id: 'rectangle', icon: Square },
  { id: 'ellipse', icon: Circle },
  { id: 'arrow', icon: ArrowRight },
  { id: 'polygon', icon: Hexagon },
];

const OTHER_TOOLS: ToolItem[] = [
  { id: 'selection', icon: MousePointer2 },
  { id: 'hand', icon: Hand },
  { id: 'zoom', icon: ZoomIn },
];

export default function Toolbox() {
  const activeToolId = useToolStore((s) => s.activeToolId);
  const setActiveTool = useToolStore((s) => s.setActiveTool);

  return (
    <div className="w-16 h-full bg-[#252529] border-r border-gray-700/50 flex flex-col items-center py-3 gap-4 overflow-y-auto">
      <ToolGroup
        title="Brush"
        tools={BRUSH_TOOLS}
        activeToolId={activeToolId}
        onSelect={setActiveTool}
      />
      <ToolGroup
        title="Shape"
        tools={SHAPE_TOOLS}
        activeToolId={activeToolId}
        onSelect={setActiveTool}
      />
      <ToolGroup
        title="Other"
        tools={OTHER_TOOLS}
        activeToolId={activeToolId}
        onSelect={setActiveTool}
      />
    </div>
  );
}
