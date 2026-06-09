export default function Toolbar() {
  return (
    <div className="h-12 bg-[#1e1e22] border-b border-[#3a3a3e] flex items-center px-4 gap-2">
      <div className="flex items-center gap-1">
        <button className="tool-btn active">文件</button>
        <button className="tool-btn">编辑</button>
        <button className="tool-btn">视图</button>
        <button className="tool-btn">图层</button>
      </div>
      <div className="w-px h-6 bg-[#3a3a3e]" />
      <div className="flex items-center gap-1">
        <button className="tool-btn">撤销</button>
        <button className="tool-btn">重做</button>
      </div>
    </div>
  );
}
