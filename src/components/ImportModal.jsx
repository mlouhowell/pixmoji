import { useEffect, useRef, useState } from 'react'
import { GRID_SIZES } from '../lib/constants.js'
import { imageToPixels, loadImage } from '../lib/importImage.js'
import { pixelsToDataURL } from '../lib/render.js'

export default function ImportModal({ palette, onAdd, onClose }) {
  const [img, setImg] = useState(null)
  const [srcUrl, setSrcUrl] = useState(null)
  const [name, setName] = useState('')
  const [size, setSize] = useState(64)
  const [removeBg, setRemoveBg] = useState(true)
  const [blackOutline, setBlackOutline] = useState(true)
  const [outlineLevel, setOutlineLevel] = useState(82)
  const [pixels, setPixels] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInput = useRef(null)

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    const url = URL.createObjectURL(file)
    const loaded = await loadImage(url)
    setSrcUrl(url)
    setImg(loaded)
    setName(file.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'imported')
  }

  // Re-quantize whenever the image or options change.
  useEffect(() => {
    if (!img) return
    setPixels(
      imageToPixels(img, palette, {
        size,
        removeBackground: removeBg,
        blackOutline,
        outlineLevel,
      }),
    )
  }, [img, palette, size, removeBg, blackOutline, outlineLevel])

  const previewScale = Math.max(2, Math.round(176 / size))
  const result = pixels ? pixelsToDataURL(pixels, palette, previewScale, size) : null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Image → emoji</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {!img ? (
          <div
            className={`drop-zone ${dragOver ? 'is-over' : ''}`}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              handleFile(e.dataTransfer.files[0])
            }}
          >
            <p className="drop-big">Drop an image</p>
            <p className="drop-sub">or click to choose · PNG, JPG, anything</p>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleFile(e.target.files[0])}
            />
          </div>
        ) : (
          <>
            <div className="import-previews">
              <figure>
                <img className="import-src" src={srcUrl} alt="source" />
                <figcaption>source</figcaption>
              </figure>
              <span className="import-arrow">→</span>
              <figure>
                <img className="import-result" src={result} alt="result" />
                <figcaption>{size}×{size} · your {palette.length} colors</figcaption>
              </figure>
            </div>

            <div className="import-controls">
              <div className="import-row">
                <span>Canvas</span>
                <div className="size-picker">
                  {GRID_SIZES.map((s) => (
                    <button
                      key={s}
                      className={`size-btn ${size === s ? 'is-active' : ''}`}
                      onClick={() => setSize(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <label className="import-row">
                <input
                  type="checkbox"
                  checked={removeBg}
                  onChange={(e) => setRemoveBg(e.target.checked)}
                />
                Remove background
              </label>
              <label className="import-row">
                <input
                  type="checkbox"
                  checked={blackOutline}
                  onChange={(e) => setBlackOutline(e.target.checked)}
                />
                Black outline · color fills only
              </label>
              {blackOutline && (
                <label className="import-row">
                  <span>Outline</span>
                  <input
                    type="range"
                    min="20"
                    max="160"
                    value={outlineLevel}
                    onChange={(e) => setOutlineLevel(Number(e.target.value))}
                  />
                  <span className="import-num">{outlineLevel}</span>
                </label>
              )}
              <label className="import-row">
                <span>Name</span>
                <input
                  type="text"
                  className="import-name"
                  value={name}
                  spellCheck={false}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button
                className="btn"
                onClick={() => {
                  setImg(null)
                  setSrcUrl(null)
                  setPixels(null)
                }}
              >
                Choose another
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  onAdd(name, size, pixels)
                  onClose()
                }}
              >
                Add to set
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
