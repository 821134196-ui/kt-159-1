export const DEFAULT_PALETTE: string[] = [
  '#000000',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#6b7280',
  '#9ca3af',
]

export interface RGBA {
  r: number
  g: number
  b: number
  a: number
}

export function hexToRgba(hex: string, alpha: number = 1): RGBA {
  let h = hex.replace('#', '')
  if (h.length === 3) {
    h = h.split('').map((c) => c + c).join('')
  }
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return { r, g, b, a: alpha }
}

export function rgbaToHex(r: number, g: number, b: number, a?: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  const hex = `#${toHex(r)}${toHex(g)}${toHex(b)}`
  if (a !== undefined && a < 1) {
    const alpha = Math.max(0, Math.min(255, Math.round(a * 255))).toString(16).padStart(2, '0')
    return hex + alpha
  }
  return hex
}

export function parseColor(input: string): RGBA {
  input = input.trim()
  if (input.startsWith('#')) {
    let h = input.slice(1)
    if (h.length === 8) {
      const a = parseInt(h.substring(6, 8), 16) / 255
      return { ...hexToRgba('#' + h.substring(0, 6)), a }
    }
    if (h.length === 4) {
      const a = parseInt(h[3] + h[3], 16) / 255
      return { ...hexToRgba('#' + h.substring(0, 3)), a }
    }
    return hexToRgba(input)
  }
  const rgbaMatch = input.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/)
  if (rgbaMatch) {
    return {
      r: parseInt(rgbaMatch[1]),
      g: parseInt(rgbaMatch[2]),
      b: parseInt(rgbaMatch[3]),
      a: rgbaMatch[4] !== undefined ? parseFloat(rgbaMatch[4]) : 1,
    }
  }
  return { r: 0, g: 0, b: 0, a: 1 }
}

export function withAlpha(color: string, alpha: number): string {
  const { r, g, b } = parseColor(color)
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`
}

export function getContrastColor(bgColor: string): string {
  const { r, g, b } = parseColor(bgColor)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.5 ? '#000000' : '#ffffff'
}
