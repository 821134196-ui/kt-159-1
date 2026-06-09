import type { BaseStroke, BrushStroke, ShapeStroke, Point, Rect } from '../types/canvas';

export interface TransformParams {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  pivotX: number;
  pivotY: number;
}

export class SelectionTransformer {
  static getBoundingBox(strokes: BaseStroke[]): Rect {
    if (strokes.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const stroke of strokes) {
      if (stroke.type === 'brush') {
        const brushStroke = stroke as BrushStroke;
        for (const pt of brushStroke.points) {
          if (pt.x < minX) minX = pt.x;
          if (pt.y < minY) minY = pt.y;
          if (pt.x > maxX) maxX = pt.x;
          if (pt.y > maxY) maxY = pt.y;
        }
      } else if (stroke.type === 'shape') {
        const shapeStroke = stroke as ShapeStroke;
        const b = shapeStroke.bounds;
        if (b.x < minX) minX = b.x;
        if (b.y < minY) minY = b.y;
        if (b.x + b.width > maxX) maxX = b.x + b.width;
        if (b.y + b.height > maxY) maxY = b.y + b.height;
      }
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  static applyTransform(
    strokes: BaseStroke[],
    transform: TransformParams
  ): BaseStroke[] {
    return strokes.map(stroke => {
      if (stroke.type === 'brush') {
        return this.transformBrushStroke(stroke as BrushStroke, transform);
      } else if (stroke.type === 'shape') {
        return this.transformShapeStroke(stroke as ShapeStroke, transform);
      }
      return stroke;
    });
  }

  private static transformPoint(point: Point, t: TransformParams): Point {
    let x = point.x - t.pivotX;
    let y = point.y - t.pivotY;

    if (t.rotation !== 0) {
      const cos = Math.cos(t.rotation);
      const sin = Math.sin(t.rotation);
      const rx = x * cos - y * sin;
      const ry = x * sin + y * cos;
      x = rx;
      y = ry;
    }

    x *= t.scaleX;
    y *= t.scaleY;

    x += t.pivotX + t.dx;
    y += t.pivotY + t.dy;

    return {
      ...point,
      x,
      y
    };
  }

  private static transformBrushStroke(
    stroke: BrushStroke,
    transform: TransformParams
  ): BrushStroke {
    const scaleFactor = Math.abs(transform.scaleX);
    return {
      ...stroke,
      points: stroke.points.map(p => this.transformPoint(p, transform)),
      thickness: stroke.thickness * scaleFactor
    };
  }

  private static transformShapeStroke(
    stroke: ShapeStroke,
    transform: TransformParams
  ): ShapeStroke {
    const b = stroke.bounds;
    const corners: Point[] = [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
      { x: b.x, y: b.y + b.height }
    ];

    const transformed = corners.map(p => this.transformPoint(p, transform));

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of transformed) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }

    const scaleFactor = Math.abs(transform.scaleX);

    return {
      ...stroke,
      bounds: {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
      },
      strokeWidth: stroke.strokeWidth * scaleFactor,
      points: stroke.points?.map(p => this.transformPoint(p, transform))
    };
  }
}
