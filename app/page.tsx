'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react'
import Canvas, { type CanvasHandle } from './sections/Canvas'
import Toolbar, { type ToolType } from './sections/Toolbar'
import ConfirmModal from './sections/ConfirmModal'

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white text-[hsl(0,0%,9%)]">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-[hsl(0,0%,45%)] mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-[hsl(0,0%,9%)] text-white rounded-[0.875rem] text-sm">
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const THEME_VARS = {
  '--background': '0 0% 100%',
  '--foreground': '0 0% 9%',
  '--primary': '0 0% 9%',
  '--primary-foreground': '0 0% 98%',
  '--secondary': '0 0% 96%',
  '--muted': '0 0% 94%',
  '--muted-foreground': '0 0% 45%',
  '--border': '0 0% 90%',
  '--destructive': '0 84% 60%',
  '--accent': '0 0% 92%',
  '--radius': '0.875rem',
} as React.CSSProperties

export default function Page() {
  const canvasRef = useRef<CanvasHandle>(null)
  const [activeTool, setActiveTool] = useState<ToolType>('pen')
  const [color, setColor] = useState('#000000')
  const [strokeWidth, setStrokeWidth] = useState(3)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [showClearModal, setShowClearModal] = useState(false)
  const [notification, setNotification] = useState<string | null>(null)

  const showNotify = useCallback((msg: string) => {
    setNotification(msg)
    setTimeout(() => setNotification(null), 2000)
  }, [])

  const handleHistoryChange = useCallback((undo: boolean, redo: boolean) => {
    setCanUndo(undo)
    setCanRedo(redo)
  }, [])

  const handleUndo = useCallback(() => {
    canvasRef.current?.undo()
  }, [])

  const handleRedo = useCallback(() => {
    canvasRef.current?.redo()
  }, [])

  const handleClearAll = useCallback(() => {
    canvasRef.current?.clearAll()
    setShowClearModal(false)
    showNotify('Canvas cleared')
  }, [showNotify])

  const handleExport = useCallback(() => {
    canvasRef.current?.exportPNG()
    showNotify('Exported as PNG')
  }, [showNotify])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault()
        handleRedo()
      } else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault()
        handleUndo()
      } else if (e.key === 'p' || e.key === 'P') {
        setActiveTool('pen')
      } else if (e.key === 'e' || e.key === 'E') {
        setActiveTool('eraser')
      } else if (e.key === 'h' || e.key === 'H') {
        setActiveTool('highlighter')
      } else if (e.key === 't' || e.key === 'T') {
        setActiveTool('text')
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handleUndo, handleRedo])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-white font-sans">
        <Canvas
          ref={canvasRef}
          activeTool={activeTool}
          color={color}
          strokeWidth={strokeWidth}
          onHistoryChange={handleHistoryChange}
        />

        <Toolbar
          activeTool={activeTool}
          setActiveTool={setActiveTool}
          color={color}
          setColor={setColor}
          strokeWidth={strokeWidth}
          setStrokeWidth={setStrokeWidth}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClearAll={() => setShowClearModal(true)}
          onExport={handleExport}
        />

        <ConfirmModal
          open={showClearModal}
          title="Clear Whiteboard"
          message="Are you sure you want to clear the entire whiteboard? This action cannot be undone."
          onConfirm={handleClearAll}
          onCancel={() => setShowClearModal(false)}
        />

        {notification && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-[0.875rem] bg-[hsl(0,0%,9%)] text-white text-sm font-medium shadow-lg">
            {notification}
          </div>
        )}

        <div className="fixed bottom-4 right-4 z-40 text-xs text-[hsl(0,0%,70%)] select-none pointer-events-none space-y-0.5 text-right">
          <p>P - Pen | E - Eraser | H - Highlighter | T - Text</p>
          <p>Ctrl+Z - Undo | Ctrl+Shift+Z - Redo</p>
        </div>
      </div>
    </ErrorBoundary>
  )
}
