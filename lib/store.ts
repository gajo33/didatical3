import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { 
  Book, 
  Page, 
  Annotation, 
  TextBox, 
  StickyNote, 
  Whiteboard, 
  Tool, 
  ToolSettings, 
  ViewState 
} from './types'

interface AppState {
  // Books
  books: Book[]
  currentBookId: string | null
  currentPageIndex: number
  
  // Whiteboards
  whiteboards: Whiteboard[]
  currentWhiteboardId: string | null
  isWhiteboardMode: boolean
  
  // Tools
  currentTool: Tool
  toolSettings: ToolSettings
  
  // View
  viewState: ViewState
  
  // UI
  isToolbarMinimized: boolean
  isLibraryMinimized: boolean
  toolbarPosition: { x: number; y: number }
  libraryPosition: { x: number; y: number }
  
  // Temporary drawing state
  currentAnnotation: Annotation | null
  
  // Actions - Books
  addBook: (book: Book) => void
  updateBook: (id: string, updates: Partial<Book>) => void
  deleteBook: (id: string) => void
  setCurrentBook: (id: string | null) => void
  
  // Actions - Pages
  addPage: (bookId: string, page: Page) => void
  updatePage: (bookId: string, pageId: string, updates: Partial<Page>) => void
  deletePage: (bookId: string, pageId: string) => void
  setCurrentPageIndex: (index: number) => void
  nextPage: () => void
  prevPage: () => void
  
  // Actions - Annotations
  addAnnotation: (bookId: string, pageId: string, annotation: Annotation) => void
  removeAnnotation: (bookId: string, pageId: string, annotationId: string) => void
  setCurrentAnnotation: (annotation: Annotation | null) => void
  
  // Actions - TextBoxes
  addTextBox: (bookId: string, pageId: string, textBox: TextBox) => void
  updateTextBox: (bookId: string, pageId: string, textBoxId: string, updates: Partial<TextBox>) => void
  removeTextBox: (bookId: string, pageId: string, textBoxId: string) => void
  
  // Actions - StickyNotes
  addStickyNote: (bookId: string, pageId: string, stickyNote: StickyNote) => void
  updateStickyNote: (bookId: string, pageId: string, stickyNoteId: string, updates: Partial<StickyNote>) => void
  removeStickyNote: (bookId: string, pageId: string, stickyNoteId: string) => void
  
  // Actions - Whiteboards
  addWhiteboard: (whiteboard: Whiteboard) => void
  updateWhiteboard: (id: string, updates: Partial<Whiteboard>) => void
  deleteWhiteboard: (id: string) => void
  setCurrentWhiteboard: (id: string | null) => void
  setWhiteboardMode: (isActive: boolean) => void
  addWhiteboardAnnotation: (whiteboardId: string, annotation: Annotation) => void
  removeWhiteboardAnnotation: (whiteboardId: string, annotationId: string) => void
  
  // Actions - Tools
  setCurrentTool: (tool: Tool) => void
  updateToolSettings: (settings: Partial<ToolSettings>) => void
  
  // Actions - View
  setViewState: (viewState: Partial<ViewState>) => void
  resetView: () => void
  
  // Actions - UI
  setToolbarMinimized: (minimized: boolean) => void
  setLibraryMinimized: (minimized: boolean) => void
  setToolbarPosition: (position: { x: number; y: number }) => void
  setLibraryPosition: (position: { x: number; y: number }) => void
  
  // Initialize demo content
  initializeDemoContent: () => void
}

const defaultToolSettings: ToolSettings = {
  penColor: '#1a1a2e',
  penSize: 3,
  highlighterColor: '#ffeb3b',
  highlighterSize: 20,
  highlighterOpacity: 0.4,
  eraserSize: 20,
  stickyNoteColor: '#fef08a',
}

const defaultViewState: ViewState = {
  zoom: 1,
  panX: 0,
  panY: 0,
}

const generateId = () => Math.random().toString(36).substring(2, 15)

