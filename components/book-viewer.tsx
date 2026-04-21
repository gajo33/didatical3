"use client"

import { useRef, useEffect, useCallback, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function BookViewer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  
  const {
    books,
    currentBookId,
    currentPageIndex,
    viewState,
    setViewState,
    nextPage,
    prevPage,
    currentTool,
  } = useAppStore()
  
  const currentBook = books.find(b => b.id === currentBookId)
  const currentPage = currentBook?.pages[currentPageIndex]
  const totalPages = currentBook?.pages.length ?? 0
  
  // Handle zoom with mouse wheel (works with middle mouse button regardless of tool)
  const handleWheel = useCallback((e: WheelEvent) => {
    // Only prevent default and handle zoom when using Ctrl+wheel or when select tool is active
    // Middle mouse button scroll should always work for zoom
    e.preventDefault()
    const delta = e.deltaY > 0 ? -0.1 : 0.1
    const newZoom = Math.min(Math.max(viewState.zoom + delta, 0.25), 3)
    setViewState({ zoom: newZoom })
  }, [viewState.zoom, setViewState])
  
  // Handle pan with mouse drag (select tool or middle mouse button always works)
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Middle mouse button (button === 1) always allows panning regardless of tool
    if (currentTool === 'select' || e.button === 1) {
      e.preventDefault() // Prevent default middle-click behavior
      setIsDragging(true)
      setDragStart({ x: e.clientX - viewState.panX, y: e.clientY - viewState.panY })
    }
  }, [currentTool, viewState.panX, viewState.panY])
  
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setViewState({
        panX: e.clientX - dragStart.x,
        panY: e.clientY - dragStart.y,
      })
    }
  }, [isDragging, dragStart, setViewState])
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])
  
  // Prevent default middle-click auto-scroll behavior
  const handleAuxClick = useCallback((e: React.MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault()
    }
  }, [])
  
  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        nextPage()
      } else if (e.key === 'ArrowLeft') {
        prevPage()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [nextPage, prevPage])
  
  // Attach wheel event
  useEffect(() => {
    const container = containerRef.current
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false })
      return () => container.removeEventListener('wheel', handleWheel)
    }
  }, [handleWheel])
  
  if (!currentBook || !currentPage) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p>Selecione um livro na biblioteca para comecar</p>
      </div>
    )
  }
  
  return (
    <div 
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ cursor: isDragging ? 'grabbing' : currentTool === 'select' ? 'grab' : 'default' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onAuxClick={handleAuxClick}
    >
      {/* Book content with pan and zoom */}
      <div
        ref={contentRef}
        className="absolute left-1/2 top-1/2"
        style={{
          transform: `translate(-50%, -50%) translate(${viewState.panX}px, ${viewState.panY}px) scale(${viewState.zoom})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Book page - horizontal layout */}
        <div 
          className="relative flex gap-1"
          style={{ 
            perspective: '2000px',
          }}
        >
          {/* Left page */}
          <div 
            className="relative h-[700px] w-[550px] bg-[var(--book-page)] shadow-lg"
            style={{
              boxShadow: '-5px 0 30px -10px var(--book-shadow), inset 10px 0 30px -15px rgba(0,0,0,0.1)',
              borderRadius: '4px 0 0 4px',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-[2px] bg-gradient-to-r from-black/10 to-black/5" />
            <div 
              className="book-page h-full overflow-auto p-8 pr-12 text-foreground"
              dangerouslySetInnerHTML={{ __html: currentPage.content }}
            />
            {/* Page number */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-muted-foreground">
              {currentPageIndex * 2 + 1}
            </div>
          </div>
          
          {/* Right page (next page if exists) */}
          <div 
            className="relative h-[700px] w-[550px] bg-[var(--book-page)] shadow-lg"
            style={{
              boxShadow: '5px 0 30px -10px var(--book-shadow), inset -10px 0 30px -15px rgba(0,0,0,0.1)',
              borderRadius: '0 4px 4px 0',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-l from-black/5 to-transparent pointer-events-none" />
            <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-gradient-to-l from-black/10 to-black/5" />
            {currentBook.pages[currentPageIndex + 1] ? (
              <div 
                className="book-page h-full overflow-auto p-8 pl-12 text-foreground"
                dangerouslySetInnerHTML={{ __html: currentBook.pages[currentPageIndex + 1].content }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <p>Fim do livro</p>
              </div>
            )}
            {/* Page number */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm text-muted-foreground">
              {currentPageIndex * 2 + 2}
            </div>
          </div>
        </div>
      </div>
      
      {/* Page navigation */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 rounded-full bg-card/90 px-4 py-2 shadow-lg backdrop-blur-sm">
        <Button
          variant="ghost"
          size="icon"
          onClick={prevPage}
          disabled={currentPageIndex === 0}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <span className="text-sm font-medium">
          Pagina {currentPageIndex + 1} de {totalPages}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={nextPage}
          disabled={currentPageIndex >= totalPages - 1}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
      
      {/* Zoom indicator */}
      <div className="absolute bottom-6 right-6 rounded-lg bg-card/90 px-3 py-1.5 text-sm text-muted-foreground shadow-lg backdrop-blur-sm">
        {Math.round(viewState.zoom * 100)}%
      </div>
    </div>
  )
}
