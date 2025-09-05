/**
 * API Route: Generate Chapter Content
 * POST /api/generate-chapter
 * Generates chapter content with streaming response
 */

import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { chapterId, title, era, subject } = body

    // Validate required fields
    if (!chapterId || !title || !era || !subject) {
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Missing required fields: chapterId, title, era, subject' 
        }),
        { 
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }
      )
    }

    // Create a streaming response
    const stream = new ReadableStream({
      start(controller) {
        // Send initial response
        const initialData = {
          type: 'start',
          chapterId,
          title,
          timestamp: new Date().toISOString()
        }
        controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(initialData)}\n\n`))

        // Simulate streaming content generation
        let wordCount = 0
        const targetWords = 2000 + Math.floor(Math.random() * 2000) // 2000-4000 words
        const words = [
          'The', 'historical', 'context', 'of', 'this', 'era', 'reveals', 'fascinating',
          'insights', 'into', 'the', 'development', 'of', 'human', 'civilization',
          'and', 'the', 'evolution', 'of', 'societal', 'structures', 'that', 'continue',
          'to', 'influence', 'our', 'modern', 'world', 'today.'
        ]

        const generateContent = () => {
          if (wordCount < targetWords) {
            // Generate a sentence
            const sentenceLength = 8 + Math.floor(Math.random() * 12)
            const sentence = Array.from({ length: sentenceLength }, () => 
              words[Math.floor(Math.random() * words.length)]
            ).join(' ') + '. '

            const chunkData = {
              type: 'content',
              content: sentence,
              wordCount: wordCount + sentenceLength,
              progress: Math.min((wordCount + sentenceLength) / targetWords * 100, 100)
            }

            controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(chunkData)}\n\n`))
            wordCount += sentenceLength

            // Continue generating with a small delay
            setTimeout(generateContent, 50 + Math.random() * 100)
          } else {
            // Send completion signal
            const finalData = {
              type: 'complete',
              chapterId,
              wordCount,
              estimatedReadingTime: Math.ceil(wordCount / 200),
              timestamp: new Date().toISOString()
            }
            controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(finalData)}\n\n`))
            controller.close()
          }
        }

        // Start content generation after a brief delay
        setTimeout(generateContent, 1000)
      }
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    })

  } catch (error) {
    console.error('Chapter generation error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: 'Failed to generate chapter content' 
      }),
      { 
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
