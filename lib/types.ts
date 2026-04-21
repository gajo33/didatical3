export interface Page {
  id: string
  content: string
  annotations: Annotation[]
  textBoxes: TextBox[]
  stickyNotes: StickyNote[]
}

export interface Book {
  id: string
  title: string
  cover?: string
  pages: Page[]
  createdAt: number
  updatedAt: number
  isEditable?: boolean // true for user-created books, false for example books
}

export interface Annotation {
  id: string
  type: 'pen' | 'highlighter'
  color: string
  strokeWidth: number
  opacity?: number
  points: { x: number; y: number }[]
  pageId: string
}

export interface TextBox {
  id: string
  x: number
  y: number
  width: number
  height: number
  content: string
  fontSize: number
  fontFamily: string
  fontWeight: string
  fontStyle: string
  textAlign: 'left' | 'center' | 'right' | 'justify'
  color: string
  backgroundColor: string
  pageId: string
}

export interface StickyNote {
  id: string
  x: number
  y: number
  width: number
  height: number
  content: string
  color: string
  pageId: string
}

export interface Whiteboard {
  id: string
  name: string
  annotations: Annotation[]
  textBoxes: TextBox[]
  stickyNotes: StickyNote[]
  createdAt: number
  updatedAt: number
}

export interface CanvasElement {
  id: string
  type: 'text' | 'image' | 'shape' | 'heading' | 'paragraph' | 'list'
  x: number
  y: number
  width: number
  height: number
  content: string
  style: Record<string, string | number>
}

export type Tool = 
  | 'select'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'textbox'
  | 'stickynote'

export interface ToolSettings {
  penColor: string
  penSize: number
  highlighterColor: string
  highlighterSize: number
  highlighterOpacity: number
  eraserSize: number
  stickyNoteColor: string
}

export interface ViewState {
  zoom: number
  panX: number
  panY: number
}
