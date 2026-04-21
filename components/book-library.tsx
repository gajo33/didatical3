"use client"

import { useRef, useState, useCallback, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  BookOpen,
  Plus,
  GripVertical,
  PanelLeftClose,
  PanelLeft,
  MoreVertical,
  Trash2,
  Edit2,
  FileText,
} from 'lucide-react'
import type { Book, Page } from '@/lib/types'

const generateId = () => Math.random().toString(36).substring(2, 15)

interface BookItemProps {
  book: Book
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
  onRename: (name: string) => void
}

function BookItem({ book, isActive, onSelect, onDelete, onRename }: BookItemProps) {
  const [isRenaming, setIsRenaming] = useState(false)
  const [newName, setNewName] = useState(book.title)
  const isEditable = book.isEditable ?? false
  
  const handleRename = () => {
    if (newName.trim() && isEditable) {
      onRename(newName.trim())
      setIsRenaming(false)
    }
  }
  
  return (
    <div
      className={`group relative flex items-center gap-2 rounded-lg p-2 transition-colors cursor-pointer ${
        isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
      }`}
      onClick={onSelect}
    >
      <BookOpen className="h-5 w-5 shrink-0" />
      
      {isRenaming && isEditable ? (
        <Input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onBlur={handleRename}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRename()
            if (e.key === 'Escape') {
              setNewName(book.title)
              setIsRenaming(false)
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className="h-6 text-sm"
          autoFocus
        />
      ) : (
        <div className="flex-1 min-w-0">
          <span className="block truncate text-sm font-medium">{book.title}</span>
          {!isEditable && (
            <span className={`text-[10px] ${isActive ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
              Exemplo
            </span>
          )}
        </div>
      )}
      
      {isEditable && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`h-6 w-6 opacity-0 group-hover:opacity-100 ${
                isActive ? 'hover:bg-primary-foreground/10' : ''
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setIsRenaming(true)}>
              <Edit2 className="mr-2 h-4 w-4" />
              Renomear
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}

export function BookLibrary() {
  const libraryRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [newBookName, setNewBookName] = useState('')
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  
  const {
    books,
    currentBookId,
    setCurrentBook,
    addBook,
    updateBook,
    deleteBook,
    isLibraryMinimized,
    setLibraryMinimized,
    libraryPosition,
    setLibraryPosition,
  } = useAppStore()
  
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      setIsDragging(true)
      setDragOffset({
        x: e.clientX - libraryPosition.x,
        y: e.clientY - libraryPosition.y,
      })
    }
  }, [libraryPosition])
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = Math.max(0, Math.min(window.innerWidth - 60, e.clientX - dragOffset.x))
      const newY = Math.max(0, Math.min(window.innerHeight - 100, e.clientY - dragOffset.y))
      setLibraryPosition({ x: newX, y: newY })
    }
  }, [isDragging, dragOffset, setLibraryPosition])
  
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
  
  const handleCreateBook = () => {
    if (!newBookName.trim()) return
    
    const emptyPage: Page = {
      id: generateId(),
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">${newBookName.trim()}</h1>
          <p class="text-lg leading-relaxed text-muted-foreground">
            Esta pagina esta vazia. Use o editor de conteudo para adicionar seu material.
          </p>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    }
    
    const newBook: Book = {
      id: generateId(),
      title: newBookName.trim(),
      pages: [emptyPage],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isEditable: true,
    }
    
    addBook(newBook)
    setCurrentBook(newBook.id)
    setNewBookName('')
    setIsDialogOpen(false)
  }
  
  return (
    <div
      ref={libraryRef}
      className="fixed z-40 flex flex-col rounded-xl bg-[var(--toolbar-bg)] shadow-xl backdrop-blur-md border border-border"
      style={{
        left: libraryPosition.x,
        top: libraryPosition.y,
        width: isLibraryMinimized ? 'auto' : '280px',
        maxHeight: isLibraryMinimized ? 'auto' : '400px',
        cursor: isDragging ? 'grabbing' : 'default',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border p-2">
        <div 
          data-drag-handle
          className="cursor-grab p-1 hover:bg-muted rounded"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
        
        {!isLibraryMinimized && (
          <span className="flex-1 text-sm font-semibold">Biblioteca</span>
        )}
        
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLibraryMinimized(!isLibraryMinimized)}
          className="h-7 w-7"
        >
          {isLibraryMinimized ? (
            <PanelLeft className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>
      
      {!isLibraryMinimized && (
        <>
          {/* Book list */}
          <div className="flex-1 overflow-auto p-2 space-y-1">
            {books.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <FileText className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-sm">Nenhum livro ainda</p>
                <p className="text-xs">Crie um novo livro para comecar</p>
              </div>
            ) : (
              books.map(book => (
                <BookItem
                  key={book.id}
                  book={book}
                  isActive={book.id === currentBookId}
                  onSelect={() => setCurrentBook(book.id)}
                  onDelete={() => deleteBook(book.id)}
                  onRename={(name) => updateBook(book.id, { title: name })}
                />
              ))
            )}
          </div>
          
          {/* Create new book */}
          <div className="border-t border-border p-2">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full">
                  <Plus className="mr-2 h-4 w-4" />
                  Novo Livro
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Criar Novo Livro</DialogTitle>
                  <DialogDescription>
                    Digite um nome para o seu novo livro. Voce podera adicionar paginas e conteudo depois.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Input
                    placeholder="Nome do livro..."
                    value={newBookName}
                    onChange={(e) => setNewBookName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateBook()
                    }}
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleCreateBook}>
                    Criar Livro
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </>
      )}
    </div>
  )
}
