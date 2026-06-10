import { useEffect, useState } from 'react'
import Canvas from './components/Canvas.jsx'
import Palette from './components/Palette.jsx'
import Toolbar from './components/Toolbar.jsx'
import Library from './components/Library.jsx'
import ExportBar from './components/ExportBar.jsx'
import ImportModal from './components/ImportModal.jsx'
import Footer from './components/Footer.jsx'
import { DEFAULT_PALETTE, TOOLS, TRANSPARENT } from './lib/constants.js'
import { useEmojiStore } from './lib/store.js'

export default function App() {
  const store = useEmojiStore()
  const [tool, setTool] = useState(TOOLS.PENCIL)
  const [activeSlot, setActiveSlot] = useState(0)
  const [showGrid, setShowGrid] = useState(true)
  const [importing, setImporting] = useState(false)

  // Selecting an ink color implies you want to draw with it.
  const selectSlot = (i) => {
    setActiveSlot(i)
    if (tool === TOOLS.ERASER || tool === TOOLS.EYEDROPPER) setTool(TOOLS.PENCIL)
  }

  // Keep the active slot valid when colors are removed.
  useEffect(() => {
    if (activeSlot > store.palette.length - 1) setActiveSlot(store.palette.length - 1)
  }, [store.palette.length, activeSlot])

  const handleAddColor = () => {
    const newIndex = store.palette.length
    store.addColor()
    selectSlot(newIndex)
  }

  // Eyedropper result: transparent → eraser, otherwise pick that ink + pencil.
  const handlePick = (value) => {
    if (value === TRANSPARENT) {
      setTool(TOOLS.ERASER)
    } else {
      setActiveSlot(value)
      setTool(TOOLS.PENCIL)
    }
  }

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e) => {
      const typing = ['INPUT', 'TEXTAREA'].includes(e.target.tagName)
      if (typing) return
      const meta = e.metaKey || e.ctrlKey
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? store.redo() : store.undo()
        return
      }
      switch (e.key.toLowerCase()) {
        case 'b': setTool(TOOLS.PENCIL); break
        case 'e': setTool(TOOLS.ERASER); break
        case 'g': setTool(TOOLS.FILL); break
        case 'i': setTool(TOOLS.EYEDROPPER); break
        default:
          if (/^[1-9]$/.test(e.key) && Number(e.key) - 1 < store.palette.length) {
            selectSlot(Number(e.key) - 1)
          }
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store, tool])

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="logo">pixmoji</h1>
        <p className="tagline">25×25 pixel emoji maker · 5-color set palette</p>
        <button className="header-import" onClick={() => setImporting(true)}>
          + from image
        </button>
      </header>

      <main className="layout">
        <div className="col col-left">
          <Library
            emojis={store.doc.emojis}
            palette={store.palette}
            activeId={store.doc.activeId}
            onSelect={store.selectEmoji}
            onAdd={store.addEmoji}
            onDuplicate={store.duplicateEmoji}
            onDelete={store.deleteEmoji}
            onRename={store.renameEmoji}
          />
        </div>

        <div className="col col-center">
          <Toolbar
            tool={tool}
            onTool={setTool}
            onUndo={store.undo}
            onRedo={store.redo}
            canUndo={store.canUndo}
            canRedo={store.canRedo}
            onClear={store.clearActive}
            showGrid={showGrid}
            onToggleGrid={() => setShowGrid((v) => !v)}
          />
          <Canvas
            pixels={store.active.pixels}
            size={store.active.size}
            palette={store.palette}
            tool={tool}
            activeSlot={activeSlot}
            showGrid={showGrid}
            onSnapshot={store.snapshot}
            onPaintCell={store.paintCell}
            onFloodFill={store.floodFill}
            onPick={handlePick}
          />
        </div>

        <div className="col col-right">
          <Palette
            palette={store.palette}
            activeSlot={activeSlot}
            tool={tool}
            onSelectSlot={selectSlot}
            onSelectEraser={() => setTool(TOOLS.ERASER)}
            onChangeColor={store.setPaletteColor}
            onAddColor={handleAddColor}
            onRemoveColor={store.removeColor}
            onLoadDefault={() => store.setPalette(DEFAULT_PALETTE)}
          />
          <ExportBar emoji={store.active} palette={store.palette} />
        </div>
      </main>

      {importing && (
        <ImportModal
          palette={store.palette}
          onAdd={store.addEmojiFromPixels}
          onClose={() => setImporting(false)}
        />
      )}

      <Footer />
    </div>
  )
}
