"use client"

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { BookViewer } from '@/components/book-viewer'
import { DrawingCanvas } from '@/components/drawing-canvas'
import { DraggableToolbar } from '@/components/draggable-toolbar'
import { BookLibrary } from '@/components/book-library'
import { TextBoxLayer } from '@/components/text-box-editor'
import { StickyNotesLayer } from '@/components/sticky-notes'
import { WhiteboardMode } from '@/components/whiteboard'
import { WhiteboardButton } from '@/components/whiteboard-button'
import { ContentEditor } from '@/components/content-editor'
import { Button } from '@/components/ui/button'
import { Edit3 } from 'lucide-react'

export default function Home() {
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)
  
  const {
    books,
    currentBookId,
    currentPageIndex,
    viewState,
    isWhiteboardMode,
    initializeDemoContent,
  } = useAppStore()
  
  // Wait for hydration
  useEffect(() => {
    setIsHydrated(true)
  }, [])
  
  // Initialize demo content
  useEffect(() => {
    if (isHydrated) {
      initializeDemoContent()
    }
  }, [isHydrated, initializeDemoContent])
  
  // Prevent hydration mismatch
  if (!isHydrated) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-4 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    )
  }
  
  // Whiteboard mode
  if (isWhiteboardMode) {
    return (
      <>
        <WhiteboardMode />
        <DraggableToolbar />
      </>
    )
  }
  
  const currentBook = books.find(b => b.id === currentBookId)
  const currentPage = currentBook?.pages[currentPageIndex]
  const isBookEditable = currentBook?.isEditable ?? false
  
  return (
    <main className="relative h-screen w-screen overflow-hidden">
      {/* Book viewer */}
      <BookViewer />
      
      {/* Drawing canvas overlay */}
      {currentBook && currentPage && (
        <>
          <DrawingCanvas
            pageId={currentPage.id}
            bookId={currentBook.id}
            zoom={viewState.zoom}
            panX={viewState.panX}
            panY={viewState.panY}
          />
          
          {/* Text boxes */}
          <TextBoxLayer
            pageId={currentPage.id}
            bookId={currentBook.id}
          />
          
          {/* Sticky notes */}
          <StickyNotesLayer
            pageId={currentPage.id}
            bookId={currentBook.id}
          />
        </>
      )}
      
      {/* Toolbar */}
      <DraggableToolbar />
      
      {/* Book library */}
      <BookLibrary />
      
      {/* Whiteboard button */}
      <WhiteboardButton />
      
      {/* Content editor button */}
      <Button
        variant={isBookEditable ? "outline" : "secondary"}
        onClick={() => setIsEditorOpen(true)}
        className="fixed bottom-6 left-48 z-40 shadow-lg"
        title={isBookEditable ? "Editar conteudo" : "Visualizar editor (livro somente leitura)"}
      >
        <Edit3 className="mr-2 h-4 w-4" />
        {isBookEditable ? "Editor de Conteudo" : "Ver Editor"}
      </Button>
      
      {/* Content editor dialog */}
      <ContentEditor
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
      />
    </main>
  )
}
