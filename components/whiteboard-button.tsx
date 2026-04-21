"use client"

import { useAppStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { PresentationIcon } from 'lucide-react'

export function WhiteboardButton() {
  const { setWhiteboardMode } = useAppStore()
  
  return (
    <Button
      variant="outline"
      onClick={() => setWhiteboardMode(true)}
      className="fixed bottom-6 left-6 z-40 shadow-lg"
    >
      <PresentationIcon className="mr-2 h-4 w-4" />
      Quadro Branco
    </Button>
  )
}
