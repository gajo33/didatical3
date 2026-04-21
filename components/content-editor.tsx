"use client"

import { useState, useCallback, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Type,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Image,
  Square,
  Sparkles,
  Save,
  X,
  Plus,
  Trash2,
  Copy,
  FileText,
  Wand2,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  Bot,
  Upload,
  Video,
  FilePlus,
  Edit,
} from 'lucide-react'
import type { Page } from '@/lib/types'

const generateId = () => Math.random().toString(36).substring(2, 15)

// Parse HTML content back into blocks for editing
const parseHtmlToBlocks = (html: string): ContentBlock[] => {
  const blocks: ContentBlock[] = []
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  
  const processNode = (node: Element) => {
    const tagName = node.tagName.toLowerCase()
    
    if (tagName === 'h1') {
      blocks.push({ id: generateId(), type: 'heading1', content: node.textContent || '' })
    } else if (tagName === 'h2') {
      blocks.push({ id: generateId(), type: 'heading2', content: node.textContent || '' })
    } else if (tagName === 'p') {
      blocks.push({ id: generateId(), type: 'paragraph', content: node.textContent || '' })
    } else if (tagName === 'ul') {
      const items = Array.from(node.querySelectorAll('li')).map(li => li.textContent || '').join('\n')
      blocks.push({ id: generateId(), type: 'list', content: items })
    } else if (tagName === 'ol') {
      const items = Array.from(node.querySelectorAll('li')).map(li => li.textContent || '').join('\n')
      blocks.push({ id: generateId(), type: 'ordered-list', content: items })
    } else if (tagName === 'hr') {
      blocks.push({ id: generateId(), type: 'divider', content: '' })
    } else if (tagName === 'img') {
      blocks.push({ id: generateId(), type: 'image', content: node.getAttribute('src') || '' })
    } else if (tagName === 'video') {
      blocks.push({ id: generateId(), type: 'video', content: node.getAttribute('src') || '' })
    } else if (tagName === 'div') {
      // Check for images or videos inside divs
      const img = node.querySelector('img')
      const video = node.querySelector('video')
      if (img) {
        blocks.push({ id: generateId(), type: 'image', content: img.getAttribute('src') || '' })
      } else if (video) {
        blocks.push({ id: generateId(), type: 'video', content: video.getAttribute('src') || '' })
      } else {
        // Process children
        Array.from(node.children).forEach(child => processNode(child as Element))
      }
    }
  }
  
  // Start processing from body
  Array.from(doc.body.children).forEach(child => processNode(child as Element))
  
  return blocks
}

interface ContentEditorProps {
  isOpen: boolean
  onClose: () => void
}

interface ContentBlock {
  id: string
  type: 'heading1' | 'heading2' | 'paragraph' | 'list' | 'ordered-list' | 'image' | 'video' | 'video-url' | 'divider'
  content: string
}

