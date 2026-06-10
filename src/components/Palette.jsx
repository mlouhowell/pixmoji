import { MAX_COLORS, MIN_COLORS } from '../lib/constants.js'

export default function Palette({
  palette,
  activeSlot,
  onSelectSlot,
  onChangeColor,
  onAddColor,
  onRemoveColor,
  onLoadDefault,
}) {
  return (
    <section className="panel palette">
      <div className="panel-head">
        <h2>Palette</h2>
        <div className="palette-head-right">
          <span className="hint">{palette.length} colors</span>
          <button className="palette-load" onClick={onLoadDefault} title="Load the default palette">
            Load
          </button>
        </div>
      </div>

      <div className="swatches">
        {palette.map((hex, i) => (
          <button
            key={i}
            className={`swatch ${activeSlot === i ? 'is-selected' : ''}`}
            style={{ background: hex }}
            onClick={() => onSelectSlot(i)}
            title={`Color ${i + 1} — ${hex}`}
            aria-label={`Select color ${i + 1}`}
          >
            <span className="swatch-num">{i + 1}</span>
          </button>
        ))}

        {palette.length < MAX_COLORS && (
          <button className="swatch swatch-add" onClick={onAddColor} title="Add a color">
            +
          </button>
        )}
      </div>

      <div className="color-editor">
        <label className="color-editor-label">Editing color {activeSlot + 1}</label>
        <div className="color-editor-controls">
          <input
            type="color"
            value={palette[activeSlot]}
            onChange={(e) => onChangeColor(activeSlot, e.target.value)}
            aria-label="Pick hex color"
          />
          <input
            type="text"
            className="hex-input"
            value={palette[activeSlot]}
            spellCheck={false}
            onChange={(e) => {
              const v = e.target.value
              if (/^#[0-9a-fA-F]{0,6}$/.test(v)) onChangeColor(activeSlot, v)
            }}
          />
          <button
            className="color-remove"
            onClick={() => onRemoveColor(activeSlot)}
            disabled={palette.length <= MIN_COLORS}
            title="Remove this color"
          >
            ✕
          </button>
        </div>
      </div>
    </section>
  )
}
