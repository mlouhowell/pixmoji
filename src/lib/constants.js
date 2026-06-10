export const TRANSPARENT = -1

// Grid size is now per-emoji (shared palette, independent canvas size), so an
// imported picture can use whatever resolution best reproduces it.
export const DEFAULT_GRID = 32
export const GRID_SIZES = [16, 24, 32, 48, 64]

// The starter set of 5 inks, tuned to the chunky-pixel reference look:
// a near-black outline, a soft blue, a punchy red, a leaf green, and a white highlight.
// ML's working palette. Pure #ffffff is intentionally absent — see render.js
// → iconColor (any in-icon white is nudged off-white so a "select & delete
// white" pass in a vector editor leaves icon highlights intact).
export const DEFAULT_PALETTE = [
  '#CD5D7C', // mauve
  '#FB9596', // salmon
  '#AEE0F2', // light blue (3rd swatch was mislabeled #FB9596)
  '#FFEED0', // cream
  '#FCFBA0', // pale yellow
  '#F98310', // orange
  '#F71C19', // red
  '#9CC314', // green
  '#000000', // black (outline)
  '#FCE54D', // yellow
  '#CC6C36', // brown
]

// Palette length is adjustable — add/remove colors per set.
export const MIN_COLORS = 2
export const MAX_COLORS = 16

export const STORAGE_KEY = 'pixmoji.v2'

export const TOOLS = {
  PENCIL: 'pencil',
  ERASER: 'eraser',
  FILL: 'fill',
  EYEDROPPER: 'eyedropper',
}

export const emptyPixels = (size = DEFAULT_GRID) => new Array(size * size).fill(TRANSPARENT)
