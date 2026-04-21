"use client"

import { useState, useRef, useCallback, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import type { TextBox } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  X,
  GripVertical,
  Palette,
  Check,
  Strikethrough,
  Highlighter,
} from 'lucide-react'

const generateId = () => Math.random().toString(36).substring(2, 15)

const FONTS = [
  { label: 'Sans Serif', value: 'ui-sans-serif, system-ui, sans-serif' },
  { label: 'Serif', value: 'ui-serif, Georgia, serif' },
  { label: 'Monospace', value: 'ui-monospace, monospace' },
  { label: 'Cursive', value: 'cursive' },
]

const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64]

const TEXT_COLORS = [
  '#1a1a2e',
  '#e53935',
  '#1e88e5',
  '#43a047',
  '#fb8c00',
  '#8e24aa',
  '#ffffff',
]

const HIGHLIGHT_COLORS = [
  'transparent',
  '#ffeb3b',
  '#a5f3fc',
  '#bbf7d0',
  '#fecaca',
  '#e9d5ff',
]

const BG_COLORS = [
  'transparent',
  '#ffffff',
  '#fef08a',
  '#bbf7d0',
  '#fecaca',
  '#bfdbfe',
  '#f3e8ff',
]

interface TextBoxComponentProps {
  textBox: TextBox
  bookId: string
  pageId: string
  isEditing: boolean
  onSelect: () => void
  onDeselect: () => void
}

