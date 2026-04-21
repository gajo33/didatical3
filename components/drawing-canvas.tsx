"use client"

import { useRef, useEffect, useCallback, useState } from 'react'
import { useAppStore } from '@/lib/store'
import type { Annotation } from '@/lib/types'

interface DrawingCanvasProps {
  pageId: string
  bookId: string
  zoom: number
  panX: number
  panY: number
}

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

const generateId = () => Math.random().toString(36).substring(2, 15)

export function DrawingCanvas({ pageId, bookId, zoom, panX, panY }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentPath, setCurrentPath] = useState<{ x: number; y: number }[]>([])
  
  // Eraser selection state
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null)
  const [selectionEnd, setSelectionEnd] = useState<{ x: number; y: number } | null>(null)
  
  const {
    currentTool,
    toolSettings,
    books,
    addAnnotation,
    removeAnnotation,
  } = useAppStore()
  
  const currentBook = books.find(b => b.id === bookId)
  const currentPage = currentBook?.pages.find(p => p.id === pageId)
  const annotations = currentPage?.annotations ?? []
  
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
      ctx.globalAlpha = annotation.opacity ?? (annotation.type === 'highlighter' ? 0.5 : 1)
      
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
  
  // Resize canvas to window size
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
      // Start eraser selection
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
    // Handle eraser selection complete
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
        removeAnnotation(bookId, pageId, annotation.id)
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
        pageId,
      }
      
      addAnnotation(bookId, pageId, annotation)
    }
    
    setIsDrawing(false)
    setCurrentPath([])
  }, [isDrawing, isSelecting, selectionStart, selectionEnd, currentTool, currentPath, toolSettings, pageId, addAnnotation, bookId, annotations, removeAnnotation])
  
  // Handle wheel event for zoom (same behavior as BookViewer)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      const currentZoom = useAppStore.getState().viewState.zoom
      const newZoom = Math.min(Math.max(currentZoom + delta, 0.25), 3)
      useAppStore.getState().setViewState({ zoom: newZoom })
    }
    
    canvas.addEventListener('wheel', handleWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', handleWheel)
  }, [])
  
  // Only show canvas when using drawing tools
  const isDrawingTool = currentTool === 'pen' || currentTool === 'highlighter' || currentTool === 'eraser'
  
  // Determine cursor class
  const getCursorClass = () => {
    if (currentTool === 'pen') return 'cursor-pencil'
    if (currentTool === 'highlighter') return getHighlighterCursorClass(toolSettings.highlighterColor)
    return '' // eraser uses crosshair via style
  }
  
  if (!isDrawingTool) {
    return (
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-10"
        style={{ touchAction: 'none' }}
      />
    )
  }
  
  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 z-10 ${getCursorClass()}`}
      style={{ 
        touchAction: 'none',
        cursor: currentTool === 'eraser' ? 'crosshair' : undefined,
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    />
  )
}
