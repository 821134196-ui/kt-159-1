import type { Point, Rect, Stroke, BrushStroke, ShapeStroke, Mat2d } from '@/types/canvas'

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function distance(p1: Point, p2: Point): number {
  const dx = p2.x - p1.x
  const dy = p2.y - p1.y
  return Math.sqrt(dx * dx + dy * dy)
}

export function rectsIntersect(r1: Rect, r2: Rect): boolean {
  return !(
    r1.x + r1.width < r2.x ||
    r2.x + r2.width < r1.x ||
    r1.y + r1.height < r2.y ||
    r2.y + r2.height < r1.y
  )
}

export function pointInRect(p: Point, r: Rect): boolean {
  return p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height
}

export function getStrokesBounds(strokes: Stroke[]): Rect {
  if (strokes.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 }
  }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity

  for (const stroke of strokes) {
    if (stroke.type === 'brush') {
      const s = stroke as BrushStroke
      for (const p of s.points) {
        const w = s.thickness / 2
        minX = Math.min(minX, p.x - w)
        minY = Math.min(minY, p.y - w)
        maxX = Math.max(maxX, p.x + w)
        maxY = Math.max(maxY, p.y + w)
      }
    } else {
      const s = stroke as ShapeStroke
      const w = s.strokeWidth / 2
      minX = Math.min(minX, s.bounds.x - w)
      minY = Math.min(minY, s.bounds.y - w)
      maxX = Math.max(maxX, s.bounds.x + s.bounds.width + w)
      maxY = Math.max(maxY, s.bounds.y + s.bounds.height + w)
    }
  }

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY,
  }
}

export function expandRect(r: Rect, padding: number): Rect {
  return {
    x: r.x - padding,
    y: r.y - padding,
    width: r.width + padding * 2,
    height: r.height + padding * 2,
  }
}

export function normalizeRect(r: Rect): Rect {
  const x = Math.min(r.x, r.x + r.width)
  const y = Math.min(r.y, r.y + r.height)
  return {
    x,
    y,
    width: Math.abs(r.width),
    height: Math.abs(r.height),
  }
}

export function createIdentityMatrix(): Mat2d {
  return [1, 0, 0, 1, 0, 0]
}

export function translateMatrix(m: Mat2d, tx: number, ty: number): Mat2d {
  return [m[0], m[1], m[2], m[3], m[4] + tx, m[5] + ty]
}

export function scaleMatrix(m: Mat2d, sx: number, sy: number): Mat2d {
  return [m[0] * sx, m[1] * sx, m[2] * sy, m[3] * sy, m[4], m[5]]
}

export function rotateMatrix(m: Mat2d, angle: number): Mat2d {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return [
    m[0] * cos + m[2] * sin,
    m[1] * cos + m[3] * sin,
    m[0] * -sin + m[2] * cos,
    m[1] * -sin + m[3] * cos,
    m[4],
    m[5],
  ]
}

export function multiplyMatrices(a: Mat2d, b: Mat2d): Mat2d {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ]
}

export function applyMatrixToPoint(m: Mat2d, p: Point): Point {
  return {
    x: m[0] * p.x + m[2] * p.y + m[4],
    y: m[1] * p.x + m[3] * p.y + m[5],
  }
}