// Example book that is NOT editable (template)
const createExampleBook1 = (): Book => ({
  id: 'example-1',
  title: 'Guia de Introducao',
  isEditable: false,
  pages: [
    {
      id: 'ex1-p1',
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Bem-vindo a Plataforma de Aulas Interativas</h1>
          <p class="text-lg leading-relaxed mb-4">
            Esta plataforma foi criada para tornar suas aulas online mais dinamicas e envolventes. 
            Aqui voce pode criar, editar e apresentar conteudo de forma interativa.
          </p>
          <h2 class="text-2xl font-semibold mt-8 mb-4">Recursos Disponiveis:</h2>
          <ul class="list-disc pl-6 space-y-2">
            <li><strong>Caneta:</strong> Escreva e desenhe livremente sobre o conteudo</li>
            <li><strong>Marca-texto:</strong> Destaque partes importantes do texto</li>
            <li><strong>Borracha:</strong> Apague suas anotacoes sem afetar o conteudo original</li>
            <li><strong>Caixa de Texto:</strong> Adicione notas formatadas com diversas opcoes</li>
            <li><strong>Sticky Notes:</strong> Crie lembretes coloridos em qualquer lugar</li>
          </ul>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
    {
      id: 'ex1-p2',
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Navegacao e Controles</h1>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Como Navegar:</h2>
          <div class="bg-secondary/30 p-4 rounded-lg mb-6">
            <p class="mb-2"><strong>Zoom:</strong> Use a roda do mouse para aproximar ou afastar</p>
            <p class="mb-2"><strong>Arrastar:</strong> Clique e segure o botao esquerdo para mover a pagina</p>
            <p><strong>Paginas:</strong> Use os botoes de navegacao ou as setas do teclado</p>
          </div>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Barra de Ferramentas:</h2>
          <p class="mb-4">
            A barra de ferramentas pode ser arrastada para qualquer posicao na tela. 
            Clique no botao de minimizar para recolhe-la quando nao estiver em uso.
          </p>
          <div class="bg-accent/20 p-4 rounded-lg">
            <p class="text-accent-foreground">
              Dica: Experimente as diferentes cores de marca-texto para organizar melhor suas anotacoes!
            </p>
          </div>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
  ],
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

const createExampleBook2 = (): Book => ({
  id: 'example-2',
  title: 'Matematica Basica',
  isEditable: false,
  pages: [
    {
      id: 'ex2-p1',
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Matematica Basica</h1>
          <p class="text-lg leading-relaxed mb-4">
            Este livro contem conteudo de exemplo sobre matematica basica.
            Voce pode usar as ferramentas de anotacao para fazer calculos e anotacoes.
          </p>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Conteudo:</h2>
          <p class="text-muted-foreground">Conteudo sera adicionado em breve...</p>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
  ],
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

const createExampleBook3 = (): Book => ({
  id: 'example-3',
  title: 'Ciencias Naturais',
  isEditable: false,
  pages: [
    {
      id: 'ex3-p1',
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Ciencias Naturais</h1>
          <p class="text-lg leading-relaxed mb-4">
            Este livro contem conteudo de exemplo sobre ciencias naturais.
            Explore temas como fisica, quimica e biologia.
          </p>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Conteudo:</h2>
          <p class="text-muted-foreground">Conteudo sera adicionado em breve...</p>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
  ],
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

const createExampleBook4 = (): Book => ({
  id: 'example-4',
  title: 'Historia do Brasil',
  isEditable: false,
  pages: [
    {
      id: 'ex4-p1',
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Historia do Brasil</h1>
          <p class="text-lg leading-relaxed mb-4">
            Este livro contem conteudo de exemplo sobre historia do Brasil.
            Descubra os principais eventos que moldaram o pais.
          </p>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Conteudo:</h2>
          <p class="text-muted-foreground">Conteudo sera adicionado em breve...</p>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
  ],
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

// User editable demo book
const createEditableDemoBook = (): Book => ({
  id: generateId(),
  title: 'Meu Primeiro Livro',
  isEditable: true,
  pages: [
    {
      id: generateId(),
      content: `
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Meu Primeiro Livro Editavel</h1>
          <p class="text-lg leading-relaxed mb-4">
            Este livro e editavel! Voce pode modificar o conteudo das paginas, adicionar novas paginas e personalizar como quiser.
          </p>
          <h2 class="text-2xl font-semibold mt-6 mb-4">Como Editar:</h2>
          <ul class="list-disc pl-6 space-y-2">
            <li>Clique no botao "Editor de Conteudo" para modificar esta pagina</li>
            <li>Use o editor visual para adicionar titulos, paragrafos e listas</li>
            <li>Ou cole texto de qualquer fonte</li>
            <li>Use a IA para gerar conteudo automaticamente</li>
          </ul>
          <div class="mt-8 p-4 border-2 border-dashed border-primary/30 rounded-lg text-center">
            <p class="text-muted-foreground">
              Comece a editar agora! Este livro e seu.
            </p>
          </div>
        </div>
      `,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    },
  ],
  createdAt: Date.now(),
  updatedAt: Date.now(),
})

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial state
      books: [],
      currentBookId: null,
      currentPageIndex: 0,
      whiteboards: [],
      currentWhiteboardId: null,
      isWhiteboardMode: false,
      currentTool: 'select',
      toolSettings: defaultToolSettings,
      viewState: defaultViewState,
      isToolbarMinimized: false,
      isLibraryMinimized: false,
      toolbarPosition: { x: 20, y: 100 },
      libraryPosition: { x: 20, y: 20 },
      currentAnnotation: null,

      // Books
      addBook: (book) => set((state) => ({ books: [...state.books, book] })),
      updateBook: (id, updates) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === id ? { ...b, ...updates, updatedAt: Date.now() } : b
          ),
        })),
      deleteBook: (id) =>
        set((state) => ({
          books: state.books.filter((b) => b.id !== id),
          currentBookId: state.currentBookId === id ? null : state.currentBookId,
        })),
      setCurrentBook: (id) => set({ currentBookId: id, currentPageIndex: 0 }),

      // Pages
      addPage: (bookId, page) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId ? { ...b, pages: [...b.pages, page], updatedAt: Date.now() } : b
          ),
        })),
      updatePage: (bookId, pageId, updates) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) => (p.id === pageId ? { ...p, ...updates } : p)),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      deletePage: (bookId, pageId) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? { ...b, pages: b.pages.filter((p) => p.id !== pageId), updatedAt: Date.now() }
              : b
          ),
        })),
      setCurrentPageIndex: (index) => set({ currentPageIndex: index }),
      nextPage: () => {
        const { currentBookId, currentPageIndex, books } = get()
        const book = books.find((b) => b.id === currentBookId)
        if (book && currentPageIndex < book.pages.length - 1) {
          set({ currentPageIndex: currentPageIndex + 1 })
        }
      },
      prevPage: () => {
        const { currentPageIndex } = get()
        if (currentPageIndex > 0) {
          set({ currentPageIndex: currentPageIndex - 1 })
        }
      },

      // Annotations
      addAnnotation: (bookId, pageId, annotation) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId ? { ...p, annotations: [...p.annotations, annotation] } : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      removeAnnotation: (bookId, pageId, annotationId) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId
                      ? { ...p, annotations: p.annotations.filter((a) => a.id !== annotationId) }
                      : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      setCurrentAnnotation: (annotation) => set({ currentAnnotation: annotation }),

      // TextBoxes
      addTextBox: (bookId, pageId, textBox) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId ? { ...p, textBoxes: [...p.textBoxes, textBox] } : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      updateTextBox: (bookId, pageId, textBoxId, updates) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId
                      ? {
                          ...p,
                          textBoxes: p.textBoxes.map((t) =>
                            t.id === textBoxId ? { ...t, ...updates } : t
                          ),
                        }
                      : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      removeTextBox: (bookId, pageId, textBoxId) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId
                      ? { ...p, textBoxes: p.textBoxes.filter((t) => t.id !== textBoxId) }
                      : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),

      // StickyNotes
      addStickyNote: (bookId, pageId, stickyNote) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId ? { ...p, stickyNotes: [...p.stickyNotes, stickyNote] } : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      updateStickyNote: (bookId, pageId, stickyNoteId, updates) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId
                      ? {
                          ...p,
                          stickyNotes: p.stickyNotes.map((s) =>
                            s.id === stickyNoteId ? { ...s, ...updates } : s
                          ),
                        }
                      : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),
      removeStickyNote: (bookId, pageId, stickyNoteId) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  pages: b.pages.map((p) =>
                    p.id === pageId
                      ? { ...p, stickyNotes: p.stickyNotes.filter((s) => s.id !== stickyNoteId) }
                      : p
                  ),
                  updatedAt: Date.now(),
                }
              : b
          ),
        })),

      // Whiteboards
      addWhiteboard: (whiteboard) =>
        set((state) => ({ whiteboards: [...state.whiteboards, whiteboard] })),
      updateWhiteboard: (id, updates) =>
        set((state) => ({
          whiteboards: state.whiteboards.map((w) =>
            w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w
          ),
        })),
      deleteWhiteboard: (id) =>
        set((state) => ({
          whiteboards: state.whiteboards.filter((w) => w.id !== id),
          currentWhiteboardId: state.currentWhiteboardId === id ? null : state.currentWhiteboardId,
        })),
      setCurrentWhiteboard: (id) => set({ currentWhiteboardId: id }),
      setWhiteboardMode: (isActive) => set({ isWhiteboardMode: isActive }),
      addWhiteboardAnnotation: (whiteboardId, annotation) =>
        set((state) => ({
          whiteboards: state.whiteboards.map((w) =>
            w.id === whiteboardId
              ? { ...w, annotations: [...w.annotations, annotation], updatedAt: Date.now() }
              : w
          ),
        })),
      removeWhiteboardAnnotation: (whiteboardId, annotationId) =>
        set((state) => ({
          whiteboards: state.whiteboards.map((w) =>
            w.id === whiteboardId
              ? { ...w, annotations: w.annotations.filter((a) => a.id !== annotationId), updatedAt: Date.now() }
              : w
          ),
        })),

      // Tools
      setCurrentTool: (tool) => set({ currentTool: tool }),
      updateToolSettings: (settings) =>
        set((state) => ({ toolSettings: { ...state.toolSettings, ...settings } })),

      // View
      setViewState: (viewState) =>
        set((state) => ({ viewState: { ...state.viewState, ...viewState } })),
      resetView: () => set({ viewState: defaultViewState }),

      // UI
      setToolbarMinimized: (minimized) => set({ isToolbarMinimized: minimized }),
      setLibraryMinimized: (minimized) => set({ isLibraryMinimized: minimized }),
      setToolbarPosition: (position) => set({ toolbarPosition: position }),
      setLibraryPosition: (position) => set({ libraryPosition: position }),

      // Initialize demo content
      initializeDemoContent: () => {
        const { books } = get()
        if (books.length === 0) {
          const exampleBooks = [
            createExampleBook1(),
            createExampleBook2(),
            createExampleBook3(),
            createExampleBook4(),
            createEditableDemoBook(),
          ]
          set({ 
            books: exampleBooks, 
            currentBookId: exampleBooks[0].id,
            currentPageIndex: 0,
          })
        }
      },
    }),
    {
      name: 'aulas-interativas-storage',
      partialize: (state) => ({
        books: state.books,
        whiteboards: state.whiteboards,
        toolSettings: state.toolSettings,
        toolbarPosition: state.toolbarPosition,
        libraryPosition: state.libraryPosition,
      }),
    }
  )
)
