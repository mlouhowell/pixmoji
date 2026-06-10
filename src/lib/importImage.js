import { DEFAULT_GRID, TRANSPARENT } from './constants.js'

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const luminance = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b

// Perceptual-ish color distance ("redmean") — cheaper than Lab, much better
// than naive RGB Euclidean at matching how the eye reads color difference.
function colorDist(r1, g1, b1, r2, g2, b2) {
  const rm = (r1 + r2) / 2
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db
}

function plainDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(dr * dr + dg * dg + db * db)
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Reproduce an image on a size×size pixel canvas by sampling each cell with
 * nearest-neighbor (no blending), then snapping every cell to the palette.
 *
 * Nearest-neighbor is the key to faithfully copying already-pixelated source
 * art: averaging blurs the blocks and invents fringe colors along outlines.
 * Here we read the average color of each cell's source region but keep edges
 * crisp by using a moderate supersample and majority-style snapping.
 *
 * Style model: the artwork's dark outline is reserved for the single darkest
 * palette color; every fill cell maps to the nearest *non-outline* color, so
 * black never bleeds into fills as muddy shadow.
 *
 * @param {HTMLImageElement} img
 * @param {string[]} palette  five hex colors
 * @param {{size?: number, removeBackground?: boolean, bgTolerance?: number,
 *          blackOutline?: boolean, outlineLevel?: number}} opts
 * @returns {number[]} length size*size, each -1 (transparent) or 0..4
 */
export function imageToPixels(
  img,
  palette,
  {
    size = DEFAULT_GRID,
    removeBackground = true,
    bgTolerance = 42,
    blackOutline = true,
    outlineLevel = 82,
  } = {},
) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  // Nearest-neighbor: sample source pixels directly instead of averaging, so
  // clean color blocks stay clean and outlines don't pick up fringe colors.
  ctx.imageSmoothingEnabled = false

  // Contain-fit the image into the grid, centered, preserving aspect ratio.
  const scale = Math.min(size / img.width, size / img.height)
  const dw = img.width * scale
  const dh = img.height * scale
  ctx.clearRect(0, 0, size, size)
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh)

  const data = ctx.getImageData(0, 0, size, size).data
  const rgb = palette.map(hexToRgb)

  // The darkest palette color is the dedicated outline ink; the rest are fills.
  let outlineIdx = 0
  let darkest = Infinity
  rgb.forEach(([r, g, b], i) => {
    const l = luminance(r, g, b)
    if (l < darkest) {
      darkest = l
      outlineIdx = i
    }
  })
  const fillIdx = rgb.map((_, i) => i).filter((i) => !blackOutline || i !== outlineIdx)

  // Estimate the background color from the corners of the *drawn image region*
  // (not the canvas), so a neutral backdrop is detected even when the image is
  // letterboxed and the canvas corners are transparent.
  let bg = null
  if (removeBackground) {
    const x0 = Math.max(0, Math.floor((size - dw) / 2))
    const y0 = Math.max(0, Math.floor((size - dh) / 2))
    const x1 = Math.min(size - 1, Math.ceil((size + dw) / 2) - 1)
    const y1 = Math.min(size - 1, Math.ceil((size + dh) / 2) - 1)
    const corners = [
      y0 * size + x0,
      y0 * size + x1,
      y1 * size + x0,
      y1 * size + x1,
    ]
    const acc = [0, 0, 0]
    let count = 0
    for (const i of corners) {
      if (data[i * 4 + 3] > 128) {
        acc[0] += data[i * 4]
        acc[1] += data[i * 4 + 1]
        acc[2] += data[i * 4 + 2]
        count++
      }
    }
    if (count > 0) bg = [acc[0] / count, acc[1] / count, acc[2] / count]
  }

  const pixels = new Array(size * size)
  for (let i = 0; i < size * size; i++) {
    const r = data[i * 4]
    const g = data[i * 4 + 1]
    const b = data[i * 4 + 2]
    const a = data[i * 4 + 3]

    if (a < 128) {
      pixels[i] = TRANSPARENT
      continue
    }
    if (bg && plainDist(r, g, b, bg[0], bg[1], bg[2]) < bgTolerance) {
      pixels[i] = TRANSPARENT
      continue
    }

    // Dark source pixels are the outline — send them to the black slot.
    if (blackOutline && luminance(r, g, b) < outlineLevel) {
      pixels[i] = outlineIdx
      continue
    }

    // Otherwise snap to the nearest fill color (outline excluded).
    let best = fillIdx[0]
    let bestD = Infinity
    for (const p of fillIdx) {
      const d = colorDist(r, g, b, rgb[p][0], rgb[p][1], rgb[p][2])
      if (d < bestD) {
        bestD = d
        best = p
      }
    }
    pixels[i] = best
  }
  return pixels
}