export function ContentEditor({ isOpen, onClose }: ContentEditorProps) {
  const [activeTab, setActiveTab] = useState<'visual' | 'paste' | 'ai'>('visual')
  const [blocks, setBlocks] = useState<ContentBlock[]>([])
  const [pastedContent, setPastedContent] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiGeneratedContent, setAiGeneratedContent] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [editingPageId, setEditingPageId] = useState<string | null>(null)
  
  const {
    books,
    currentBookId,
    currentPageIndex,
    updatePage,
    addPage,
    setCurrentPageIndex,
  } = useAppStore()
  
  const currentBook = books.find(b => b.id === currentBookId)
  const currentPage = currentBook?.pages[currentPageIndex]
  const isBookEditable = currentBook?.isEditable ?? false
  
  // Get all pages from current book for editing
  const editablePages = currentBook?.pages ?? []
  
  // Load current page content when opening or when editing page changes
  useEffect(() => {
    if (isOpen && currentPage) {
      setBlocks([])
      setPastedContent('')
      setAiGeneratedContent('')
      setEditingPageId(currentPage.id)
    }
  }, [isOpen, currentPage])
  
  // Handle page selection for editing
  const handlePageSelect = (pageId: string) => {
    const pageIndex = currentBook?.pages.findIndex(p => p.id === pageId) ?? -1
    if (pageIndex >= 0) {
      setCurrentPageIndex(pageIndex)
      setEditingPageId(pageId)
    }
  }
  
  const addBlock = (type: ContentBlock['type']) => {
    const newBlock: ContentBlock = {
      id: generateId(),
      type,
      content: '',
    }
    setBlocks(prev => [...prev, newBlock])
  }
  
  const updateBlock = (id: string, content: string) => {
    setBlocks(prev => prev.map(block => 
      block.id === id ? { ...block, content } : block
    ))
  }
  
  const removeBlock = (id: string) => {
    setBlocks(prev => prev.filter(block => block.id !== id))
  }
  
  const moveBlock = (id: string, direction: 'up' | 'down') => {
    const index = blocks.findIndex(b => b.id === id)
    if (index === -1) return
    
    const newIndex = direction === 'up' ? index - 1 : index + 1
    if (newIndex < 0 || newIndex >= blocks.length) return
    
    const newBlocks = [...blocks]
    const [removed] = newBlocks.splice(index, 1)
    newBlocks.splice(newIndex, 0, removed)
    setBlocks(newBlocks)
  }
  
  // Handle file upload (image or video)
  const handleFileUpload = (type: 'image' | 'video') => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = type === 'image' ? 'image/*' : 'video/*'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        // Create object URL for better performance with large files
        const objectUrl = URL.createObjectURL(file)
        const newBlock: ContentBlock = {
          id: generateId(),
          type,
          content: objectUrl,
        }
        setBlocks(prev => [...prev, newBlock])
      }
    }
    input.click()
  }
  
  // Add video URL block (YouTube, Vimeo, or direct URL)
  const addVideoUrlBlock = () => {
    const newBlock: ContentBlock = {
      id: generateId(),
      type: 'video-url',
      content: '',
    }
    setBlocks(prev => [...prev, newBlock])
  }
  
  // Convert YouTube/Vimeo URLs to embed URLs
  const getEmbedUrl = (url: string): string => {
    // YouTube patterns
    const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`
    }
    
    // Vimeo patterns
    const vimeoMatch = url.match(/(?:vimeo\.com\/)(\d+)/)
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`
    }
    
    // Return original URL if no match (direct video URL)
    return url
  }
  
  // Check if URL is an embed (YouTube/Vimeo)
  const isEmbedUrl = (url: string): boolean => {
    return /youtube\.com|youtu\.be|vimeo\.com/.test(url)
  }
  
  // Handle creating a new empty page
  const handleCreateNewPage = () => {
    if (!currentBook || !isBookEditable) return
    
    const newPage: Page = {
      id: generateId(),
      content: `<div class="book-page-content">
        <h1 class="text-3xl font-bold text-primary mb-6">Nova Pagina</h1>
        <p class="text-lg leading-relaxed mb-4">Comece a editar esta pagina...</p>
      </div>`,
      annotations: [],
      textBoxes: [],
      stickyNotes: [],
    }
    addPage(currentBook.id, newPage)
    
    // Switch to the new page
    const newPageIndex = currentBook.pages.length // The new page will be at this index
    setCurrentPageIndex(newPageIndex)
    setEditingPageId(newPage.id)
  }
  
  // Load existing page content into the editor
  const handleLoadExistingContent = () => {
    if (!currentPage || !isBookEditable) return
    
    const parsedBlocks = parseHtmlToBlocks(currentPage.content)
    if (parsedBlocks.length > 0) {
      setBlocks(parsedBlocks)
      setActiveTab('visual')
    } else {
      // If parsing didn't work well, load into paste tab
      const textContent = currentPage.content
        .replace(/<[^>]*>/g, '\n')
        .replace(/\n\s*\n/g, '\n\n')
        .trim()
      setPastedContent(textContent)
      setActiveTab('paste')
    }
  }
  
  const generateHtmlFromBlocks = useCallback(() => {
    return `<div class="book-page-content">
      ${blocks.map(block => {
        switch (block.type) {
          case 'heading1':
            return `<h1 class="text-3xl font-bold text-primary mb-6">${block.content}</h1>`
          case 'heading2':
            return `<h2 class="text-2xl font-semibold mt-6 mb-4">${block.content}</h2>`
          case 'paragraph':
            return `<p class="text-lg leading-relaxed mb-4">${block.content}</p>`
          case 'list':
            return `<ul class="list-disc pl-6 space-y-2 mb-4">${
              block.content.split('\n').map(item => `<li>${item}</li>`).join('')
            }</ul>`
          case 'ordered-list':
            return `<ol class="list-decimal pl-6 space-y-2 mb-4">${
              block.content.split('\n').map(item => `<li>${item}</li>`).join('')
            }</ol>`
          case 'image':
            return `<div class="my-6 text-center"><img src="${block.content}" alt="Imagem" class="max-w-full rounded-lg shadow-md" /></div>`
          case 'video':
            return `<div class="my-6"><video src="${block.content}" controls class="max-w-full rounded-lg shadow-md mx-auto"></video></div>`
          case 'video-url':
            if (isEmbedUrl(block.content)) {
              return `<div class="my-6"><iframe src="${getEmbedUrl(block.content)}" class="w-full aspect-video rounded-lg shadow-md mx-auto" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`
            }
            return `<div class="my-6"><video src="${block.content}" controls class="max-w-full rounded-lg shadow-md mx-auto"></video></div>`
          case 'divider':
            return `<hr class="my-8 border-border" />`
          default:
            return ''
        }
      }).join('\n')}
    </div>`
  }, [blocks])
  
  const generateHtmlFromPasted = useCallback(() => {
    const paragraphs = pastedContent.split('\n\n').filter(p => p.trim())
    return `<div class="book-page-content">
      ${paragraphs.map(p => {
        const trimmed = p.trim()
        if (trimmed.length < 60 && !trimmed.match(/[.!?]$/)) {
          return `<h2 class="text-2xl font-semibold mt-6 mb-4">${trimmed}</h2>`
        }
        return `<p class="text-lg leading-relaxed mb-4">${trimmed}</p>`
      }).join('\n')}
    </div>`
  }, [pastedContent])
  
  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) return
    
    setIsGenerating(true)
    
    try {
      const response = await fetch('/api/generate-content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: aiPrompt,
        }),
      })
      
      if (!response.ok) {
        throw new Error('Erro ao gerar conteudo')
      }
      
      const data = await response.json()
      setAiGeneratedContent(data.content)
    } catch (error) {
      console.error('Error generating content:', error)
      setAiGeneratedContent(`
        <div class="book-page-content">
          <h1 class="text-3xl font-bold text-primary mb-6">Conteudo Gerado</h1>
          <p class="text-lg leading-relaxed mb-4">
            A API de geracao de conteudo nao esta configurada ainda.
          </p>
          <div class="bg-muted p-4 rounded-lg">
            <p class="text-sm text-muted-foreground">
              O prompt que voce usou foi: "${aiPrompt}"
            </p>
            <p class="text-sm text-muted-foreground mt-2">
              Quando a API estiver configurada no Netlify, o conteudo sera gerado automaticamente.
            </p>
          </div>
        </div>
      `)
    } finally {
      setIsGenerating(false)
    }
  }
  
  // Check if there's content to save
  const hasContentToSave = () => {
    if (activeTab === 'visual') {
      return blocks.length > 0 && blocks.some(b => b.content.trim() !== '' || b.type === 'divider' || (b.type === 'image' || b.type === 'video' || b.type === 'video-url') && b.content)
    } else if (activeTab === 'paste') {
      return pastedContent.trim() !== ''
    } else if (activeTab === 'ai') {
      return aiGeneratedContent.trim() !== ''
    }
    return false
  }
  
  const handleSave = () => {
    if (!currentBook || !currentPage || !isBookEditable) return
    
    let content = ''
    
    if (activeTab === 'visual') {
      content = generateHtmlFromBlocks()
    } else if (activeTab === 'paste') {
      content = generateHtmlFromPasted()
    } else if (activeTab === 'ai' && aiGeneratedContent) {
      content = aiGeneratedContent
    }
    
    if (content) {
      updatePage(currentBook.id, currentPage.id, { content })
    }
    
    onClose()
  }
  
  const handleAddAsNewPage = () => {
    if (!currentBook || !isBookEditable) return
    
    let content = ''
    
    if (activeTab === 'visual') {
      content = generateHtmlFromBlocks()
    } else if (activeTab === 'paste') {
      content = generateHtmlFromPasted()
    } else if (activeTab === 'ai' && aiGeneratedContent) {
      content = aiGeneratedContent
    }
    
    if (content) {
      const newPage: Page = {
        id: generateId(),
        content,
        annotations: [],
        textBoxes: [],
        stickyNotes: [],
      }
      addPage(currentBook.id, newPage)
    }
    
    onClose()
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw] h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Editor de Conteudo
          </DialogTitle>
          <DialogDescription>
            {isBookEditable ? (
              'Crie ou edite o conteudo da pagina usando o editor visual, colando texto ou gerando com IA.'
            ) : (
              'Este livro e apenas para visualizacao. Crie um novo livro para editar conteudo.'
            )}
          </DialogDescription>
        </DialogHeader>
        
        {/* Page selector and create button for editable books */}
        {isBookEditable && (
          <div className="flex items-center gap-2 pb-2 border-b flex-wrap">
            <span className="text-sm font-medium">Editar pagina:</span>
            <Select value={editingPageId ?? ''} onValueChange={handlePageSelect}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Selecione uma pagina" />
              </SelectTrigger>
              <SelectContent>
                {editablePages.map((page, index) => (
                  <SelectItem key={page.id} value={page.id}>
                    Pagina {index + 1}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={handleLoadExistingContent}>
              <Edit className="mr-1 h-4 w-4" />
              Carregar Conteudo Atual
            </Button>
            <Button variant="outline" size="sm" onClick={handleCreateNewPage}>
              <FilePlus className="mr-1 h-4 w-4" />
              Nova Pagina
            </Button>
          </div>
        )}
        
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="visual" className="flex items-center gap-2">
              <Square className="h-4 w-4" />
              Visual
            </TabsTrigger>
            <TabsTrigger value="paste" className="flex items-center gap-2">
              <Copy className="h-4 w-4" />
              Colar Texto
            </TabsTrigger>
            <TabsTrigger value="ai" className="flex items-center gap-2">
              <Bot className="h-4 w-4" />
              IA
            </TabsTrigger>
          </TabsList>
          
          {/* Visual Editor */}
          <TabsContent value="visual" className="flex-1 overflow-auto mt-4">
            <div className="space-y-4">
              {/* Add block buttons */}
              <div className="flex flex-wrap gap-2 p-3 bg-muted rounded-lg">
                <Button variant="outline" size="sm" onClick={() => addBlock('heading1')}>
                  <Heading1 className="mr-1 h-4 w-4" /> Titulo
                </Button>
                <Button variant="outline" size="sm" onClick={() => addBlock('heading2')}>
                  <Heading2 className="mr-1 h-4 w-4" /> Subtitulo
                </Button>
                <Button variant="outline" size="sm" onClick={() => addBlock('paragraph')}>
                  <Type className="mr-1 h-4 w-4" /> Paragrafo
                </Button>
                <Button variant="outline" size="sm" onClick={() => addBlock('list')}>
                  <List className="mr-1 h-4 w-4" /> Lista
                </Button>
                <Button variant="outline" size="sm" onClick={() => addBlock('ordered-list')}>
                  <ListOrdered className="mr-1 h-4 w-4" /> Lista Numerada
                </Button>
                <div className="w-px h-6 bg-border self-center" />
                <Button variant="outline" size="sm" onClick={() => addBlock('image')}>
                  <Image className="mr-1 h-4 w-4" /> URL Imagem
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleFileUpload('image')}>
                  <Upload className="mr-1 h-4 w-4" /> Carregar Imagem
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleFileUpload('video')}>
                  <Video className="mr-1 h-4 w-4" /> Carregar Video
                </Button>
                <Button variant="outline" size="sm" onClick={addVideoUrlBlock}>
                  <Video className="mr-1 h-4 w-4" /> URL Video
                </Button>
              </div>
              
              {/* Blocks */}
              <div className="space-y-3">
                {blocks.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <p>Clique nos botoes acima para adicionar elementos</p>
                    <p className="text-xs mt-2">Adicione titulos, paragrafos, imagens ou videos para criar sua pagina</p>
                  </div>
                ) : (
                  blocks.map((block, index) => (
                    <div key={block.id} className="group relative border rounded-lg p-3">
                      <div className="flex items-start gap-2">
                        {/* Move buttons - inside the card */}
                        <div className="flex flex-col gap-1 pt-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => moveBlock(block.id, 'up')}
                            disabled={index === 0}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => moveBlock(block.id, 'down')}
                            disabled={index === blocks.length - 1}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <span className="text-xs font-medium text-muted-foreground uppercase shrink-0 pt-2">
                          {block.type === 'heading1' && 'Titulo'}
                          {block.type === 'heading2' && 'Subtitulo'}
                          {block.type === 'paragraph' && 'Paragrafo'}
                          {block.type === 'list' && 'Lista'}
                          {block.type === 'ordered-list' && 'Lista Num.'}
                          {block.type === 'image' && 'Imagem'}
                          {block.type === 'video' && 'Video'}
                          {block.type === 'video-url' && 'URL Video'}
                        </span>
                        
                        <div className="flex-1">
                          {block.type === 'paragraph' || block.type === 'list' || block.type === 'ordered-list' ? (
                            <Textarea
                              value={block.content}
                              onChange={(e) => updateBlock(block.id, e.target.value)}
                              placeholder={block.type.includes('list') ? 'Um item por linha...' : 'Digite o texto...'}
                              className="min-h-[80px]"
                            />
                          ) : block.type === 'image' && (block.content.startsWith('data:') || block.content.startsWith('blob:')) ? (
                            <div className="space-y-2">
                              <img src={block.content} alt="Preview" className="max-h-32 rounded border" />
                              <p className="text-xs text-muted-foreground">Imagem carregada do computador</p>
                            </div>
                          ) : block.type === 'video' && (block.content.startsWith('data:') || block.content.startsWith('blob:')) ? (
                            <div className="space-y-2">
                              <video src={block.content} controls className="max-h-32 rounded border" />
                              <p className="text-xs text-muted-foreground">Video carregado do computador</p>
                            </div>
                          ) : block.type === 'video-url' ? (
                            <div className="space-y-2">
                              <Input
                                value={block.content}
                                onChange={(e) => updateBlock(block.id, e.target.value)}
                                placeholder="https://www.youtube.com/watch?v=... ou URL do video"
                              />
                              {block.content && isEmbedUrl(block.content) && (
                                <div className="mt-2">
                                  <iframe 
                                    src={getEmbedUrl(block.content)} 
                                    className="w-full aspect-video rounded border max-h-48"
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                  />
                                  <p className="text-xs text-muted-foreground mt-1">Pre-visualizacao do video</p>
                                </div>
                              )}
                              {block.content && !isEmbedUrl(block.content) && (
                                <p className="text-xs text-muted-foreground">URL de video direta - sera exibido como player de video</p>
                              )}
                            </div>
                          ) : (
                            <Input
                              value={block.content}
                              onChange={(e) => updateBlock(block.id, e.target.value)}
                              placeholder={block.type === 'image' ? 'https://...' : 'Digite o texto...'}
                            />
                          )}
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => removeBlock(block.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </TabsContent>
          
          {/* Paste Content */}
          <TabsContent value="paste" className="flex-1 overflow-auto mt-4">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Cole seu texto abaixo. Paragrafos separados por linhas em branco serao formatados automaticamente.
              </p>
              <Textarea
                value={pastedContent}
                onChange={(e) => setPastedContent(e.target.value)}
                placeholder="Cole seu conteudo aqui..."
                className="min-h-[400px] h-full font-mono text-sm"
              />
            </div>
          </TabsContent>
          
          {/* AI Generation */}
          <TabsContent value="ai" className="flex-1 overflow-auto mt-4">
            <div className="space-y-4">
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span className="font-medium">Geracao com IA</span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Descreva o conteudo que voce deseja gerar. A IA criara o material automaticamente.
                </p>
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ex: Crie uma aula sobre o sistema solar com introducao, topicos principais e conclusao..."
                  className="min-h-[120px]"
                />
                <Button onClick={handleGenerateAI} disabled={isGenerating || !aiPrompt.trim()}>
                  {isGenerating ? (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                      Gerando...
                    </>
                  ) : (
                    <>
                      <Wand2 className="mr-2 h-4 w-4" />
                      Gerar Conteudo
                    </>
                  )}
                </Button>
              </div>
              
              {aiGeneratedContent && (
                <div className="border rounded-lg p-4 bg-card flex-1 overflow-auto">
                  <p className="text-sm font-medium mb-2">Pre-visualizacao:</p>
                  <div 
                    className="prose prose-sm max-w-none max-h-[300px] overflow-auto"
                    dangerouslySetInnerHTML={{ __html: aiGeneratedContent }}
                  />
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
        
        <DialogFooter className="mt-4 flex-wrap gap-2 items-center">
          {isBookEditable && hasContentToSave() && (
            <span className="text-xs text-green-600 mr-auto">
              Conteudo pronto para salvar
            </span>
          )}
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" />
            Cancelar
          </Button>
          {isBookEditable ? (
            <>
              <Button 
                variant="outline" 
                onClick={handleAddAsNewPage}
                disabled={!hasContentToSave()}
              >
                <Plus className="mr-2 h-4 w-4" />
                Adicionar como Nova Pagina
              </Button>
              <Button 
                onClick={handleSave}
                disabled={!hasContentToSave()}
              >
                <Save className="mr-2 h-4 w-4" />
                Salvar na Pagina Atual
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Selecione um livro editavel para salvar conteudo
            </p>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
