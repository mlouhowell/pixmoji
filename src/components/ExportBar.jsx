import { useState } from 'react'
import { copyPNG, downloadPNG, downloadSVG } from '../lib/render.js'

export default function ExportBar({ emoji, palette }) {
  const [copied, setCopied] = useState(false)

  // Export at a consistent ~1024px regardless of the emoji's grid size.
  const scale = Math.max(1, Math.round(1024 / emoji.size))
  const px = emoji.size * scale

  const handleCopy = async () => {
    const ok = await copyPNG(emoji, palette, scale)
    setCopied(ok ? 'copied!' : 'copy failed')
    setTimeout(() => setCopied(false), 1400)
  }

  return (
    <section className="panel export">
      <div className="panel-head">
        <h2>Export</h2>
        <span className="hint">{px}×{px}px · transparent</span>
      </div>

      <div className="export-actions">
        <button className="btn btn-primary" onClick={() => downloadPNG(emoji, palette, scale)}>
          PNG
        </button>
        <button className="btn" onClick={() => downloadSVG(emoji, palette)}>
          SVG
        </button>
        <button className="btn" onClick={handleCopy}>
          {copied || 'Copy'}
        </button>
      </div>
    </section>
  )
}
