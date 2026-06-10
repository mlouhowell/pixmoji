import { useEffect, useRef } from 'react'
import { TOOLS, TRANSPARENT } from '../lib/constants.js'
import { drawPixels } from '../lib/render.js'

// Keep the canvas roughly the same on-screen size regardless of grid size.
const TARGET_PX = 576

// Walk every cell on the line between two grid points so fast drags don't gap.
function lineCells(x0, y0, x1, y1, cb) {
  let dx = Math.abs(x1 - x0)
  let dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy
  while (true) {
    cb(x0, y0)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      x0 += sx
    }
    if (e2 < dx) {
      err += dx
      y0 += sy
    }
  }
}

export default function Canvas({
  pixels,
  size,
  palette,
  tool,
  activeSlot,
  showGrid,
  onSnapshot,
  onPaintCell,
  onFloodFill,
  onPick,
}) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const lastCell = useRef(null)

  const cell = Math.max(6, Math.round(TARGET_PX / size))

  // Redraw whenever the picture, size, or palette changes.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    const c = cell

    // 1. transparency checkerboard
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f2f2f4' : '#e4e4e8'
        ctx.fillRect(x * c, y * c, c, c)
      }
    }

    // 2. pixels
    drawPixels(ctx, pixels, palette, c, size)

    // 3. grid lines
    if (showGrid) {
      ctx.strokeStyle = 'rgba(0,0,0,0.06)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 1; i < size; i++) {
        ctx.moveTo(i * c + 0.5, 0)
        ctx.lineTo(i * c + 0.5, size * c)
        ctx.moveTo(0, i * c + 0.5)
        ctx.lineTo(size * c, i * c + 0.5)
      }
      ctx.stroke()
    }
  }, [pixels, palette, showGrid, size, cell])

  const cellFromEvent = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * size)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * size)
    if (x < 0 || x >= size || y < 0 || y >= size) return null
    return { x, y }
  }

  const paintValue = tool === TOOLS.ERASER ? TRANSPARENT : activeSlot

  const handleDown = (e) => {
    const cell = cellFromEvent(e)
    if (!cell) return
    const idx = cell.y * size + cell.x

    if (tool === TOOLS.EYEDROPPER) {
      onPick(pixels[idx])
      return
    }

    onSnapshot()

    if (tool === TOOLS.FILL) {
      onFloodFill(idx, paintValue)
      return
    }

    drawing.current = true
    lastCell.current = cell
    onPaintCell(idx, paintValue)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleMove = (e) => {
    if (!drawing.current) return
    const cell = cellFromEvent(e)
    if (!cell) return
    const prev = lastCell.current
    if (prev && (prev.x !== cell.x || prev.y !== cell.y)) {
      lineCells(prev.x, prev.y, cell.x, cell.y, (x, y) => {
        onPaintCell(y * size + x, paintValue)
      })
    } else if (!prev) {
      onPaintCell(cell.y * size + cell.x, paintValue)
    }
    lastCell.current = cell
  }

  const handleUp = () => {
    drawing.current = false
    lastCell.current = null
  }

  const cursor =
    tool === TOOLS.EYEDROPPER ? 'copy' : tool === TOOLS.FILL ? 'cell' : 'crosshair'

  return (
    <div className="canvas-wrap">
      <canvas
        ref={canvasRef}
        width={size * cell}
        height={size * cell}
        className="pixel-canvas"
        style={{ cursor }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleUp}
      />
    </div>
  )
}