function TextBoxComponent({
  textBox,
  bookId,
  pageId,
  isEditing,
  onSelect,
  onDeselect,
}: TextBoxComponentProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const editorRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  
  const { updateTextBox, removeTextBox } = useAppStore()
  
  // Focus editor when editing starts
  useEffect(() => {
    if (isEditing && editorRef.current) {
      editorRef.current.focus()
    }
  }, [isEditing])
  
  // Set initial content when component mounts or textBox changes
  useEffect(() => {
    if (editorRef.current && textBox.content) {
      // Only set innerHTML if it's different to avoid cursor jumping
      if (editorRef.current.innerHTML !== textBox.content) {
        editorRef.current.innerHTML = textBox.content
      }
    }
  }, [textBox.id]) // Only on textbox change, not content change
  
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
    setDragStart({ x: e.clientX - textBox.x, y: e.clientY - textBox.y })
  }, [textBox.x, textBox.y])
  
  const handleResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(true)
    setDragStart({ x: e.clientX, y: e.clientY })
  }, [])
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x
      const newY = e.clientY - dragStart.y
      updateTextBox(bookId, pageId, textBox.id, { x: newX, y: newY })
    } else if (isResizing) {
      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y
      const newWidth = Math.max(150, textBox.width + deltaX)
      const newHeight = Math.max(50, textBox.height + deltaY)
      updateTextBox(bookId, pageId, textBox.id, { width: newWidth, height: newHeight })
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }, [isDragging, isResizing, dragStart, textBox, updateTextBox, bookId, pageId])
  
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
  
  // Save content on input
  const handleInput = useCallback(() => {
    if (editorRef.current) {
      updateTextBox(bookId, pageId, textBox.id, { content: editorRef.current.innerHTML })
    }
  }, [bookId, pageId, textBox.id, updateTextBox])
  
  // Execute formatting command (applies to selection only)
  const execCommand = useCallback((command: string, value?: string) => {
    // Ensure focus is on the editor before executing command
    if (editorRef.current) {
      editorRef.current.focus()
    }
    document.execCommand(command, false, value)
    handleInput() // Save after formatting
  }, [handleInput])
  
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    removeTextBox(bookId, pageId, textBox.id)
  }
  
  const handleConfirm = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onDeselect()
  }
  
  const handleBoxStyleChange = (property: string, value: string | number) => {
    updateTextBox(bookId, pageId, textBox.id, { [property]: value })
  }
  
  return (
    <div
      ref={containerRef}
      className="absolute"
      style={{
        left: textBox.x,
        top: textBox.y,
        width: textBox.width,
        height: textBox.height + (isEditing ? 90 : 0),
        zIndex: isEditing ? 100 : 20,
      }}
      onClick={(e) => {
        e.stopPropagation()
        onSelect()
      }}
    >
      {/* Toolbar when editing - Two rows layout */}
      {isEditing && (
        <div 
          className="absolute -top-[88px] left-0 rounded-lg bg-card p-1.5 shadow-lg border border-border"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Row 1: Drag handle, font controls, formatting */}
          <div className="flex items-center gap-0.5 mb-1">
            {/* Drag handle */}
            <div 
              className="cursor-grab p-1 hover:bg-muted rounded active:cursor-grabbing"
              onMouseDown={handleDragStart}
            >
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
            
            <div className="h-6 w-px bg-border mx-0.5" />
            
            {/* Font family */}
            <select
              className="h-7 rounded border border-input bg-background px-1 text-xs"
              value={textBox.fontFamily}
              onChange={(e) => handleBoxStyleChange('fontFamily', e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {FONTS.map(font => (
                <option key={font.value} value={font.value}>{font.label}</option>
              ))}
            </select>
            
            {/* Font size for selection */}
            <select
              className="h-7 w-14 rounded border border-input bg-background px-1 text-xs"
              defaultValue="16"
              onChange={(e) => execCommand('fontSize', e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {[1,2,3,4,5,6,7].map(size => (
                <option key={size} value={size}>{[10,13,16,18,24,32,48][size-1]}px</option>
              ))}
            </select>
            
            <div className="h-6 w-px bg-border mx-0.5" />
            
            {/* Bold */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('bold')
              }}
              title="Negrito (Ctrl+B)"
            >
              <Bold className="h-3.5 w-3.5" />
            </Button>
            
            {/* Italic */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('italic')
              }}
              title="Italico (Ctrl+I)"
            >
              <Italic className="h-3.5 w-3.5" />
            </Button>
            
            {/* Underline */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('underline')
              }}
              title="Sublinhado (Ctrl+U)"
            >
              <Underline className="h-3.5 w-3.5" />
            </Button>
            
            {/* Strikethrough */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('strikeThrough')
              }}
              title="Tachado"
            >
              <Strikethrough className="h-3.5 w-3.5" />
            </Button>
            
            <div className="h-6 w-px bg-border mx-0.5" />
            
            {/* Text color */}
            <Popover>
              <PopoverTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Cor do texto"
                >
                  <Palette className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" onMouseDown={(e) => e.stopPropagation()}>
                <p className="text-xs font-medium mb-2">Cor do Texto</p>
                <div className="flex gap-1 flex-wrap max-w-[150px]">
                  {TEXT_COLORS.map(color => (
                    <button
                      key={color}
                      className="h-6 w-6 rounded border border-border hover:scale-110 transition-transform"
                      style={{ backgroundColor: color }}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        execCommand('foreColor', color)
                      }}
                    />
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            
            {/* Highlight color */}
            <Popover>
              <PopoverTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Realce"
                >
                  <Highlighter className="h-3.5 w-3.5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" onMouseDown={(e) => e.stopPropagation()}>
                <p className="text-xs font-medium mb-2">Cor de Realce</p>
                <div className="flex gap-1 flex-wrap max-w-[150px]">
                  {HIGHLIGHT_COLORS.map(color => (
                    <button
                      key={color}
                      className="h-6 w-6 rounded border border-border hover:scale-110 transition-transform"
                      style={{ backgroundColor: color === 'transparent' ? '#fff' : color }}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        execCommand('hiliteColor', color)
                      }}
                    >
                      {color === 'transparent' && <X className="h-4 w-4 text-muted-foreground" />}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>
          
          {/* Row 2: Alignment, background, actions */}
          <div className="flex items-center gap-0.5">
            {/* Alignment */}
            <Button
              variant={textBox.textAlign === 'left' ? 'default' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('justifyLeft')
                handleBoxStyleChange('textAlign', 'left')
              }}
              title="Alinhar esquerda"
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={textBox.textAlign === 'center' ? 'default' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('justifyCenter')
                handleBoxStyleChange('textAlign', 'center')
              }}
              title="Centralizar"
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={textBox.textAlign === 'right' ? 'default' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('justifyRight')
                handleBoxStyleChange('textAlign', 'right')
              }}
              title="Alinhar direita"
            >
              <AlignRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant={textBox.textAlign === 'justify' ? 'default' : 'ghost'}
              size="icon"
              className="h-7 w-7"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                execCommand('justifyFull')
                handleBoxStyleChange('textAlign', 'justify')
              }}
              title="Justificar"
            >
              <AlignJustify className="h-3.5 w-3.5" />
            </Button>
            
            <div className="h-6 w-px bg-border mx-0.5" />
            
            {/* Box background color */}
            <Popover>
              <PopoverTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-7 w-7"
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Cor de fundo da caixa"
                >
                  <div 
                    className="h-4 w-4 rounded border border-border"
                    style={{ backgroundColor: textBox.backgroundColor || '#fff' }}
                  />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2" onMouseDown={(e) => e.stopPropagation()}>
                <p className="text-xs font-medium mb-2">Fundo da Caixa</p>
                <div className="flex gap-1">
                  {BG_COLORS.map(color => (
                    <button
                      key={color}
                      className="h-6 w-6 rounded border border-border hover:scale-110 transition-transform"
                      style={{ backgroundColor: color === 'transparent' ? '#fff' : color }}
                      onMouseDown={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleBoxStyleChange('backgroundColor', color)
                      }}
                    >
                      {color === 'transparent' && <X className="h-4 w-4 text-muted-foreground" />}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            
            <div className="flex-1" />
            
            {/* Confirm */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-green-600 hover:bg-green-50"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                handleConfirm(e)
              }}
              title="Confirmar"
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
            
            {/* Delete */}
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:bg-destructive/10"
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                handleDelete(e)
              }}
              title="Excluir"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
      
      {/* Text box content - contentEditable div for rich text */}
      <div
        className={`relative rounded-lg border-2 transition-colors ${
          isEditing ? 'border-primary shadow-lg' : 'border-transparent hover:border-border'
        }`}
        style={{
          backgroundColor: textBox.backgroundColor,
          height: textBox.height,
        }}
      >
        <div
          ref={editorRef}
          contentEditable={isEditing}
          suppressContentEditableWarning
          className="h-full w-full rounded-lg p-3 outline-none overflow-auto"
          style={{
            fontFamily: textBox.fontFamily,
            minHeight: '100%',
          }}
          onInput={handleInput}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onSelect()
          }}
          onKeyDown={(e) => {
            // Support keyboard shortcuts
            if (e.ctrlKey || e.metaKey) {
              switch (e.key.toLowerCase()) {
                case 'b':
                  e.preventDefault()
                  execCommand('bold')
                  break
                case 'i':
                  e.preventDefault()
                  execCommand('italic')
                  break
                case 'u':
                  e.preventDefault()
                  execCommand('underline')
                  break
              }
            }
          }}
          dangerouslySetInnerHTML={
            !isEditing && textBox.content 
              ? { __html: textBox.content } 
              : undefined
          }
        />
        
        {/* Resize handle - inside the text box container */}
        {isEditing && (
          <div
            className="absolute bottom-0 right-0 h-4 w-4 cursor-se-resize"
            style={{
              background: 'linear-gradient(135deg, transparent 50%, var(--primary) 50%)',
              borderBottomRightRadius: '0.5rem',
            }}
            onMouseDown={handleResizeStart}
          />
        )}
      </div>
    </div>
  )
}

