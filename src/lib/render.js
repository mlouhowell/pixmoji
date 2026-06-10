import { TRANSPARENT } from './constants.js'

// Rule: icon pixels are never pure white. Pure #ffffff is reserved for the
// deletable backdrop, so any in-icon white is nudged to off-white — visually
// identical, but a different exact color, so "select & delete white" in a
// vector editor never eats the icon's own highlights.
const OFF_WHITE = '#fefefe'
const isPureWhite = (hex) => /^#?fff(fff)?$/i.test(hex.trim().replace('#', ''))
const iconColor = (hex) => (isPureWhite(hex) ? OFF_WHITE : hex)

/**
 * Paint a pixel array onto a canvas context at the given integer scale.
 * Transparent cells (TRANSPARENT) are left untouched so PNGs keep an alpha
 * channel — true sticker/emoji style.
 */
export function drawPixels(ctx, pixels, palette, scale, size) {
  ctx.clearRect(0, 0, size * scale, size * scale)
  for (let i = 0; i < pixels.length; i++) {
    const v = pixels[i]
    if (v === TRANSPARENT) continue
    const x = (i % size) * scale
    const y = ((i / size) | 0) * scale
    ctx.fillStyle = iconColor(palette[v])
    ctx.fillRect(x, y, scale, scale)
  }
}

/** Render to an offscreen canvas and return a PNG data URL at the given scale. */
export function pixelsToDataURL(pixels, palette, scale, size) {
  const canvas = document.createElement('canvas')
  canvas.width = size * scale
  canvas.height = size * scale
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  drawPixels(ctx, pixels, palette, scale, size)
  return canvas.toDataURL('image/png')
}

/** Trigger a PNG download of one emoji at the chosen pixel scale. */
export function downloadPNG(emoji, palette, scale) {
  const url = pixelsToDataURL(emoji.pixels, palette, scale, emoji.size)
  const a = document.createElement('a')
  const safe = (emoji.name || 'emoji').trim().replace(/[^a-z0-9-_]+/gi, '_')
  a.href = url
  a.download = `${safe || 'emoji'}_${emoji.size}x${emoji.size}@${scale}x.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * Build an SVG string from the grid. Horizontal runs of the same color merge
 * into a single <rect>, so the file stays small and the output is true vector
 * art — infinitely scalable, editable in Figma/Illustrator — while keeping the
 * crisp pixel edges.
 */
export function pixelsToSVG(pixels, palette, size, { backdrop = false } = {}) {
  let rects = ''
  for (let y = 0; y < size; y++) {
    let x = 0
    while (x < size) {
      const v = pixels[y * size + x]
      if (v === TRANSPARENT) {
        x++
        continue
      }
      let run = 1
      while (x + run < size && pixels[y * size + x + run] === v) run++
      rects += `<rect x="${x}" y="${y}" width="${run}" height="1" fill="${iconColor(palette[v])}"/>`
      x += run
    }
  }
  // A single full-canvas white rect behind everything — one shape to select
  // and delete in a vector editor, leaving the icon on transparent.
  const back = backdrop
    ? `<rect id="backdrop" x="0" y="0" width="${size}" height="${size}" fill="#ffffff"/>`
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${back}${rects}</svg>`
}

/** Trigger an SVG download of one emoji. */
export function downloadSVG(emoji, palette, opts) {
  const svg = pixelsToSVG(emoji.pixels, palette, emoji.size, opts)
  const blob = new Blob([svg], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safe = (emoji.name || 'emoji').trim().replace(/[^a-z0-9-_]+/gi, '_')
  a.href = url
  a.download = `${safe || 'emoji'}.svg`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** Copy one emoji to the clipboard as a PNG blob (best effort). */
export async function copyPNG(emoji, palette, scale) {
  const canvas = document.createElement('canvas')
  canvas.width = emoji.size * scale
  canvas.height = emoji.size * scale
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  drawPixels(ctx, emoji.pixels, palette, scale, emoji.size)
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'))
  if (!blob || !navigator.clipboard?.write) return false
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}
