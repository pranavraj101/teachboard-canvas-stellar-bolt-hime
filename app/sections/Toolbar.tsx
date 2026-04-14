'use client'

import React, { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip'
import {
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineArrowUturnLeft,
  HiOutlineArrowUturnRight,
  HiOutlineArrowDownTray,
} from 'react-icons/hi2'
import {
  TbHighlight,
  TbEraser,
  TbTypography,
  TbLine,
  TbRectangle,
  TbCircle,
} from 'react-icons/tb'

export type ToolType = 'pen' | 'highlighter' | 'eraser' | 'text' | 'line' | 'rectangle' | 'circle'

const PRESET_COLORS = [
  { name: 'Black', value: '#000000' },
  { name: 'Red', value: '#DC2626' },
  { name: 'Blue', value: '#2563EB' },
  { name: 'Green', value: '#16A34A' },
  { name: 'Orange', value: '#EA580C' },
  { name: 'Purple', value: '#9333EA' },
  { name: 'White', value: '#FFFFFF' },
  { name: 'Yellow', value: '#EAB308' },
]

interface ToolbarProps {
  activeTool: ToolType
  setActiveTool: (tool: ToolType) => void
  color: string
  setColor: (color: string) => void
  strokeWidth: number
  setStrokeWidth: (w: number) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onClearAll: () => void
  onExport: () => void
}

function ToolBtn({
  active,
  onClick,
  icon,
  label,
  shortcut,
}: {
  active?: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  shortcut?: string
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={onClick}
            className={`flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-150 ${active ? 'bg-[hsl(0,0%,9%)] text-white shadow-sm' : 'text-[hsl(0,0%,9%)] hover:bg-[hsl(0,0%,94%)]'}`}
          >
            {icon}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          <p>{label}{shortcut ? ` (${shortcut})` : ''}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export default function Toolbar({
  activeTool,
  setActiveTool,
  color,
  setColor,
  strokeWidth,
  setStrokeWidth,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearAll,
  onExport,
}: ToolbarProps) {
  const [customColor, setCustomColor] = useState(color)

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 px-3 py-2 rounded-[0.875rem] bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md">
      {/* Drawing Tools */}
      <ToolBtn active={activeTool === 'pen'} onClick={() => setActiveTool('pen')} icon={<HiOutlinePencil size={18} />} label="Pen" shortcut="P" />
      <ToolBtn active={activeTool === 'highlighter'} onClick={() => setActiveTool('highlighter')} icon={<TbHighlight size={18} />} label="Highlighter" shortcut="H" />
      <ToolBtn active={activeTool === 'eraser'} onClick={() => setActiveTool('eraser')} icon={<TbEraser size={18} />} label="Eraser" shortcut="E" />
      <ToolBtn active={activeTool === 'text'} onClick={() => setActiveTool('text')} icon={<TbTypography size={18} />} label="Text" shortcut="T" />

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Shape Tools */}
      <ToolBtn active={activeTool === 'line'} onClick={() => setActiveTool('line')} icon={<TbLine size={18} />} label="Line" />
      <ToolBtn active={activeTool === 'rectangle'} onClick={() => setActiveTool('rectangle')} icon={<TbRectangle size={18} />} label="Rectangle" />
      <ToolBtn active={activeTool === 'circle'} onClick={() => setActiveTool('circle')} icon={<TbCircle size={18} />} label="Circle" />

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Color Picker */}
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[hsl(0,0%,94%)] transition-colors">
            <div className="w-5 h-5 rounded-full border-2 border-[hsl(0,0%,80%)]" style={{ backgroundColor: color }} />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-3 rounded-[0.875rem]" side="bottom" align="center">
          <div className="flex flex-col gap-3">
            <p className="text-xs font-medium text-[hsl(0,0%,45%)]">Color</p>
            <div className="flex gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setColor(c.value)}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${color === c.value ? 'ring-2 ring-[hsl(0,0%,9%)] ring-offset-2 border-transparent' : 'border-[hsl(0,0%,85%)]'}`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[hsl(0,0%,45%)]">Custom:</label>
              <input
                type="color"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value)
                  setColor(e.target.value)
                }}
                className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Stroke Width */}
      <Popover>
        <PopoverTrigger asChild>
          <button className="flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[hsl(0,0%,94%)] transition-colors">
            <div className="flex items-center justify-center w-5 h-5">
              <div className="rounded-full bg-[hsl(0,0%,9%)]" style={{ width: Math.min(strokeWidth * 2, 18), height: Math.min(strokeWidth * 2, 18) }} />
            </div>
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-48 p-3 rounded-[0.875rem]" side="bottom" align="center">
          <p className="text-xs font-medium text-[hsl(0,0%,45%)] mb-3">Stroke Width: {strokeWidth}px</p>
          <Slider
            value={[strokeWidth]}
            onValueChange={(v) => setStrokeWidth(v[0])}
            min={1}
            max={20}
            step={1}
            className="w-full"
          />
          <div className="mt-3 flex justify-center">
            <svg width="100" height="24">
              <line x1="10" y1="12" x2="90" y2="12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
            </svg>
          </div>
        </PopoverContent>
      </Popover>

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Undo / Redo */}
      <ToolBtn onClick={onUndo} icon={<HiOutlineArrowUturnLeft size={18} className={canUndo ? '' : 'opacity-30'} />} label="Undo" shortcut="Ctrl+Z" />
      <ToolBtn onClick={onRedo} icon={<HiOutlineArrowUturnRight size={18} className={canRedo ? '' : 'opacity-30'} />} label="Redo" shortcut="Ctrl+Shift+Z" />

      <Separator orientation="vertical" className="h-6 mx-1" />

      {/* Board Controls */}
      <ToolBtn onClick={onClearAll} icon={<HiOutlineTrash size={18} />} label="Clear All" />
      <ToolBtn onClick={onExport} icon={<HiOutlineArrowDownTray size={18} />} label="Export as PNG" />
    </div>
  )
}
