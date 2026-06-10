import { TOOLS } from '../lib/constants.js'

const Icon = ({ d, children }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    {d ? <path d={d} /> : children}
  </svg>
)

const TOOL_BTNS = [
  { id: TOOLS.PENCIL, label: 'Pencil', key: 'B', d: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z' },
  { id: TOOLS.ERASER, label: 'Eraser', key: 'E', d: 'M16.24 3.56l4.2 4.2a1.5 1.5 0 0 1 0 2.12l-8.49 8.49H7.71l-3.95-3.95a1.5 1.5 0 0 1 0-2.12l8.49-8.49a1.5 1.5 0 0 1 2.12 0zM6 19h14v2H4l2-2z' },
  { id: TOOLS.FILL, label: 'Fill', key: 'G', d: 'M16.56 8.94L7.62 0 6.21 1.41l2.38 2.38-5.15 5.15a1.49 1.49 0 0 0 0 2.12l5.5 5.5a1.5 1.5 0 0 0 2.12 0l5.5-5.5a1.49 1.49 0 0 0 0-2.12zM5.21 10L10 5.21 14.79 10H5.21zM19 11.5s-2 2.17-2 3.5a2 2 0 1 0 4 0c0-1.33-2-3.5-2-3.5z' },
  { id: TOOLS.EYEDROPPER, label: 'Pick', key: 'I', d: 'M20.71 5.63l-2.34-2.34a1 1 0 0 0-1.41 0l-3.12 3.12-1.93-1.91-1.41 1.41 1.42 1.42L3 16.25V21h4.75l8.92-8.92 1.42 1.42 1.41-1.41-1.92-1.92 3.12-3.12a1 1 0 0 0 0-1.42zM6.92 19L5 17.08l8.06-8.06 1.92 1.92L6.92 19z' },
]

function Btn({ active, onClick, title, disabled, children }) {
  return (
    <button
      className={`tool-btn ${active ? 'is-active' : ''}`}
      onClick={onClick}
      title={title}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export default function Toolbar({
  tool,
  onTool,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onClear,
  showGrid,
  onToggleGrid,
}) {
  return (
    <section className="panel toolbar">
      <div className="tool-group">
        {TOOL_BTNS.map((t) => (
          <Btn
            key={t.id}
            active={tool === t.id}
            onClick={() => onTool(t.id)}
            title={`${t.label} (${t.key})`}
          >
            <Icon d={t.d} />
          </Btn>
        ))}
      </div>

      <div className="tool-divider" />

      <div className="tool-group">
        <Btn onClick={onUndo} disabled={!canUndo} title="Undo (⌘Z)">
          <Icon d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62A7.45 7.45 0 0 1 12.5 11c2.71 0 5.07 1.51 6.32 3.74l1.97-.94A9.98 9.98 0 0 0 12.5 8z" />
        </Btn>
        <Btn onClick={onRedo} disabled={!canRedo} title="Redo (⌘⇧Z)">
          <Icon d="M11.5 8c2.65 0 5.05.99 6.9 2.6L22 7v9h-9l3.62-3.62A7.45 7.45 0 0 0 11.5 11c-2.71 0-5.07 1.51-6.32 3.74l-1.97-.94A9.98 9.98 0 0 1 11.5 8z" />
        </Btn>
        <Btn onClick={onClear} title="Clear canvas">
          <Icon d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
        </Btn>
      </div>

      <div className="tool-divider" />

      <Btn active={showGrid} onClick={onToggleGrid} title="Toggle grid lines">
        <Icon>
          <path d="M3 3h18v18H3V3zm6 0v18M15 3v18M3 9h18M3 15h18" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </Icon>
      </Btn>
    </section>
  )
}
