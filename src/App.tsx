import Toolbar from '@/components/Toolbar/Toolbar';
import Toolbox from '@/components/Toolbox/Toolbox';
import CanvasView from '@/components/Canvas/CanvasView';
import RightPanel from '@/components/RightPanel/RightPanel';
import StatusBar from '@/components/StatusBar/StatusBar';

export default function App() {
  return (
    <div className="h-screen w-screen bg-[#1a1a1e] text-white overflow-hidden flex flex-col">
      <Toolbar />
      <div className="flex flex-row flex-1 overflow-hidden">
        <Toolbox />
        <CanvasView />
        <RightPanel />
      </div>
      <StatusBar />
    </div>
  );
}
