"use client"

import { useRef, useState, useCallback, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Slider } from '@/components/ui/slider'
import {
  MousePointer2,
  Pencil,
  Highlighter,
  Eraser,
  Type,
  StickyNote,
  PanelBottomClose,
  PanelBottom,
  GripVertical,
} from 'lucide-react'
import type { Tool } from '@/lib/types'

const COLORS = [
  '#1a1a2e',
  '#e53935',
  '#1e88e5',
  '#43a047',
  '#fb8c00',
  '#8e24aa',
]

const HIGHLIGHT_COLORS = [
  '#ffeb3b',
  '#00ff7f',
  '#ff69b4',
  '#00bfff',
  '#ff6b6b',
  '#a78bfa',
]

const STICKY_COLORS = [
  '#fef08a',
  '#bbf7d0',
  '#fecaca',
  '#bfdbfe',
  '#f5d0fe',
  '#fed7aa',
]

interface ToolButtonProps {
  tool: Tool
  icon: React.ReactNode
  label: string
  currentTool: Tool
  onClick: () => void
}

function ToolButton({ tool, icon, label, currentTool, onClick }: ToolButtonProps) {
  return (
    <Button
      variant={currentTool === tool ? 'default' : 'ghost'}
      size="icon"
      onClick={onClick}
      title={label}
      className="h-10 w-10"
    >
      {icon}
    </Button>
  )
}

export function DraggableToolbar() {
  const toolbarRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  
  const {
    currentTool,
    setCurrentTool,
    toolSettings,
    updateToolSettings,
    isToolbarMinimized,
    setToolbarMinimized,
    toolbarPosition,
    setToolbarPosition,
  } = useAppStore()
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      setIsDragging(true)
      setDragOffset({
        x: e.clientX - toolbarPosition.x,
        y: e.clientY - toolbarPosition.y,
      })
    }
  }, [toolbarPosition])
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - dragOffset.x))
      const newY = Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dragOffset.y))
      setToolbarPosition({ x: newX, y: newY })
    }
  }, [isDragging, dragOffset, setToolbarPosition])
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])
  
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])
  
  return (
    <div
      ref={toolbarRef}
      className="fixed z-50 flex flex-col gap-1 rounded-xl bg-[var(--toolbar-bg)] p-2 shadow-xl backdrop-blur-md border border-border"
      style={{
        left: toolbarPosition.x,
        top: toolbarPosition.y,
        cursor: isDragging ? 'grabbing' : 'default',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Drag handle */}
      <div 
        data-drag-handle
        className="flex cursor-grab items-center justify-center pb-1 border-b border-border mb-1"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      
      {/* Minimize button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setToolbarMinimized(!isToolbarMinimized)}
        className="h-8 w-8"
        title={isToolbarMinimized ? 'Expandir' : 'Minimizar'}
      >
        {isToolbarMinimized ? (
          <PanelBottom className="h-4 w-4" />
        ) : (
          <PanelBottomClose className="h-4 w-4" />
        )}
      </Button>
      
      {!isToolbarMinimized && (
        <>
          {/* Selection tool */}
          <div className="flex flex-col gap-1 border-b border-border pb-2 mb-2">
            <ToolButton
              tool="select"
              icon={<MousePointer2 className="h-5 w-5" />}
              label="Selecionar / Mover"
              currentTool={currentTool}
              onClick={() => setCurrentTool('select')}
            />
          </div>
          
          {/* Drawing tools */}
          <div className="flex flex-col gap-1 border-b border-border pb-2 mb-2">
            {/* Pen with settings */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={currentTool === 'pen' ? 'default' : 'ghost'}
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => setCurrentTool('pen')}
                  title="Caneta"
                >
                  <Pencil className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent side="right" className="w-64">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Cor</p>
                    <div className="flex flex-wrap gap-2">
                      {COLORS.map(color => (
                        <button
                          key={color}
                          className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110"
                          style={{ 
                            backgroundColor: color,
                            borderColor: toolSettings.penColor === color ? 'var(--primary)' : 'transparent',
                          }}
                          onClick={() => updateToolSettings({ penColor: color })}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Tamanho: {toolSettings.penSize}px</p>
                    <Slider
                      value={[toolSettings.penSize]}
                      onValueChange={([value]) => updateToolSettings({ penSize: value })}
                      min={1}
                      max={20}
                      step={1}
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            
            {/* Highlighter with settings */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={currentTool === 'highlighter' ? 'default' : 'ghost'}
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => setCurrentTool('highlighter')}
                  title="Marca-texto"
                >
                  <Highlighter className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent side="right" className="w-64">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Cor</p>
                    <div className="flex flex-wrap gap-2">
                      {HIGHLIGHT_COLORS.map(color => (
                        <button
                          key={color}
                          className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110"
                          style={{ 
                            backgroundColor: color,
                            borderColor: toolSettings.highlighterColor === color ? 'var(--primary)' : 'transparent',
                          }}
                          onClick={() => updateToolSettings({ highlighterColor: color })}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Tamanho: {toolSettings.highlighterSize}px</p>
                    <Slider
                      value={[toolSettings.highlighterSize]}
                      onValueChange={([value]) => updateToolSettings({ highlighterSize: value })}
                      min={10}
                      max={50}
                      step={5}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Opacidade: {Math.round(toolSettings.highlighterOpacity * 100)}%</p>
                    <Slider
                      value={[toolSettings.highlighterOpacity]}
                      onValueChange={([value]) => updateToolSettings({ highlighterOpacity: value })}
                      min={0.1}
                      max={0.9}
                      step={0.1}
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            
            {/* Eraser - selection mode */}
            <Button
              variant={currentTool === 'eraser' ? 'default' : 'ghost'}
              size="icon"
              className="h-10 w-10"
              onClick={() => setCurrentTool('eraser')}
              title="Borracha (selecionar area)"
            >
              <Eraser className="h-5 w-5" />
            </Button>
          </div>
          
          {/* Text and annotation tools */}
          <div className="flex flex-col gap-1">
            <ToolButton
              tool="textbox"
              icon={<Type className="h-5 w-5" />}
              label="Caixa de Texto"
              currentTool={currentTool}
              onClick={() => setCurrentTool('textbox')}
            />
            
            {/* Sticky note with color selection */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={currentTool === 'stickynote' ? 'default' : 'ghost'}
                  size="icon"
                  className="h-10 w-10"
                  onClick={() => setCurrentTool('stickynote')}
                  title="Nota Adesiva"
                >
                  <StickyNote className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent side="right" className="w-64">
                <div>
                  <p className="text-sm font-medium mb-2">Cor da Nota</p>
                  <div className="flex flex-wrap gap-2">
                    {STICKY_COLORS.map(color => (
                      <button
                        key={color}
                        className="h-7 w-7 rounded-lg border-2 transition-transform hover:scale-110"
                        style={{ 
                          backgroundColor: color,
                          borderColor: toolSettings.stickyNoteColor === color ? 'var(--primary)' : 'transparent',
                        }}
                        onClick={() => updateToolSettings({ stickyNoteColor: color })}
                      />
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </>
      )}
    </div>
  )
}
