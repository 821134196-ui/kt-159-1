import { Clock, CheckCircle2, Circle } from 'lucide-react';
import { useHistoryStore } from '@/store/useHistoryStore';
import { cn } from '@/lib/utils';

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function HistoryPanel() {
  const history = useHistoryStore((s) => s.history);
  const commandStack = useHistoryStore((s) => s.commandStack);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const autoSave = useHistoryStore((s) => s.autoSave);

  const jumpTo = (targetIndex: number) => {
    const currentActiveCount = history.filter((h) => h.isActive).length;
    const diff = targetIndex - currentActiveCount;
    if (diff < 0) {
      for (let i = 0; i < -diff; i++) {
        undo();
      }
    } else if (diff > 0) {
      for (let i = 0; i < diff; i++) {
        redo();
      }
    }
  };

  const currentIndex = commandStack['index'] as number;

  return (
    <div className="p-2 flex flex-col h-full">
      <div className="flex items-center gap-2 mb-2 px-2 py-1.5 bg-gray-900 rounded">
        {autoSave.enabled ? (
          <CheckCircle2 size={14} className="text-green-400" />
        ) : (
          <Circle size={14} className="text-gray-500" />
        )}
        <span className="text-xs text-gray-400">
          {autoSave.enabled
            ? autoSave.lastSaved
              ? `自动保存已开启 · ${formatTime(autoSave.lastSaved)}`
              : '自动保存已开启'
            : '自动保存已关闭'}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 gap-2">
            <Clock size={24} />
            <span className="text-xs">暂无历史记录</span>
          </div>
        ) : (
          <div className="flex flex-col">
            {history.map((entry, index) => (
              <button
                key={index}
                onClick={() => jumpTo(index + 1)}
                className={cn(
                  'flex items-center gap-2 px-2 py-2 rounded text-left mb-0.5',
                  index < currentIndex
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-400 hover:bg-gray-800'
                )}
              >
                {index < currentIndex ? (
                  <CheckCircle2 size={12} className="text-blue-400 flex-shrink-0" />
                ) : (
                  <Circle size={12} className="flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm truncate">{entry.label}</div>
                  <div className="text-xs text-gray-500">{formatTime(entry.timestamp)}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
