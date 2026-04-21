"use client"

import { useRef, useEffect, useCallback, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { 
  ArrowLeft, 
  Plus, 
  Save, 
  Trash2,
  ChevronDown,
  PresentationIcon,
} from 'lucide-react'
import type { Annotation, Whiteboard } from '@/lib/types'

const generateId = () => Math.random().toString(36).substring(2, 15)

// Get cursor class based on current tool and highlighter color
const getHighlighterCursorClass = (color: string): string => {
  const colorMap: Record<string, string> = {
    '#ffeb3b': 'cursor-highlighter-yellow',
    '#00ff7f': 'cursor-highlighter-green',
    '#ff69b4': 'cursor-highlighter-pink',
    '#00bfff': 'cursor-highlighter-blue',
    '#ff6b6b': 'cursor-highlighter-red',
    '#a78bfa': 'cursor-highlighter-purple',
  }
  return colorMap[color] || 'cursor-highlighter-yellow'
}

interface WhiteboardCanvasProps {
  whiteboardId: string
}

function WhiteboardCanvas({ whiteboardId }: WhiteboardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([])
  
  // Eraser selection state (same as book page)
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null)
  const [selectionEnd, setSelectionEnd] = useState<{ x: number; y: number } | null>(null)
  
  const {
    whiteboards,
    currentTool,
    toolSettings,
    addWhiteboardAnnotation,
    removeWhiteboardAnnotation,
  } = useAppStore()
  
  const whiteboard = whiteboards.find(w => w.id === whiteboardId)
  const annotations = whiteboard?.annotations ?? []
  
  // Draw all annotations
  const drawAnnotations = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    
    // Draw each annotation
    annotations.forEach(annotation => {
      if (annotation.points.length < 2) return
      
      ctx.beginPath()
      ctx.strokeStyle = annotation.color
      ctx.lineWidth = annotation.strokeWidth
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.globalAlpha = annotation.opacity ?? (annotation.type === 'highlighter' ? toolSettings.highlighterOpacity : 1)
      
      ctx.moveTo(annotation.points[0].x, annotation.points[0].y)
      
      for (let i = 1; i < annotation.points.length; i++) {
        ctx.lineTo(annotation.points[i].x, annotation.points[i].y)
      }
      
      ctx.stroke()
      ctx.globalAlpha = 1
    })
    
    // Draw current path while drawing
    if (currentPath.length > 1 && isDrawing) {
      ctx.beginPath()
      
      if (currentTool === 'pen') {
        ctx.strokeStyle = toolSettings.penColor
        ctx.lineWidth = toolSettings.penSize
        ctx.globalAlpha = 1
      } else if (currentTool === 'highlighter') {
        ctx.strokeStyle = toolSettings.highlighterColor
        ctx.lineWidth = toolSettings.highlighterSize
        ctx.globalAlpha = toolSettings.highlighterOpacity
      }
      
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      
      ctx.moveTo(currentPath[0].x, currentPath[0].y)
      
      for (let i = 1; i < currentPath.length; i++) {
        ctx.lineTo(currentPath[i].x, currentPath[i].y)
      }
      
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    
    // Draw eraser selection rectangle
    if (isSelecting && selectionStart && selectionEnd) {
      ctx.save()
      ctx.strokeStyle = '#e53935'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 4])
      ctx.globalAlpha = 1
      
      const x = Math.min(selectionStart.x, selectionEnd.x)
      const y = Math.min(selectionStart.y, selectionEnd.y)
      const width = Math.abs(selectionEnd.x - selectionStart.x)
      const height = Math.abs(selectionEnd.y - selectionStart.y)
      
      ctx.strokeRect(x, y, width, height)
      
      // Semi-transparent fill
      ctx.fillStyle = 'rgba(229, 57, 53, 0.1)'
      ctx.fillRect(x, y, width, height)
      
      ctx.restore()
    }
  }, [annotations, currentPath, isDrawing, currentTool, toolSettings, isSelecting, selectionStart, selectionEnd])
  
  useEffect(() => {
    drawAnnotations()
  }, [drawAnnotations])
  
  // Resize canvas
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current
      if (canvas) {
        canvas.width = window.innerWidth
        canvas.height = window.innerHeight
        drawAnnotations()
      }
    }
    
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [drawAnnotations])
  
  const getCanvasPoint = useCallback((e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }, [])
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse button (button === 1) should pass through for panning
    if (e.button === 1) return
    
    if (currentTool !== 'pen' && currentTool !== 'highlighter' && currentTool !== 'eraser') return
    
    const point = getCanvasPoint(e)
    
    if (currentTool === 'eraser') {
      // Start eraser selection (same as book page)
      setIsSelecting(true)
      setSelectionStart(point)
      setSelectionEnd(point)
      return
    }
    
    setIsDrawing(true)
    setCurrentPath([point])
  }, [currentTool, getCanvasPoint])
  
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const point = getCanvasPoint(e)
    
    if (isSelecting && currentTool === 'eraser') {
      setSelectionEnd(point)
      return
    }
    
    if (!isDrawing) return
    if (currentTool !== 'pen' && currentTool !== 'highlighter') return
    
    setCurrentPath(prev => [...prev, point])
  }, [isDrawing, isSelecting, currentTool, getCanvasPoint])
  
  const handleMouseUp = useCallback(() => {
    // Handle eraser selection complete (same as book page)
    if (isSelecting && selectionStart && selectionEnd && currentTool === 'eraser') {
      const minX = Math.min(selectionStart.x, selectionEnd.x)
      const maxX = Math.max(selectionStart.x, selectionEnd.x)
      const minY = Math.min(selectionStart.y, selectionEnd.y)
      const maxY = Math.max(selectionStart.y, selectionEnd.y)
      
      // Find all annotations that intersect with the selection rectangle
      const annotationsToRemove = annotations.filter(annotation => {
        return annotation.points.some(p => {
          return p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY
        })
      })
      
      // Remove each intersecting annotation
      annotationsToRemove.forEach(annotation => {
        removeWhiteboardAnnotation(whiteboardId, annotation.id)
      })
      
      setIsSelecting(false)
      setSelectionStart(null)
      setSelectionEnd(null)
      return
    }
    
    if (!isDrawing) return
    if (currentTool !== 'pen' && currentTool !== 'highlighter') return
    
    if (currentPath.length > 1) {
      const annotation: Annotation = {
        id: generateId(),
        type: currentTool,
        color: currentTool === 'pen' ? toolSettings.penColor : toolSettings.highlighterColor,
        strokeWidth: currentTool === 'pen' ? toolSettings.penSize : toolSettings.highlighterSize,
        opacity: currentTool === 'pen' ? 1 : toolSettings.highlighterOpacity,
        points: currentPath,
        pageId: whiteboardId,
      }
      
      addWhiteboardAnnotation(whiteboardId, annotation)
    }
    
    setIsDrawing(false)
    setCurrentPath([])
  }, [isDrawing, isSelecting, selectionStart, selectionEnd, currentTool, currentPath, toolSettings, whiteboardId, addWhiteboardAnnotation, annotations, removeWhiteboardAnnotation])
  
  const isDrawingTool = currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser'
  
  // Determine cursor class
  const getCursorClass = () => {
    if (currentTool === 'pen') return 'cursor-pencil'
    if (currentTool === 'highlighter') return getHighlighterCursorClass(toolSettings.highlighterColor)
    return '' // eraser uses crosshair via style
  }
  
  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 ${getCursorClass()}`}
      style={{ 
        touchAction: 'none',
        cursor: currentTool === 'eraser' ? 'crosshair' : (isDrawingTool ? undefined : 'default'),
        pointerEvents: isDrawingTool ? 'auto' : 'none',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  )
}

export function WhiteboardMode() {
  const [newWhiteboardName, setNewWhiteboardName] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  
  const {
    whiteboards,
    currentWhiteboardId,
    setWhiteboardMode,
    setCurrentWhiteboard,
    addWhiteboard,
    deleteWhiteboard,
  } = useAppStore()
  
  const currentWhiteboard = whiteboards.find(w => w.id === currentWhiteboardId)
  
  const handleCreateWhiteboard = () => {
    if (!newWhiteboardName.trim()) return
    
    const newWhiteboard: Whiteboard = {
      id: generateId(),
      name: newWhiteboardName.trim(),
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    
    addWhiteboard(newWhiteboard)
    setCurrentWhiteboard(newWhiteboard.id)
    setNewWhiteboardName('')
    setIsDialogOpen(false)
  }
  
  const handleBackToBook = () => {
    setWhiteboardMode(false)
    setCurrentWhiteboard(null)
  }
  
  return (
    <div className="relative h-screen w-screen bg-white">
      {/* Toolbar */}
      <div className="absolute top-4 left-4 z-50 flex items-center gap-2">
        <Button
          variant="secondary"
          onClick={handleBackToBook}
          className="shadow-lg"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar ao Livro
        </Button>
        
        {/* Whiteboard selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="shadow-lg min-w-[200px] justify-between">
              <span className="flex items-center gap-2">
                <PresentationIcon className="h-4 w-4" />
                {currentWhiteboard?.name ?? 'Selecionar Quadro'}
              </span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[200px]">
            {whiteboards.map(wb => (
              <DropdownMenuItem
                key={wb.id}
                onClick={() => setCurrentWhiteboard(wb.id)}
                className="justify-between"
              >
                {wb.name}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteWhiteboard(wb.id)
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </DropdownMenuItem>
            ))}
            {whiteboards.length === 0 && (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                Nenhum quadro criado
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Create new whiteboard */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="icon" className="shadow-lg">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Quadro Branco</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <Input
                placeholder="Nome do quadro..."
                value={newWhiteboardName}
                onChange={(e) => setNewWhiteboardName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateWhiteboard()
                }}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateWhiteboard}>
                <Save className="mr-2 h-4 w-4" />
                Criar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      
      {/* Whiteboard canvas */}
      {currentWhiteboard ? (
        <WhiteboardCanvas whiteboardId={currentWhiteboard.id} />
      ) : (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          <div className="text-center">
            <PresentationIcon className="mx-auto h-16 w-16 mb-4 opacity-50" />
            <p className="text-lg">Selecione ou crie um quadro branco para comecar</p>
          </div>
        </div>
      )}
    </div>
  )
}
