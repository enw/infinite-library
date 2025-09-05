/**
 * API Route: Generate Table of Contents
 * POST /api/generate-toc
 * Generates a table of contents based on user specifications
 */

import { NextRequest, NextResponse } from 'next/server'
import { Book, BookFormData } from '@/types/book'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { era, subject, length }: BookFormData = body

    // Validate required fields
    if (!era || !subject || !length) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: era, subject, length' 
        },
        { status: 400 }
      )
    }

    // Validate era range (1500-2200)
    if (era < 1500 || era > 2200) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Era must be between 1500 and 2200' 
        },
        { status: 400 }
      )
    }

    // Validate length option
    const validLengths = ['short', 'medium', 'long']
    if (!validLengths.includes(length)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Length must be one of: short, medium, long' 
        },
        { status: 400 }
      )
    }

    // Generate chapter count based on length
    const chapterCounts = {
      short: { min: 5, max: 8 },
      medium: { min: 10, max: 15 },
      long: { min: 15, max: 25 }
    }
    
    const { min, max } = chapterCounts[length as keyof typeof chapterCounts]
    const chapterCount = min + Math.floor(Math.random() * (max - min + 1))

    // Generate mock table of contents
    const generateChapterTitles = (era: number, subject: string, count: number) => {
      const baseTitles = [
        'Introduction',
        'Historical Context',
        'Foundational Principles',
        'Key Developments',
        'Cultural Impact',
        'Economic Factors',
        'Social Structures',
        'Technological Advances',
        'Political Landscape',
        'Religious Influences',
        'Artistic Expression',
        'Scientific Progress',
        'Educational Systems',
        'Daily Life',
        'Gender Roles',
        'Class Structure',
        'Urban Development',
        'Rural Communities',
        'International Relations',
        'Trade and Commerce',
        'Military Organization',
        'Legal Systems',
        'Philosophical Thought',
        'Literary Traditions',
        'Conclusion'
      ]

      // Select appropriate titles based on era and subject
      const selectedTitles = baseTitles.slice(0, count)
      
      // Add era-specific context to titles
      return selectedTitles.map((title, index) => ({
        id: `chapter-${index + 1}`,
        title: `${title} in ${era}s ${subject}`,
        content: '', // Will be generated when chapter is clicked
        wordCount: 0,
        estimatedReadingTime: 0,
        generatedAt: ''
      }))
    }

    const tableOfContents = generateChapterTitles(era, subject, chapterCount)

    // Create book object
    const book: Book = {
      id: `book-${Date.now()}`,
      metadata: {
        id: `book-${Date.now()}`,
        era,
        subject,
        length,
        generatedAt: new Date().toISOString()
      },
      tableOfContents,
      currentChapterId: tableOfContents[0]?.id || '',
      createdAt: new Date().toISOString()
    }

    return NextResponse.json({
      success: true,
      data: book
    })

  } catch (error) {
    console.error('TOC generation error:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to generate table of contents' 
      },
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