interface TextBoxLayerProps {
  pageId: string
  bookId: string
}

export function TextBoxLayer({ pageId, bookId }: TextBoxLayerProps) {
  const [selectedTextBoxId, setSelectedTextBoxId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  
  const {
    books,
    currentTool,
    addTextBox,
  } = useAppStore()
  
  const currentBook = books.find(b => b.id === bookId)
  const currentPage = currentBook?.pages.find(p => p.id === pageId)
  const textBoxes = currentPage?.textBoxes ?? []
  
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    // If clicking on empty space (not a textbox), deselect current textbox
    const target = e.target as HTMLElement
    const isClickOnTextbox = target.closest('[data-textbox]')
    
    if (!isClickOnTextbox && selectedTextBoxId) {
      setSelectedTextBoxId(null)
      return
    }
    
    if (currentTool !== 'textbox' || isCreating) return
    if (isClickOnTextbox) return
    
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    
    const newTextBox: TextBox = {
      id: generateId(),
      x,
      y,
      width: 250,
      height: 120,
      content: '',
      fontSize: 16,
      fontFamily: 'ui-sans-serif, system-ui, sans-serif',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textAlign: 'left',
      color: '#1a1a2e',
      backgroundColor: '#ffffff',
      pageId,
    }
    
    addTextBox(bookId, pageId, newTextBox)
    setSelectedTextBoxId(newTextBox.id)
    setIsCreating(true)
    setTimeout(() => setIsCreating(false), 100)
  }, [currentTool, isCreating, addTextBox, bookId, pageId, selectedTextBoxId])
  
  // Determine if this layer should capture pointer events
  const shouldCaptureEvents = currentTool === 'textbox' || selectedTextBoxId !== null
  
  return (
    <div 
      className="absolute inset-0 z-20"
      style={{ 
        pointerEvents: shouldCaptureEvents ? 'auto' : 'none',
        cursor: currentTool === 'textbox' ? 'crosshair' : 'default',
      }}
      onClick={handleCanvasClick}
    >
      {textBoxes.map(textBox => (
        <div key={textBox.id} data-textbox style={{ pointerEvents: 'auto' }}>
          <TextBoxComponent
            textBox={textBox}
            bookId={bookId}
            pageId={pageId}
            isEditing={selectedTextBoxId === textBox.id}
            onSelect={() => setSelectedTextBoxId(textBox.id)}
            onDeselect={() => setSelectedTextBoxId(null)}
          />
        </div>
      ))}
    </div>
  )
}
