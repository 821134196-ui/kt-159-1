export interface Point {
  x: number;
  y: number;
  pressure?: number;
  thickness?: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ShapeType = 'line' | 'rectangle' | 'ellipse' | 'arrow' | 'polygon';

export type BrushMode = 'pencil' | 'marker' | 'highlighter' | 'eraser';

export interface BaseStroke {
  id: string;
  type: 'brush' | 'shape';
  opacity: number;
}

export interface BrushStroke extends BaseStroke {
  type: 'brush';
  points: Point[];
  thickness: number;
  color: string;
  mode: BrushMode;
}

export interface ShapeStroke extends BaseStroke {
  type: 'shape';
  shapeType: ShapeType;
  bounds: Rect;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  points?: Point[];
}

export interface CanvasBackground {
  color: string;
  showGrid: boolean;
  gridSize: number;
  gridColor: string;
}

export interface ViewState {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface Selection {
  strokeIds: string[];
  bounds: Rect;
}

export type Stroke = BrushStroke | ShapeStroke;

export interface CanvasDocument {
  id: string;
  name: string;
  strokes: Stroke[];
  width: number;
  height: number;
  background: string;
  createdAt: number;
  updatedAt: number;
}

export type Mat2d = [number, number, number, number, number, number];
