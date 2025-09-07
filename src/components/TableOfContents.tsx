'use client'

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Book, Chapter } from '@/types/book'
import PromptDisplaySheet from './PromptDisplaySheet'

interface TableOfContentsProps {
  book: Book
  onChapterClick?: (chapter: Chapter) => void
  isLoading?: boolean
  error?: string | null
  promptData?: {
    systemPrompt: string
    userPrompt: string
    context?: {
      era: string
      subject: string
      bookLength: string
      targetAudience: string
      academicLevel: string
    }
  }
}

interface ChapterContent {
  [chapterId: string]: {
    content: string
    isLoading: boolean
    error: string | null
    promptData?: any
  }
}

export default function TableOfContents({ 
  book, 
  onChapterClick, 
  isLoading = false, 
  error = null,
  promptData
}: TableOfContentsProps) {
  const [chapterContent, setChapterContent] = useState<ChapterContent>({})
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(new Set())
  const [isPromptSheetOpen, setIsPromptSheetOpen] = useState(false)
  const [currentPromptData, setCurrentPromptData] = useState<any>(null)

  const handleChapterClick = async (chapter: Chapter) => {
    // Toggle chapter expansion
    const newExpanded = new Set(expandedChapters)
    if (expandedChapters.has(chapter.id)) {
      newExpanded.delete(chapter.id)
    } else {
      newExpanded.add(chapter.id)
    }
    setExpandedChapters(newExpanded)

    // Call parent callback
    if (onChapterClick) {
      onChapterClick(chapter)
    }
  }

  const handleGenerateContent = async (chapter: Chapter) => {
    if (!chapterContent[chapter.id] && !chapterContent[chapter.id]?.isLoading) {
      await generateChapterContent(chapter)
    }
  }

  const generateChapterContent = async (chapter: Chapter) => {
    // Set loading state
    setChapterContent(prev => ({
      ...prev,
      [chapter.id]: {
        content: '',
        isLoading: true,
        error: null,
        promptData: null
      }
    }))

    try {
      const response = await fetch('/api/generate-chapter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chapterId: chapter.id,
          title: chapter.title,
          era: book.metadata.era,
          subject: book.metadata.subject
        })
      })

      if (!response.ok) {
        throw new Error(`Failed to generate chapter: ${response.statusText}`)
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response body reader available')
      }

      const decoder = new TextDecoder()
      let content = ''
      let promptData = null

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.content) {
                content += data.content
              }
              if (data.promptData) {
                promptData = data.promptData
              }
              if (data.done) {
                setChapterContent(prev => ({
                  ...prev,
                  [chapter.id]: {
                    content,
                    isLoading: false,
                    error: null,
                    promptData
                  }
                }))
              }
            } catch (e) {
              // Ignore malformed JSON
            }
          }
        }
      }
    } catch (error) {
      setChapterContent(prev => ({
        ...prev,
        [chapter.id]: {
          content: '',
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to generate chapter'
        }
      }))
    }
  }

  const formatEra = (era: number) => {
    if (era >= 1500 && era < 1600) return 'Renaissance'
    if (era >= 1600 && era < 1700) return 'Baroque'
    if (era >= 1700 && era < 1800) return 'Enlightenment'
    if (era >= 1800 && era < 1900) return 'Victorian'
    if (era >= 1900 && era < 2000) return 'Modern'
    if (era >= 2000) return 'Contemporary'
    return 'Historical'
  }

  const getLengthDescription = (length: string) => {
    switch (length) {
      case 'short': return '5-8 chapters'
      case 'medium': return '10-15 chapters'
      case 'long': return '15-25 chapters'
      default: return 'Variable length'
    }
  }

  if (isLoading) {
    return (
      <div className="card">
        <div className="flex items-center justify-center p-8">
          <div className="loading-spinner"></div>
          <span className="ml-3 text-lg">Generating table of contents...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="error-state">
          <h2 className="text-xl font-bold mb-2">Error</h2>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Book Metadata */}
      <div className="card">
        <div className="border-b-2 border-black pb-4 mb-4">
          <h1 className="text-2xl font-bold mb-2">{book.metadata.subject}</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-semibold">Era:</span>
              <span className="ml-2">{formatEra(book.metadata.era)} ({book.metadata.era}s)</span>
            </div>
            <div>
              <span className="font-semibold">Subject:</span>
              <span className="ml-2">{book.metadata.subject}</span>
            </div>
            <div>
              <span className="font-semibold">Length:</span>
              <span className="ml-2">{getLengthDescription(book.metadata.length)}</span>
            </div>
          </div>
        </div>
        
        <div className="text-sm text-gray-600">
          <p>Generated on {new Date(book.createdAt).toLocaleDateString()}</p>
          <p>{book.tableOfContents.length} chapters • Estimated reading time: {book.tableOfContents.reduce((total, chapter) => total + (chapter.estimatedReadingTime || 0), 0)} minutes</p>
        </div>
      </div>

      {/* Table of Contents */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4 border-b-2 border-black pb-2">
          Table of Contents
        </h2>
        
        <div className="space-y-2">
          {book.tableOfContents.map((chapter, index) => (
            <div key={chapter.id} className="border border-gray-300">
              <button
                onClick={() => handleChapterClick(chapter)}
                className="w-full text-left p-4 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black transition-colors"
                aria-expanded={expandedChapters.has(chapter.id)}
                aria-controls={`chapter-content-${chapter.id}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      Chapter {index + 1}: <ReactMarkdown components={{
                        p: ({ children }) => <span>{children}</span>,
                        strong: ({ children }) => <strong>{children}</strong>,
                        em: ({ children }) => <em>{children}</em>
                      }}>{chapter.title}</ReactMarkdown>
                    </h3>
                    <div className="text-sm text-gray-600 mb-2">
                      <ReactMarkdown components={{
                        p: ({ children }) => <span>{children}</span>,
                        strong: ({ children }) => <strong>{children}</strong>,
                        em: ({ children }) => <em>{children}</em>
                      }}>{chapter.description}</ReactMarkdown>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <span>{chapter.wordCount?.toLocaleString() || '0'} words</span>
                      <span>{chapter.estimatedReadingTime || '0'} min read</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    {expandedChapters.has(chapter.id) ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    )}
                  </div>
                </div>
              </button>

              {/* Chapter Content */}
              {expandedChapters.has(chapter.id) && (
                <div 
                  id={`chapter-content-${chapter.id}`}
                  className="border-t border-gray-300 p-4 bg-gray-50"
                >
                  {chapterContent[chapter.id]?.isLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="loading-spinner"></div>
                      <span className="ml-3">Generating chapter content...</span>
                    </div>
                  ) : chapterContent[chapter.id]?.error ? (
                    <div className="error-state">
                      <p className="text-red-600">Error: {chapterContent[chapter.id].error}</p>
                      <button
                        onClick={() => generateChapterContent(chapter)}
                        className="btn-primary mt-2"
                      >
                        Retry
                      </button>
                    </div>
                  ) : chapterContent[chapter.id]?.content ? (
                    <div>
                      <div className="prose prose-sm max-w-none mb-4">
                        <ReactMarkdown>{chapterContent[chapter.id].content}</ReactMarkdown>
                      </div>
                      {chapterContent[chapter.id].promptData && (
                        <div className="flex justify-end">
                          <button
                            onClick={() => {
                              setCurrentPromptData(chapterContent[chapter.id].promptData)
                              setIsPromptSheetOpen(true)
                            }}
                            className="btn-secondary text-sm"
                          >
                            View Chapter Prompt
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p className="mb-4">Click to generate chapter content</p>
                      <button
                        onClick={() => handleGenerateContent(chapter)}
                        className="btn-primary"
                      >
                        Generate Content
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="card">
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => {
              const allExpanded = book.tableOfContents.every(chapter => expandedChapters.has(chapter.id))
              if (allExpanded) {
                setExpandedChapters(new Set())
              } else {
                setExpandedChapters(new Set(book.tableOfContents.map(chapter => chapter.id)))
              }
            }}
            className="btn-secondary"
          >
            {book.tableOfContents.every(chapter => expandedChapters.has(chapter.id)) 
              ? 'Collapse All' 
              : 'Expand All'
            }
          </button>
          
          <button
            onClick={() => {
              // Generate all chapters
              book.tableOfContents.forEach(chapter => {
                if (!chapterContent[chapter.id]) {
                  generateChapterContent(chapter)
                }
              })
            }}
            className="btn-primary"
            disabled={book.tableOfContents.some(chapter => chapterContent[chapter.id]?.isLoading)}
          >
            Generate All Chapters
          </button>

          {promptData && (
            <button
              onClick={() => {
                setCurrentPromptData(promptData)
                setIsPromptSheetOpen(true)
              }}
              className="btn-secondary"
            >
              View TOC Prompt
            </button>
          )}
        </div>
      </div>

      {/* Prompt Display Sheet */}
      <PromptDisplaySheet
        isOpen={isPromptSheetOpen}
        onClose={() => setIsPromptSheetOpen(false)}
        promptData={currentPromptData}
      />
    </div>
  )
}
