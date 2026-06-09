## 1. 架构设计

```mermaid
graph TB
    subgraph "UI 层 (React Components)"
        A1["Toolbar 顶部工具栏"]
        A2["Toolbox 左侧工具箱"]
        A3["Canvas 画布组件"]
        A4["RightPanel 右侧面板<br/>(Layers/Properties/History)"]
        A5["StatusBar 底部状态栏"]
    end

    subgraph "状态管理层 (Zustand Store)"
        B1["useCanvasStore<br/>画布状态、视图变换"]
        B2["useToolStore<br/>当前工具、工具参数"]
        B3["useLayerStore<br/>图层列表、图层属性"]
        B4["useHistoryStore<br/>命令栈、撤销重做"]
    end

    subgraph "核心引擎层"
        C1["CanvasRenderer<br/>画布渲染引擎"]
        C2["ToolManager<br/>工具注册与调度"]
        C3["LayerModel<br/>图层数据模型"]
        C4["SelectionTransformer<br/>选区变换引擎"]
        C5["CommandStack<br/>历史命令栈"]
        C6["Exporter<br/>导出模块"]
    end

    subgraph "存储层"
        D1["IndexedDB (idb)<br/>画布持久化存储"]
    end

    A1 & A2 & A3 & A4 & A5 --> B1 & B2 & B3 & B4
    B1 & B2 & B3 & B4 --> C1 & C2 & C3 & C4 & C5 & C6
    C3 & C5 --> D1
```

## 2. 技术选型

- **前端框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **样式方案**：Tailwind CSS 3 + CSS Variables
- **状态管理**：Zustand（轻量级，支持中间件）
- **画布渲染**：HTML5 Canvas 2D API（主画布 + 离屏缓存）
- **本地存储**：IndexedDB（使用 idb 封装库）
- **图标方案**：内联 SVG Sprite

## 3. 工程目录结构

```
src/
├── main.tsx                    # 入口文件
├── App.tsx                     # 根组件
├── index.css                   # 全局样式 + Tailwind
├── types/                      # 全局类型定义
│   ├── canvas.ts               # 画布、点、颜色等类型
│   ├── tools.ts                # 工具接口类型
│   ├── layers.ts               # 图层类型
│   └── history.ts              # 历史命令类型
├── core/                       # 核心引擎层
│   ├── CanvasRenderer.ts       # 画布渲染引擎
│   ├── ToolManager.ts          # 工具管理器（注册/调度）
│   ├── LayerModel.ts           # 图层数据模型
│   ├── SelectionTransformer.ts # 选区变换引擎
│   ├── CommandStack.ts         # 历史命令栈
│   ├── Exporter.ts             # 导出模块
│   └── StrokeProcessor.ts      # 笔触后处理（平滑、压感）
├── tools/                      # 可插拔工具
│   ├── BrushTool.ts            # 铅笔/马克笔/荧光笔（基类 + 变体）
│   ├── EraserTool.ts           # 橡皮擦
│   ├── ShapeTool.ts            # 直线/矩形/椭圆/箭头基类
│   ├── PolygonTool.ts          # 多边形工具
│   ├── SelectionTool.ts        # 矩形选区工具
│   ├── HandTool.ts             # 手型平移工具
│   └── ZoomTool.ts             # 缩放工具
├── store/                      # Zustand 状态管理
│   ├── useCanvasStore.ts       # 画布状态
│   ├── useToolStore.ts         # 工具状态
│   ├── useLayerStore.ts        # 图层状态
│   └── useHistoryStore.ts      # 历史状态
├── components/                 # UI 组件
│   ├── Toolbar/                # 顶部工具栏
│   ├── Toolbox/                # 左侧工具箱
│   ├── Canvas/                 # 画布组件
│   ├── RightPanel/             # 右侧面板
│   │   ├── LayerPanel.tsx
│   │   ├── PropertyPanel.tsx
│   │   └── HistoryPanel.tsx
│   └── StatusBar/              # 底部状态栏
├── db/                         # IndexedDB 封装
│   └── canvasDB.ts
└── utils/                      # 工具函数
    ├── color.ts                # 颜色处理
    ├── math.ts                 # 数学/矩阵运算
    └── svg.ts                  # SVG 生成辅助
```

## 4. 模块职责与扩展点

### 4.1 ToolManager 工具注册系统

```typescript
// 工具接口
interface ITool {
  id: string;
  name: string;
  icon: string;
  cursor: string;
  onPointerDown(ctx: ToolContext): void;
  onPointerMove(ctx: ToolContext): void;
  onPointerUp(ctx: ToolContext): void;
  renderPreview(ctx: CanvasRenderingContext2D): void;
}

// 扩展点：新增画笔
// 1. 在 src/tools/ 下创建新工具类实现 ITool 接口
// 2. 在 ToolManager 中注册：toolManager.registerTool(new CustomBrush())
// 3. 在 Toolbox 组件配置中添加工具按钮
```

### 4.2 CanvasRenderer 渲染管线

- 分层渲染：背景层 → 各图层内容 → 选区/预览覆盖层
- 使用离屏 Canvas 缓存每个图层内容，避免重绘
- 支持视图变换矩阵（缩放、平移）

### 4.3 CommandStack 命令模式

```typescript
interface ICommand {
  id: string;
  label: string;
  execute(): void;
  undo(): void;
}
// 所有操作通过 Command 实现，支持撤销重做
```

### 4.4 数据模型

```mermaid
classDiagram
    class CanvasDocument {
        +string id
        +string name
        +Layer[] layers
        +ViewState view
        +Date updatedAt
    }
    class Layer {
        +string id
        +string name
        +number opacity
        +boolean visible
        +boolean locked
        +number order
        +BaseStroke[] strokes
    }
    class BaseStroke {
        <<interface>>
        +string id
        +string type
        +number opacity
    }
    class BrushStroke {
        +Point[] points
        +number thickness
        +string color
        +BrushMode mode
    }
    class ShapeStroke {
        +ShapeType shapeType
        +Rect bounds
        +string fillColor
        +string strokeColor
        +number strokeWidth
    }
    class Point {
        +number x
        +number y
        +number pressure
    }
    CanvasDocument o-- Layer
    Layer o-- BaseStroke
    BaseStroke <|-- BrushStroke
    BaseStroke <|-- ShapeStroke
    BrushStroke o-- Point
```

## 5. IndexedDB 数据结构

| Object Store | Key | 字段 |
|-------------|-----|------|
| documents | id | id, name, updatedAt, layers[], view |
| settings | key | key, value |

## 6. 核心扩展点说明

### 新增一种画笔（如「蜡笔」）步骤：

1. **创建工具类**：`src/tools/CrayonBrush.ts` 继承 `BrushTool` 并重写渲染方法，添加蜡笔纹理算法
2. **注册工具**：在 `ToolManager` 的默认工具列表中注册
3. **配置 UI**：在 `Toolbox` 组件的工具配置数组中添加蜡笔工具的图标和名称
4. **添加笔触类型**：在 `types/canvas.ts` 中新增 `BrushMode.CRAYON` 枚举值
5. **处理渲染**：在 `CanvasRenderer` 的笔触渲染分支中添加蜡笔模式的特殊渲染逻辑

### 新增一种图形（如「星形」）步骤：

1. **扩展 ShapeType**：在类型定义中添加 `STAR`
2. **实现绘制逻辑**：在 `ShapeTool` 中添加星形顶点计算和绘制方法
3. **导出支持**：在 `Exporter` 的 SVG/PNG 导出中添加星形的路径生成
