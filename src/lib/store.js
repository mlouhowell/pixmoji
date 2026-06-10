import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_GRID,
  DEFAULT_PALETTE,
  MAX_COLORS,
  MIN_COLORS,
  STORAGE_KEY,
  TRANSPARENT,
  emptyPixels,
} from './constants.js'

let idCounter = 0
const newId = () => `e${Date.now().toString(36)}_${(idCounter++).toString(36)}`

function freshEmoji(name = 'untitled', size = DEFAULT_GRID) {
  return { id: newId(), name, size, pixels: emptyPixels(size) }
}

function freshDoc() {
  const first = freshEmoji('emoji 1')
  return { palette: [...DEFAULT_PALETTE], emojis: [first], activeId: first.id }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return freshDoc()
    const data = JSON.parse(raw)
    if (
      !Array.isArray(data.palette) ||
      data.palette.length < MIN_COLORS ||
      data.palette.length > MAX_COLORS ||
      !Array.isArray(data.emojis) ||
      data.emojis.length === 0
    ) {
      return freshDoc()
    }
    // Normalize each emoji: infer size from the pixel array if missing
    // (migrates pre-resize saves), then ensure the array matches size².
    for (const e of data.emojis) {
      if (!e.size) {
        const inferred = Math.round(Math.sqrt(Array.isArray(e.pixels) ? e.pixels.length : 0))
        e.size = inferred >= 8 ? inferred : DEFAULT_GRID
      }
      if (!Array.isArray(e.pixels) || e.pixels.length !== e.size * e.size) {
        e.pixels = emptyPixels(e.size)
      }
    }
    if (!data.emojis.some((e) => e.id === data.activeId)) {
      data.activeId = data.emojis[0].id
    }
    return data
  } catch {
    return freshDoc()
  }
}

/**
 * Central store for the whole emoji set. Holds the shared 5-color palette,
 * the list of emojis (each with its own grid size), and the active selection.
 * Persists to localStorage and keeps an undo/redo history scoped to the
 * active emoji's pixels.
 */
