import type { Point } from '../types/canvas';

export class StrokeProcessor {
  static simplifyPoints(points: Point[], tolerance: number = 2): Point[] {
    if (points.length <= 2) return points.slice();

    const result: Point[] = [];
    this.rdpRecursive(points, 0, points.length - 1, tolerance, result);
    result.push(points[points.length - 1]);
    return result;
  }

  private static rdpRecursive(
    points: Point[],
    start: number,
    end: number,
    epsilon: number,
    result: Point[]
  ): void {
    let maxDist = 0;
    let index = 0;
    const startPoint = points[start];
    const endPoint = points[end];

    for (let i = start + 1; i < end; i++) {
      const dist = this.perpendicularDistance(points[i], startPoint, endPoint);
      if (dist > maxDist) {
        maxDist = dist;
        index = i;
      }
    }

    if (maxDist > epsilon) {
      this.rdpRecursive(points, start, index, epsilon, result);
      result.push(points[index]);
      this.rdpRecursive(points, index, end, epsilon, result);
    }
  }

  private static perpendicularDistance(p: Point, a: Point, b: Point): number {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx === 0 && dy === 0) {
      return Math.sqrt((p.x - a.x) ** 2 + (p.y - a.y) ** 2);
    }
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy);
    const clampedT = Math.max(0, Math.min(1, t));
    const projX = a.x + clampedT * dx;
    const projY = a.y + clampedT * dy;
    return Math.sqrt((p.x - projX) ** 2 + (p.y - projY) ** 2);
  }

  static smoothPoints(points: Point[]): Point[] {
    if (points.length < 3) return points.slice();

    const result: Point[] = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const midX = (p0.x + p1.x) / 2;
      const midY = (p0.y + p1.y) / 2;
      const midPressure = p0.pressure !== undefined && p1.pressure !== undefined
        ? (p0.pressure + p1.pressure) / 2
        : undefined;
      result.push({
        x: midX,
        y: midY,
        pressure: midPressure,
        thickness: p0.thickness
      });
    }
    result.push(points[points.length - 1]);
    return result;
  }

  static applyPressureThickness(
    points: Point[],
    baseThickness: number,
    sensitivity: number
  ): Point[] {
    return points.map(p => {
      const pressure = p.pressure ?? 0.5;
      const thickness = baseThickness * (0.4 + pressure * sensitivity * 1.2);
      return {
        ...p,
        thickness
      };
    });
  }

  static generateBrushPathData(points: Point[]): Path2D {
    const path = new Path2D();
    if (points.length === 0) return path;

    path.moveTo(points[0].x, points[0].y);

    if (points.length === 2) {
      path.lineTo(points[1].x, points[1].y);
      return path;
    }

    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      path.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }

    const last = points[points.length - 1];
    path.lineTo(last.x, last.y);

    return path;
  }
}
