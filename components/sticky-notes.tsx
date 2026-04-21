"use client"

import { useState, useCallback, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import type { StickyNote } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { X, GripVertical } from 'lucide-react'

const generateId = () => Math.random().toString(36).substring(2, 15)

interface StickyNoteComponentProps {
  stickyNote: StickyNote
  bookId: string
  pageId: string
}

function StickyNoteComponent({ stickyNote, bookId, pageId }: StickyNoteComponentProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [localContent, setLocalContent] = useState(stickyNote.content)
  const [isEditing, setIsEditing] = useState(false)
  
  const { updateStickyNote, removeStickyNote } = useAppStore()
  
  useEffect(() => {
    setLocalContent(stickyNote.content)
  }, [stickyNote.content])
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-resize-handle]')) {
      setIsResizing(true)
      setDragStart({ x: e.clientX, y: e.clientY })
    } else if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      setIsDragging(true)
      setDragStart({ x: e.clientX - stickyNote.x, y: e.clientY - stickyNote.y })
    }
  }, [stickyNote.x, stickyNote.y])
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x
      const newY = e.clientY - dragStart.y
      updateStickyNote(bookId, pageId, stickyNote.id, { x: newX, y: newY })
    } else if (isResizing) {
      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y
      const newWidth = Math.max(150, stickyNote.width + deltaX)
      const newHeight = Math.max(100, stickyNote.height + deltaY)
      updateStickyNote(bookId, pageId, stickyNote.id, { width: newWidth, height: newHeight })
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }, [isDragging, isResizing, dragStart, stickyNote, updateStickyNote, bookId, pageId])
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
    setIsResizing(false)
  }, [])
  
  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
      return () => {
        window.removeEventListener('mousemove', handleMouseMove)
        window.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp])
  
  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalContent(e.target.value)
    updateStickyNote(bookId, pageId, stickyNote.id, { content: e.target.value })
  }
  
  return (
    <div
      className="absolute rounded-lg shadow-lg transition-shadow hover:shadow-xl"
      style={{
        left: stickyNote.x,
        top: stickyNote.y,
        width: stickyNote.width,
        height: stickyNote.height,
        backgroundColor: stickyNote.color,
        zIndex: isEditing ? 100 : 25,
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header with drag handle and close button */}
      <div 
        className="flex items-center justify-between px-2 py-1 border-b"
        style={{ borderColor: 'rgba(0,0,0,0.1)' }}
      >
        <div 
          data-drag-handle
          className="cursor-grab p-1 rounded hover:bg-black/5"
        >
          <GripVertical className="h-3 w-3 text-gray-600" />
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-5 w-5 text-gray-600 hover:text-destructive hover:bg-destructive/10"
          onClick={() => removeStickyNote(bookId, pageId, stickyNote.id)}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      
      {/* Content */}
      <textarea
        className="h-[calc(100%-28px)] w-full resize-none bg-transparent p-2 text-sm outline-none"
        style={{ color: '#333' }}
        value={localContent}
        onChange={handleContentChange}
        placeholder="Escreva sua nota..."
        onFocus={() => setIsEditing(true)}
        onBlur={() => setIsEditing(false)}
      />
      
      {/* Resize handle */}
      <div
        data-resize-handle
        className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize opacity-50 hover:opacity-100"
        style={{
          background: 'linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.2) 50%)',
          borderBottomRightRadius: '0.5rem',
        }}
      />
    </div>
  )
}

interface StickyNotesLayerProps {
  pageId: string
  bookId: string
}

export function StickyNotesLayer({ pageId, bookId }: StickyNotesLayerProps) {
  const [isCreating, setIsCreating] = useState(false)
  
  const {
    books,
    currentTool,
    toolSettings,
    addStickyNote,
  } = useAppStore()
  
  const currentBook = books.find(b => b.id === bookId)
  const currentPage = currentBook?.pages.find(p => p.id === pageId)
  const stickyNotes = currentPage?.stickyNotes ?? []
  
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (currentTool !== 'stickynote' || isCreating) return
    
    // Prevent creating if clicking on existing sticky note
    if ((e.target as HTMLElement).closest('[data-stickynote]')) return
    
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    const newStickyNote: StickyNote = {
      id: generateId(),
      x,
      y,
      width: 200,
      height: 150,
      content: '',
      color: toolSettings.stickyNoteColor,
      pageId,
    }
    
    addStickyNote(bookId, pageId, newStickyNote)
    setIsCreating(true)
    setTimeout(() => setIsCreating(false), 100)
  }, [currentTool, isCreating, toolSettings.stickyNoteColor, addStickyNote, bookId, pageId])
  
  return (
    <div 
      className="absolute inset-0 z-25"
      style={{ 
        pointerEvents: currentTool === 'stickynote' ? 'auto' : 'none',
        cursor: currentTool === 'stickynote' ? 'crosshair' : 'default',
      }}
      onClick={handleCanvasClick}
    >
      {stickyNotes.map(stickyNote => (
        <div key={stickyNote.id} data-stickynote style={{ pointerEvents: 'auto' }}>
          <StickyNoteComponent
            stickyNote={stickyNote}
            bookId={bookId}
            pageId={pageId}
          />
        </div>
      ))}
    </div>
  )
}
