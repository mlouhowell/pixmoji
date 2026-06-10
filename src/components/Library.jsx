import { pixelsToDataURL } from '../lib/render.js'

function Thumb({ emoji, palette, active, onSelect, onDuplicate, onDelete, onRename }) {
  return (
    <div className={`lib-item ${active ? 'is-active' : ''}`}>
      <button
        className="lib-thumb"
        onClick={() => onSelect(emoji.id)}
        title={emoji.name}
      >
        <img
          src={pixelsToDataURL(emoji.pixels, palette, Math.max(2, Math.round(128 / emoji.size)), emoji.size)}
          alt={emoji.name}
          width={64}
          height={64}
        />
        <span className="lib-size">{emoji.size}×{emoji.size}</span>
      </button>

      {active ? (
        <input
          className="lib-name-input"
          value={emoji.name}
          spellCheck={false}
          onChange={(e) => onRename(emoji.id, e.target.value)}
          aria-label="Emoji name"
        />
      ) : (
        <span className="lib-name">{emoji.name}</span>
      )}

      <div className="lib-actions">
        <button onClick={() => onDuplicate(emoji.id)} title="Duplicate">⧉</button>
        <button onClick={() => onDelete(emoji.id)} title="Delete">✕</button>
      </div>
    </div>
  )
}

export default function Library({
  emojis,
  palette,
  activeId,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onRename,
}) {
  return (
    <aside className="panel library">
      <div className="panel-head">
        <h2>Set</h2>
        <span className="hint">{emojis.length} emoji{emojis.length === 1 ? '' : 's'}</span>
      </div>

      <div className="lib-grid">
        {emojis.map((e) => (
          <Thumb
            key={e.id}
            emoji={e}
            palette={palette}
            active={e.id === activeId}
            onSelect={onSelect}
            onDuplicate={onDuplicate}
            onDelete={onDelete}
            onRename={onRename}
          />
        ))}

        <button className="lib-add" onClick={onAdd} title="New emoji">
          <span>+</span>
          <small>new</small>
        </button>
      </div>
    </aside>
  )
}
