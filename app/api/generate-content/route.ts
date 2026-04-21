import { NextResponse } from 'next/server'

// This API route is prepared for integration with an external AI service
// To configure on Netlify, set the following environment variables:
// - AI_API_URL: The URL of your AI API endpoint (e.g., OpenAI, your own backend, etc.)
// - AI_API_KEY: Your API key for the AI service

const SYSTEM_PROMPT = `Voce e um assistente educacional que cria conteudo didatico em HTML formatado.
Ao criar conteudo, use as seguintes classes CSS:
- Titulos principais: <h1 class="text-3xl font-bold text-primary mb-6">
- Subtitulos: <h2 class="text-2xl font-semibold mt-6 mb-4">
- Paragrafos: <p class="text-lg leading-relaxed mb-4">
- Listas: <ul class="list-disc pl-6 space-y-2 mb-4"> com <li>
- Destaques: <div class="bg-muted p-4 rounded-lg mb-4">
- Dicas: <div class="bg-primary/10 p-4 rounded-lg mb-4">

Envolva todo o conteudo em: <div class="book-page-content">

Crie conteudo educacional claro, bem estruturado e envolvente.`

export async function POST(request: Request) {
  try {
    const { prompt } = await request.json()
    
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }
    
    // Check for environment variables
    const aiApiUrl = process.env.AI_API_URL
    const aiApiKey = process.env.AI_API_KEY
    
    // If no API configured, return a placeholder response
    if (!aiApiUrl || !aiApiKey) {
      return NextResponse.json({
        content: `
          <div class="book-page-content">
            <h1 class="text-3xl font-bold text-primary mb-6">Configuracao Necessaria</h1>
            <p class="text-lg leading-relaxed mb-4">
              A API de geracao de conteudo com IA ainda nao esta configurada.
            </p>
            <div class="bg-muted p-4 rounded-lg mb-4">
              <p class="font-medium mb-2">Para configurar no Netlify:</p>
              <ol class="list-decimal pl-6 space-y-2">
                <li>Acesse as configuracoes do seu site no Netlify</li>
                <li>Va em "Environment variables"</li>
                <li>Adicione as variaveis:
                  <ul class="list-disc pl-6 mt-2">
                    <li><code>AI_API_URL</code> - URL da API (ex: https://api.openai.com/v1/chat/completions)</li>
                    <li><code>AI_API_KEY</code> - Sua chave de API</li>
                  </ul>
                </li>
                <li>Faca um redeploy do site</li>
              </ol>
            </div>
            <div class="bg-primary/10 p-4 rounded-lg">
              <p class="text-sm">
                <strong>Seu prompt foi:</strong> "${prompt}"
              </p>
              <p class="text-sm mt-2">
                Quando a API estiver configurada, o conteudo sera gerado automaticamente com base neste prompt.
              </p>
            </div>
          </div>
        `,
      })
    }
    
    // Call the configured AI API
    const response = await fetch(aiApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${aiApiKey}`,
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    })
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }))
      console.error('AI API error:', error)
      return NextResponse.json(
        { error: error.error?.message || 'Failed to generate content' },
        { status: response.status }
      )
    }
    
    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || ''
    
    return NextResponse.json({ content })
  } catch (error) {
    console.error('Error generating content:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