export function useEmojiStore() {
  const [doc, setDoc] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc))
    } catch {
      /* storage full or unavailable — non-fatal */
    }
  }, [doc])

  const active = doc.emojis.find((e) => e.id === doc.activeId) ?? doc.emojis[0]

  const undoStack = useRef([])
  const redoStack = useRef([])
  const [, forceRev] = useState(0)
  const bumpHistoryUi = () => forceRev((n) => n + 1)

  const lastActive = useRef(doc.activeId)
  useEffect(() => {
    if (lastActive.current !== doc.activeId) {
      undoStack.current = []
      redoStack.current = []
      lastActive.current = doc.activeId
      bumpHistoryUi()
    }
  }, [doc.activeId])

  const writePixels = useCallback((id, nextPixels) => {
    setDoc((d) => ({
      ...d,
      emojis: d.emojis.map((e) => (e.id === id ? { ...e, pixels: nextPixels } : e)),
    }))
  }, [])

  const snapshot = useCallback(() => {
    undoStack.current.push(active.pixels.slice())
    if (undoStack.current.length > 100) undoStack.current.shift()
    redoStack.current = []
    bumpHistoryUi()
  }, [active])

  const undo = useCallback(() => {
    if (undoStack.current.length === 0) return
    redoStack.current.push(active.pixels.slice())
    const prev = undoStack.current.pop()
    writePixels(active.id, prev)
    bumpHistoryUi()
  }, [active, writePixels])

  const redo = useCallback(() => {
    if (redoStack.current.length === 0) return
    undoStack.current.push(active.pixels.slice())
    const next = redoStack.current.pop()
    writePixels(active.id, next)
    bumpHistoryUi()
  }, [active, writePixels])

  // --- pixel edits ---

  const paintCell = useCallback(
    (index, value) => {
      const cur = active.pixels
      if (index < 0 || index >= cur.length) return
      if (cur[index] === value) return
      const next = cur.slice()
      next[index] = value
      writePixels(active.id, next)
    },
    [active, writePixels],
  )

  const floodFill = useCallback(
    (index, value) => {
      const cur = active.pixels
      const size = active.size
      const target = cur[index]
      if (target === value) return
      const next = cur.slice()
      const stack = [index]
      while (stack.length) {
        const i = stack.pop()
        if (next[i] !== target) continue
        next[i] = value
        const x = i % size
        const y = (i / size) | 0
        if (x > 0) stack.push(i - 1)
        if (x < size - 1) stack.push(i + 1)
        if (y > 0) stack.push(i - size)
        if (y < size - 1) stack.push(i + size)
      }
      writePixels(active.id, next)
    },
    [active, writePixels],
  )

  const clearActive = useCallback(() => {
    snapshot()
    writePixels(active.id, emptyPixels(active.size))
  }, [active, snapshot, writePixels])

  // --- palette ---

  const setPaletteColor = useCallback((slot, hex) => {
    setDoc((d) => {
      const palette = d.palette.slice()
      palette[slot] = hex
      return { ...d, palette }
    })
  }, [])

  // Replace the entire palette at once (used by "Load" / presets). Clamps any
  // emoji pixel that would point past the new palette to transparent.
  const setPalette = useCallback((colors) => {
    setDoc((d) => {
      const palette = colors.slice(0, MAX_COLORS)
      const emojis = d.emojis.map((e) => ({
        ...e,
        pixels: e.pixels.map((v) => (v >= palette.length ? TRANSPARENT : v)),
      }))
      return { ...d, palette, emojis }
    })
  }, [])

  const addColor = useCallback(() => {
    setDoc((d) => {
      if (d.palette.length >= MAX_COLORS) return d
      return { ...d, palette: [...d.palette, '#9aa0a6'] }
    })
  }, [])

  // Remove a color slot and realign every emoji's pixels: cells using the
  // removed color become transparent; cells above it shift down one index.
  const removeColor = useCallback((slot) => {
    setDoc((d) => {
      if (d.palette.length <= MIN_COLORS) return d
      const palette = d.palette.filter((_, i) => i !== slot)
      const emojis = d.emojis.map((e) => ({
        ...e,
        pixels: e.pixels.map((v) => (v === slot ? TRANSPARENT : v > slot ? v - 1 : v)),
      }))
      return { ...d, palette, emojis }
    })
  }, [])

  // --- set / library management ---

  const selectEmoji = useCallback((id) => {
    setDoc((d) => (d.activeId === id ? d : { ...d, activeId: id }))
  }, [])

  const addEmoji = useCallback(() => {
    setDoc((d) => {
      const e = freshEmoji(`emoji ${d.emojis.length + 1}`)
      return { ...d, emojis: [...d.emojis, e], activeId: e.id }
    })
  }, [])

  const addEmojiFromPixels = useCallback((name, size, pixels) => {
    setDoc((d) => {
      const e = { id: newId(), name: name || `emoji ${d.emojis.length + 1}`, size, pixels }
      return { ...d, emojis: [...d.emojis, e], activeId: e.id }
    })
  }, [])

  const duplicateEmoji = useCallback((id) => {
    setDoc((d) => {
      const src = d.emojis.find((e) => e.id === id)
      if (!src) return d
      const copy = {
        id: newId(),
        name: `${src.name} copy`,
        size: src.size,
        pixels: src.pixels.slice(),
      }
      const idx = d.emojis.findIndex((e) => e.id === id)
      const emojis = d.emojis.slice()
      emojis.splice(idx + 1, 0, copy)
      return { ...d, emojis, activeId: copy.id }
    })
  }, [])

  const deleteEmoji = useCallback((id) => {
    setDoc((d) => {
      if (d.emojis.length === 1) {
        const only = freshEmoji('emoji 1')
        return { ...d, emojis: [only], activeId: only.id }
      }
      const idx = d.emojis.findIndex((e) => e.id === id)
      const emojis = d.emojis.filter((e) => e.id !== id)
      const activeId =
        d.activeId === id ? emojis[Math.max(0, idx - 1)].id : d.activeId
      return { ...d, emojis, activeId }
    })
  }, [])

  const renameEmoji = useCallback((id, name) => {
    setDoc((d) => ({
      ...d,
      emojis: d.emojis.map((e) => (e.id === id ? { ...e, name } : e)),
    }))
  }, [])

  return {
    doc,
    active,
    palette: doc.palette,
    paintCell,
    floodFill,
    snapshot,
    clearActive,
    undo,
    redo,
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
    setPaletteColor,
    setPalette,
    addColor,
    removeColor,
    selectEmoji,
    addEmoji,
    addEmojiFromPixels,
    duplicateEmoji,
    deleteEmoji,
    renameEmoji,
  }
}
