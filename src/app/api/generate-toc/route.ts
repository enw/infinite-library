/**
 * API Route: Generate Table of Contents
 * POST /api/generate-toc
 * Generates a table of contents based on user specifications using LLM
 */

import { NextRequest, NextResponse } from 'next/server'
import { Book, BookFormData, Chapter } from '@/types/book'
import { llmClient } from '@/lib/llm-client'
import { promptEngineer } from '@/lib/prompt-engineering'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { era, subject, length }: BookFormData = body

    // Validate input
    const validation = validateTOCRequest(body)
    if (!validation.isValid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      )
    }

    // Create prompt context
    const promptContext = promptEngineer.createPromptContext({ era, subject, length })
    
    // Generate TOC prompt
    const tocPrompt = promptEngineer.generateTOCPrompt(promptContext)

    // Generate table of contents using LLM
    const llmResponse = await llmClient.generateCompletion({
      messages: [
        { role: 'system', content: tocPrompt.systemPrompt },
        { role: 'user', content: tocPrompt.userPrompt }
      ],
      temperature: 0.7,
      maxTokens: 2000
    })

    // Parse the generated content to extract chapters
    const chapters = parseTOCResponse(llmResponse.content, promptContext)
    
    // Create book object with correct structure
    const book: Book = {
      id: `book-${Date.now()}`,
      metadata: {
        era,
        subject,
        length,
        generatedAt: new Date().toISOString(),
        id: `book-${Date.now()}`
      },
      tableOfContents: chapters,
      createdAt: new Date().toISOString()
    }

    return NextResponse.json({ success: true, data: book })
  } catch (error) {
    console.error('TOC generation error:', error)
    
    // Handle specific LLM errors
    if (error instanceof Error && error.name === 'LLMError') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'AI service temporarily unavailable. Please try again later.',
          details: error.message 
        },
        { status: 503 }
      )
    }

    return NextResponse.json(
      { success: false, error: 'Failed to generate table of contents' },
      { status: 500 }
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

/**
 * Validates the TOC generation request
 * @param body - Request body
 * @returns Validation result
 */
function validateTOCRequest(body: any): { isValid: boolean; error?: string } {
  const { era, subject, length } = body

  if (!era || !subject || !length) {
    return { isValid: false, error: 'Missing required fields: era, subject, and length are required' }
  }

  // Validate era range
  if (typeof era !== 'number' || era < 1500 || era > 2200) {
    return { isValid: false, error: 'Era must be a number between 1500 and 2200' }
  }

  // Validate subject
  if (typeof subject !== 'string' || subject.trim().length < 3 || subject.trim().length > 100) {
    return { isValid: false, error: 'Subject must be a string between 3 and 100 characters' }
  }

  // Validate length option
  const validLengths = ['short', 'medium', 'long']
  if (!validLengths.includes(length)) {
    return { isValid: false, error: 'Length must be one of: short, medium, long' }
  }

  return { isValid: true }
}

/**
 * Parses the LLM response to extract chapter information
 * @param content - LLM response content
 * @param context - Prompt context
 * @returns Array of chapters
 */
function parseTOCResponse(content: string, context: any): Chapter[] {
  const chapters: Chapter[] = []
  const lines = content.split('\n').filter(line => line.trim())
  
  let chapterNumber = 1
  let currentChapter: Partial<Chapter> = {}

  for (const line of lines) {
    const trimmedLine = line.trim()
    
    // Skip empty lines and headers
    if (!trimmedLine || trimmedLine.startsWith('#') || trimmedLine.startsWith('Table of Contents')) {
      continue
    }

    // Check if this line looks like a chapter title
    const chapterMatch = trimmedLine.match(/^(?:Chapter\s+\d+[:\-\.]?\s*)?(.+?)(?:\s*[-–—]\s*(.+))?$/)
    
    if (chapterMatch) {
      // If we have a previous chapter, save it
      if (currentChapter.title) {
        chapters.push({
          id: `chapter-${chapterNumber}`,
          title: currentChapter.title,
          description: currentChapter.description || generateDefaultDescription(currentChapter.title, context),
          wordCount: estimateWordCount(context.bookLength),
          estimatedReadingTime: estimateReadingTime(estimateWordCount(context.bookLength))
        })
        chapterNumber++
      }

      // Start new chapter
      currentChapter = {
        title: chapterMatch[1].trim(),
        description: chapterMatch[2]?.trim() || ''
      }
    } else if (currentChapter.title && trimmedLine.length > 10) {
      // This might be a description line
      if (!currentChapter.description) {
        currentChapter.description = trimmedLine
      } else {
        currentChapter.description += ' ' + trimmedLine
      }
    }
  }

  // Add the last chapter
  if (currentChapter.title) {
    chapters.push({
      id: `chapter-${chapterNumber}`,
      title: currentChapter.title,
      description: currentChapter.description || generateDefaultDescription(currentChapter.title, context),
      wordCount: estimateWordCount(context.bookLength),
      estimatedReadingTime: estimateReadingTime(estimateWordCount(context.bookLength))
    })
  }

  // If no chapters were parsed, create fallback chapters
  if (chapters.length === 0) {
    return createFallbackChapters(context)
  }

  return chapters
}

/**
 * Generates a default description for a chapter
 * @param title - Chapter title
 * @param context - Prompt context
 * @returns Default description
 */
function generateDefaultDescription(title: string, context: any): string {
  return `An exploration of ${title} during the ${context.era.name} era, examining its historical significance and contemporary understanding within the context of ${context.subject}.`
}

/**
 * Estimates word count based on book length
 * @param length - Book length
 * @returns Estimated word count
 */
function estimateWordCount(length: 'short' | 'medium' | 'long'): number {
  const baseCounts = {
    short: 1500,
    medium: 2500,
    long: 3500
  }
  
  // Add some variation
  const variation = Math.floor(Math.random() * 500) - 250
  return Math.max(1000, baseCounts[length] + variation)
}

/**
 * Estimates reading time based on word count
 * @param wordCount - Word count
 * @returns Reading time in minutes
 */
function estimateReadingTime(wordCount: number): number {
  const wordsPerMinute = 200
  return Math.max(1, Math.ceil(wordCount / wordsPerMinute))
}

/**
 * Creates fallback chapters if parsing fails
 * @param context - Prompt context
 * @returns Array of fallback chapters
 */
function createFallbackChapters(context: any): Chapter[] {
  const chapterCounts: Record<string, number> = {
    short: 6,
    medium: 12,
    long: 18
  }

  const count = chapterCounts[context.bookLength] || 12
  const chapters: Chapter[] = []

  for (let i = 1; i <= count; i++) {
    chapters.push({
      id: `chapter-${i}`,
      title: `Chapter ${i}: ${context.subject} in Historical Context`,
      description: `An exploration of ${context.subject} during the ${context.era.name} era, examining its historical significance and contemporary understanding.`,
      wordCount: estimateWordCount(context.bookLength),
      estimatedReadingTime: estimateReadingTime(estimateWordCount(context.bookLength))
    })
  }

  return chapters
}
