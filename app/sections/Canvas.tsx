'use client'

import React, { useRef, useEffect, useCallback, useState, forwardRef, useImperativeHandle } from 'react'
import type { ToolType } from './Toolbar'

export interface StrokePoint {
  x: number
  y: number
  pressure?: number
}

export interface DrawAction {
  type: 'freehand' | 'shape' | 'text'
  tool: ToolType
  points: StrokePoint[]
  color: string
  width: number
  text?: string
  shapeData?: { startX: number; startY: number; endX: number; endY: number }
  fontSize?: number
}

export interface CanvasHandle {
  exportPNG: () => void
  clearAll: () => void
  undo: () => void
  redo: () => void
  getHistoryLength: () => number
  getRedoLength: () => number
}

interface CanvasProps {
  activeTool: ToolType
  color: string
  strokeWidth: number
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(function Canvas(
  { activeTool, color, strokeWidth, onHistoryChange },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const historyRef = useRef<DrawAction[]>([])
  const redoRef = useRef<DrawAction[]>([])
  const isDrawingRef = useRef(false)
  const currentPointsRef = useRef<StrokePoint[]>([])
  const startPointRef = useRef<{ x: number; y: number } | null>(null)
  const [textInput, setTextInput] = useState<{ x: number; y: number; visible: boolean }>({ x: 0, y: 0, visible: false })
  const [textValue, setTextValue] = useState('')
  const textInputRef = useRef<HTMLInputElement>(null)

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return null
    return canvas.getContext('2d')
  }, [])

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = getCtx()
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    for (const action of historyRef.current) {
      drawAction(ctx, action)
    }
  }, [getCtx])

  function drawAction(ctx: CanvasRenderingContext2D, action: DrawAction) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (action.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = 'rgba(0,0,0,1)'
      ctx.lineWidth = action.width * 3
    } else if (action.tool === 'highlighter') {
      ctx.globalAlpha = 0.3
      ctx.strokeStyle = action.color
      ctx.lineWidth = action.width * 3
    } else {
      ctx.strokeStyle = action.color
      ctx.lineWidth = action.width
    }

    if (action.type === 'freehand') {
      if (action.points.length < 2) { ctx.restore(); return }
      ctx.beginPath()
      ctx.moveTo(action.points[0].x, action.points[0].y)
      for (let i = 1; i < action.points.length; i++) {
        const p = action.points[i]
        const prev = action.points[i - 1]
        const mx = (prev.x + p.x) / 2
        const my = (prev.y + p.y) / 2
        ctx.quadraticCurveTo(prev.x, prev.y, mx, my)
      }
      ctx.stroke()
    } else if (action.type === 'shape' && action.shapeData) {
      const s = action.shapeData
      ctx.beginPath()
      if (action.tool === 'line') {
        ctx.moveTo(s.startX, s.startY)
        ctx.lineTo(s.endX, s.endY)
        ctx.stroke()
      } else if (action.tool === 'rectangle') {
        ctx.strokeRect(s.startX, s.startY, s.endX - s.startX, s.endY - s.startY)
      } else if (action.tool === 'circle') {
        const rx = Math.abs(s.endX - s.startX) / 2
        const ry = Math.abs(s.endY - s.startY) / 2
        const cx = s.startX + (s.endX - s.startX) / 2
        const cy = s.startY + (s.endY - s.startY) / 2
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
    } else if (action.type === 'text' && action.text && action.points[0]) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.fillStyle = action.color
      ctx.font = `${action.fontSize ?? 16}px Inter, system-ui, sans-serif`
      ctx.fillText(action.text, action.points[0].x, action.points[0].y)
    }

    ctx.restore()
  }

  const notifyHistory = useCallback(() => {
    onHistoryChange(historyRef.current.length > 0, redoRef.current.length > 0)
  }, [onHistoryChange])

  const pushAction = useCallback((action: DrawAction) => {
    historyRef.current.push(action)
    redoRef.current = []
    notifyHistory()
  }, [notifyHistory])

  // Resize handler
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      canvas.width = window.innerWidth * dpr
      canvas.height = window.innerHeight * dpr
      canvas.style.width = window.innerWidth + 'px'
      canvas.style.height = window.innerHeight + 'px'
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.scale(dpr, dpr)
      }
      redrawAll()
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [redrawAll])

  const getPos = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0, pressure: 0.5 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure || 0.5,
    }
  }, [])

  const isShapeTool = activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle'

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'text') return
    e.preventDefault()
    const pos = getPos(e)
    isDrawingRef.current = true
    currentPointsRef.current = [pos]
    if (isShapeTool) {
      startPointRef.current = { x: pos.x, y: pos.y }
    } else {
      const ctx = getCtx()
      if (ctx) {
        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        if (activeTool === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out'
          ctx.strokeStyle = 'rgba(0,0,0,1)'
          ctx.lineWidth = strokeWidth * 3
        } else if (activeTool === 'highlighter') {
          ctx.globalAlpha = 0.3
          ctx.strokeStyle = color
          ctx.lineWidth = strokeWidth * 3
        } else {
          ctx.strokeStyle = color
          ctx.lineWidth = strokeWidth * (pos.pressure ? pos.pressure * 2 : 1)
        }
        ctx.beginPath()
        ctx.moveTo(pos.x, pos.y)
        ctx.restore()
      }
    }
    ;(e.target as HTMLCanvasElement).setPointerCapture(e.pointerId)
  }, [activeTool, color, strokeWidth, getCtx, getPos, isShapeTool])

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return
    e.preventDefault()
    const pos = getPos(e)

    if (isShapeTool && startPointRef.current) {
      redrawAll()
      const ctx = getCtx()
      if (!ctx) return
      ctx.save()
      ctx.strokeStyle = color
      ctx.lineWidth = strokeWidth
      ctx.lineCap = 'round'
      ctx.setLineDash([5, 5])
      const s = startPointRef.current
      if (activeTool === 'line') {
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(pos.x, pos.y)
        ctx.stroke()
      } else if (activeTool === 'rectangle') {
        ctx.strokeRect(s.x, s.y, pos.x - s.x, pos.y - s.y)
      } else if (activeTool === 'circle') {
        const rx = Math.abs(pos.x - s.x) / 2
        const ry = Math.abs(pos.y - s.y) / 2
        const cx = s.x + (pos.x - s.x) / 2
        const cy = s.y + (pos.y - s.y) / 2
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.restore()
    } else {
      currentPointsRef.current.push(pos)
      const ctx = getCtx()
      if (!ctx) return
      const pts = currentPointsRef.current
      if (pts.length < 2) return
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (activeTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out'
        ctx.strokeStyle = 'rgba(0,0,0,1)'
        ctx.lineWidth = strokeWidth * 3
      } else if (activeTool === 'highlighter') {
        ctx.globalAlpha = 0.3
        ctx.strokeStyle = color
        ctx.lineWidth = strokeWidth * 3
      } else {
        ctx.strokeStyle = color
        ctx.lineWidth = strokeWidth * (pos.pressure ? pos.pressure * 2 : 1)
      }
      const prev = pts[pts.length - 2]
      const curr = pts[pts.length - 1]
      ctx.beginPath()
      ctx.moveTo(prev.x, prev.y)
      ctx.lineTo(curr.x, curr.y)
      ctx.stroke()
      ctx.restore()
    }
  }, [activeTool, color, strokeWidth, getCtx, getPos, isShapeTool, redrawAll])

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return
    isDrawingRef.current = false
    const pos = getPos(e)

    if (isShapeTool && startPointRef.current) {
      const s = startPointRef.current
      const action: DrawAction = {
        type: 'shape',
        tool: activeTool,
        points: [{ x: s.x, y: s.y }, pos],
        color,
        width: strokeWidth,
        shapeData: { startX: s.x, startY: s.y, endX: pos.x, endY: pos.y },
      }
      pushAction(action)
      startPointRef.current = null
      redrawAll()
    } else {
      const action: DrawAction = {
        type: 'freehand',
        tool: activeTool,
        points: [...currentPointsRef.current],
        color,
        width: strokeWidth,
      }
      pushAction(action)
    }
    currentPointsRef.current = []
  }, [activeTool, color, strokeWidth, isShapeTool, pushAction, getPos, redrawAll])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTool !== 'text') return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setTextInput({ x, y, visible: true })
    setTextValue('')
    setTimeout(() => textInputRef.current?.focus(), 50)
  }, [activeTool])

  const commitText = useCallback(() => {
    if (!textValue.trim()) {
      setTextInput(prev => ({ ...prev, visible: false }))
      return
    }
    const action: DrawAction = {
      type: 'text',
      tool: 'text',
      points: [{ x: textInput.x, y: textInput.y }],
      color,
      width: strokeWidth,
      text: textValue,
      fontSize: Math.max(16, strokeWidth * 4),
    }
    pushAction(action)
    redrawAll()
    setTextInput(prev => ({ ...prev, visible: false }))
    setTextValue('')
  }, [textValue, textInput, color, strokeWidth, pushAction, redrawAll])

  useImperativeHandle(ref, () => ({
    exportPNG: () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const link = document.createElement('a')
      link.download = 'whiteboard.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    },
    clearAll: () => {
      historyRef.current = []
      redoRef.current = []
      notifyHistory()
      redrawAll()
    },
    undo: () => {
      if (historyRef.current.length === 0) return
      const action = historyRef.current.pop()!
      redoRef.current.push(action)
      notifyHistory()
      redrawAll()
    },
    redo: () => {
      if (redoRef.current.length === 0) return
      const action = redoRef.current.pop()!
      historyRef.current.push(action)
      notifyHistory()
      redrawAll()
    },
    getHistoryLength: () => historyRef.current.length,
    getRedoLength: () => redoRef.current.length,
  }), [notifyHistory, redrawAll])

  const cursorStyle = activeTool === 'eraser' ? 'cell' : activeTool === 'text' ? 'text' : 'crosshair'

  return (
    <div className="fixed inset-0">
      <canvas
        ref={canvasRef}
        className="block touch-none"
        style={{ cursor: cursorStyle }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleCanvasClick}
      />
      {textInput.visible && (
        <input
          ref={textInputRef}
          type="text"
          value={textValue}
          onChange={(e) => setTextValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') commitText() }}
          onBlur={commitText}
          className="fixed z-[60] bg-transparent border-b-2 border-[hsl(0,0%,9%)] outline-none font-sans text-[hsl(0,0%,9%)] px-1"
          style={{
            left: textInput.x,
            top: textInput.y - 10,
            fontSize: Math.max(16, strokeWidth * 4),
            color: color,
            borderColor: color,
          }}
          placeholder="Type here..."
        />
      )}
    </div>
  )
})

export default Canvas
