import type { BrushStroke, ShapeStroke, Stroke } from '@/types/canvas'
import { withAlpha } from './color'

export function strokeToSvgPath(stroke: BrushStroke): string {
  if (stroke.points.length === 0) return ''
  if (stroke.points.length === 1) {
    const p = stroke.points[0]
    return `M ${p.x} ${p.y} L ${p.x} ${p.y}`
  }
  let d = `M ${stroke.points[0].x} ${stroke.points[0].y}`
  for (let i = 1; i < stroke.points.length; i++) {
    const p = stroke.points[i]
    d += ` L ${p.x} ${p.y}`
  }
  return d
}

export function shapeToSvgElement(shape: ShapeStroke): string {
  const color = shape.opacity < 1 ? withAlpha(shape.strokeColor, shape.opacity) : shape.strokeColor
  const fill = shape.fillColor ? (shape.opacity < 1 ? withAlpha(shape.fillColor, shape.opacity) : shape.fillColor) : 'none'
  const attrs = `stroke="${color}" stroke-width="${shape.strokeWidth}" fill="${fill}"`
  const { x, y, width, height } = shape.bounds
  if (shape.shapeType === 'rectangle') {
    return `<rect x="${x}" y="${y}" width="${width}" height="${height}" ${attrs} />`
  }
  if (shape.shapeType === 'ellipse') {
    const cx = x + width / 2
    const cy = y + height / 2
    const rx = Math.abs(width) / 2
    const ry = Math.abs(height) / 2
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs} />`
  }
  if (shape.shapeType === 'line') {
    return `<line x1="${x}" y1="${y}" x2="${x + width}" y2="${y + height}" ${attrs} />`
  }
  return ''
}

export function strokesToSvg(
  strokes: Stroke[],
  width: number,
  height: number,
  background: string = '#ffffff'
): string {
  let body = ''
  for (const stroke of strokes) {
    if (stroke.type === 'brush') {
      const s = stroke as BrushStroke
      const color = s.opacity < 1 ? withAlpha(s.color, s.opacity) : s.color
      body += `<path d="${strokeToSvgPath(s)}" stroke="${color}" stroke-width="${s.thickness}" fill="none" stroke-linecap="round" stroke-linejoin="round" />\n`
    } else {
      body += shapeToSvgElement(stroke as ShapeStroke) + '\n'
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="${background}" />
${body}</svg>`
}
