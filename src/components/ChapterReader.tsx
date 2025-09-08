'use client'

import { useState, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import { Book, Chapter } from '@/types/book'
import PromptDisplaySheet from './PromptDisplaySheet'

interface ChapterReaderProps {
  book: Book
  currentChapterId: string
  onChapterChange: (chapterId: string) => void
  onReturnToTOC: () => void
}

interface ChapterContent {
  content: string
  wordCount: number
  qualityScore?: number
  appropriatenessScore?: number
  suggestions?: string[]
  warnings?: string[]
  strengths?: string[]
  isValid?: boolean
  isLoading?: boolean
  error?: string
  promptData?: any
  thinking?: {
    message: string
    stage: string
    progress: number
    estimatedTime?: number
  }
}

export default function ChapterReader({
  book,
  currentChapterId,
  onChapterChange,
  onReturnToTOC
}: ChapterReaderProps) {
  const [chapterContent, setChapterContent] = useState<ChapterContent | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPromptSheetOpen, setIsPromptSheetOpen] = useState(false)

  const currentChapter = book.tableOfContents.find(chapter => chapter.id === currentChapterId)
  const currentChapterIndex = book.tableOfContents.findIndex(chapter => chapter.id === currentChapterId)
  const hasPreviousChapter = currentChapterIndex > 0
  const hasNextChapter = currentChapterIndex < book.tableOfContents.length - 1

  // Calculate reading time (assuming 200 words per minute)
  const calculateReadingTime = (wordCount: number): number => {
    return Math.ceil(wordCount / 200)
  }

  // Generate chapter content
  const generateChapterContent = useCallback(async () => {
    if (!currentChapter) return

    setIsLoading(true)
    setError(null)
    setChapterContent({
      content: '',
      wordCount: 0,
      isLoading: true
    })

    try {
      // Ensure title is at least 3 characters long
      const title = currentChapter.title && currentChapter.title.length >= 3 
        ? currentChapter.title 
        : `Chapter ${book.tableOfContents.findIndex(ch => ch.id === currentChapter.id) + 1}`
      
      const requestData = {
        chapterId: currentChapter.id,
        title: title,
        era: book.metadata.era,
        subject: book.metadata.subject
      }
      
      
      const response = await fetch('/api/generate-chapter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        throw new Error(`Failed to generate chapter: ${response.statusText}`)
      }

      if (!response.body) {
        throw new Error('No response body received')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulatedContent = ''
      let promptData: any = null
      let pendingThinkingContent = '' // Buffer for partial thinking tags
      let finalValidation: {
        isValid: boolean;
        issues?: string[];
        wordCount?: number;
        qualityScore?: number;
        appropriatenessScore?: number;
        suggestions?: string[];
        warnings?: string[];
        strengths?: string[];
        feedback?: string;
      } | null = null

      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6))
                
                if (data.thinking) {
                  // Handle structured thinking tokens
                  setChapterContent(prev => prev ? ({
                    ...prev,
                    thinking: {
                      message: data.message,
                      stage: data.stage,
                      progress: data.progress,
                      estimatedTime: data.estimatedTime
                    }
                  }) : null)
                } else if (data.content) {
                  // Handle content tokens - check for <think></think> tags
                  let contentToAdd = data.content
                  
                  // Add to pending buffer and check for complete thinking tags
                  pendingThinkingContent += contentToAdd
                  
                  // Check for complete <think></think> tags
                  const completeThinkMatch = pendingThinkingContent.match(/<think>([\s\S]*?)<\/think>/)
                  if (completeThinkMatch) {
                    const thinkingContent = completeThinkMatch[1].trim()
                    
                    // Show thinking content
                    setChapterContent(prev => prev ? ({
                      ...prev,
                      thinking: {
                        message: thinkingContent,
                        stage: 'Processing',
                        progress: 50,
                        estimatedTime: 90
                      }
                    }) : null)
                    
                    // Remove the complete thinking tag from pending buffer
                    pendingThinkingContent = pendingThinkingContent.replace(/<think>[\s\S]*?<\/think>/, '')
                  }
                  
                  // Check for opening <think> tag without closing tag (partial)
                  const openThinkMatch = pendingThinkingContent.match(/<think>([^<]*)$/)
                  if (openThinkMatch) {
                    const partialThinking = openThinkMatch[1]
                    if (partialThinking.trim()) {
                      setChapterContent(prev => prev ? ({
                        ...prev,
                        thinking: {
                          message: partialThinking + '...',
                          stage: 'Processing',
                          progress: 30,
                          estimatedTime: 90
                        }
                      }) : null)
                    }
                    // Don't add partial thinking content to accumulated content yet
                    return
                  }
                  
                  // Check for closing </think> tag (end of thinking)
                  if (pendingThinkingContent.includes('</think>')) {
                    // Remove everything up to and including </think>
                    const endThinkIndex = pendingThinkingContent.indexOf('</think>') + 8
                    pendingThinkingContent = pendingThinkingContent.substring(endThinkIndex)
                    // Clear thinking display
                    setChapterContent(prev => prev ? ({
                      ...prev,
                      thinking: undefined
                    }) : null)
                  }
                  
                  // Add the cleaned content (everything that's not in thinking tags)
                  if (pendingThinkingContent.trim()) {
                    accumulatedContent += pendingThinkingContent
                    setChapterContent(prev => prev ? ({
                      ...prev,
                      content: accumulatedContent,
                      wordCount: Math.max(prev.wordCount || 0, accumulatedContent.split(/\s+/).length)
                    }) : null)
                    pendingThinkingContent = '' // Reset buffer
                  }
                }

                if (data.promptData) {
                  promptData = data.promptData
                  setChapterContent(prev => prev ? ({
                    ...prev,
                    promptData: data.promptData
                  }) : null)
                }

                if (data.done) {
                  finalValidation = {
                    wordCount: data.wordCount,
                    qualityScore: data.qualityScore,
                    appropriatenessScore: data.appropriatenessScore,
                    suggestions: data.suggestions,
                    warnings: data.warnings,
                    strengths: data.strengths,
                    isValid: data.isValid,
                    feedback: data.feedback
                  }
                  
                  // Final update with validation data
                  setChapterContent(prev => prev ? ({
                    ...prev,
                    wordCount: data.wordCount || prev.wordCount || 0,
                    qualityScore: data.qualityScore,
                    appropriatenessScore: data.appropriatenessScore,
                    suggestions: data.suggestions,
                    warnings: data.warnings,
                    strengths: data.strengths,
                    isValid: data.isValid,
                    isLoading: false,
                    thinking: undefined // Clear thinking when done
                  }) : null)
                }

                if (data.error) {
                  throw new Error(data.error)
                }
              } catch (parseError) {
                console.warn('Failed to parse SSE data:', parseError)
              }
            }
          }
        }
      } finally {
        reader.releaseLock()
      }

      setChapterContent({
        content: accumulatedContent,
        wordCount: finalValidation?.wordCount || 0,
        qualityScore: finalValidation?.qualityScore,
        appropriatenessScore: finalValidation?.appropriatenessScore,
        suggestions: finalValidation?.suggestions,
        warnings: finalValidation?.warnings,
        strengths: finalValidation?.strengths,
        isValid: finalValidation?.isValid,
        isLoading: false,
        promptData: promptData
      })
    } catch (err) {
      console.error('Chapter generation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate chapter content')
      setChapterContent({
        content: '',
        wordCount: 0,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Failed to generate chapter content'
      })
    } finally {
      setIsLoading(false)
    }
  }, [currentChapter, book.metadata.era, book.metadata.subject])

  // Load chapter content when component mounts or chapter changes
  useEffect(() => {
    if (currentChapter) {
      generateChapterContent()
    }
  }, [currentChapter, generateChapterContent])

  // Navigation handlers
  const handlePreviousChapter = () => {
    if (hasPreviousChapter) {
      const prevChapter = book.tableOfContents[currentChapterIndex - 1]
      onChapterChange(prevChapter.id)
    }
  }

  const handleNextChapter = () => {
    if (hasNextChapter) {
      const nextChapter = book.tableOfContents[currentChapterIndex + 1]
      onChapterChange(nextChapter.id)
    }
  }

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Prevent navigation if user is typing in an input field
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return
      }

      if (event.key === 'ArrowLeft' && hasPreviousChapter) {
        event.preventDefault()
        handlePreviousChapter()
      } else if (event.key === 'ArrowRight' && hasNextChapter) {
        event.preventDefault()
        handleNextChapter()
      } else if (event.key === 'Escape') {
        event.preventDefault()
        onReturnToTOC()
      } else if (event.key === 'Home') {
        event.preventDefault()
        // Go to first chapter
        if (book.tableOfContents.length > 0) {
          onChapterChange(book.tableOfContents[0].id)
        }
      } else if (event.key === 'End') {
        event.preventDefault()
        // Go to last chapter
        if (book.tableOfContents.length > 0) {
          onChapterChange(book.tableOfContents[book.tableOfContents.length - 1].id)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [hasPreviousChapter, hasNextChapter, book.tableOfContents, onChapterChange, onReturnToTOC])

  if (!currentChapter) {
    return (
      <div className="min-h-screen bg-white p-8">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <h1 className="text-4xl font-bold text-black mb-4">Chapter Not Found</h1>
            <p className="text-lg text-gray-600 mb-8">The requested chapter could not be found.</p>
            <button
              onClick={onReturnToTOC}
              className="bg-black text-white px-6 py-3 font-bold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Return to table of contents"
            >
              Return to Table of Contents
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Skip to main content link for screen readers */}
      <a 
        href="#main-content" 
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-black text-white px-4 py-2 font-bold z-50"
      >
        Skip to main content
      </a>
      
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-black" id="chapter-title">
              <ReactMarkdown components={{
                p: ({ children }) => <span>{children}</span>,
                strong: ({ children }) => <strong>{children}</strong>,
                em: ({ children }) => <em>{children}</em>
              }}>{currentChapter.title}</ReactMarkdown>
            </h1>
            <p className="text-sm text-gray-600" aria-describedby="chapter-title">
              Chapter {currentChapterIndex + 1} of {book.tableOfContents.length} • {book.metadata.subject}
            </p>
          </div>
          <button
            onClick={onReturnToTOC}
            className="bg-black text-white px-4 py-2 font-bold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            aria-label="Return to table of contents"
          >
            ← TOC
          </button>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b-2 border-gray-300 bg-gray-100 p-4" role="navigation" aria-label="Chapter navigation">
        {/* Reading Progress Bar */}
        <div className="max-w-4xl mx-auto mb-4">
          <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
            <span id="progress-label">Reading Progress</span>
            <span aria-live="polite" aria-atomic="true">
              {Math.round(((currentChapterIndex + 1) / book.tableOfContents.length) * 100)}%
            </span>
          </div>
          <div 
            className="w-full bg-gray-300 h-2 border border-gray-400"
            role="progressbar"
            aria-valuenow={currentChapterIndex + 1}
            aria-valuemin={1}
            aria-valuemax={book.tableOfContents.length}
            aria-labelledby="progress-label"
            aria-valuetext={`Chapter ${currentChapterIndex + 1} of ${book.tableOfContents.length}`}
          >
            <div 
              className="bg-black h-full transition-all duration-300"
              style={{ width: `${((currentChapterIndex + 1) / book.tableOfContents.length) * 100}%` }}
            />
          </div>
        </div>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={handlePreviousChapter}
            disabled={!hasPreviousChapter}
            className={`px-4 py-2 font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              hasPreviousChapter
                ? 'bg-black text-white hover:bg-gray-800'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label={`Previous chapter${hasPreviousChapter ? `: ${book.tableOfContents[currentChapterIndex - 1]?.title}` : ' (unavailable)'}`}
          >
            ← Previous
          </button>
          
          <div className="text-center">
            <span className="text-sm font-bold text-gray-700" aria-live="polite">
              {currentChapterIndex + 1} / {book.tableOfContents.length}
            </span>
            <div className="mt-1">
              <label htmlFor="chapter-select" className="sr-only">Jump to chapter</label>
              <select
                id="chapter-select"
                value={currentChapterId}
                onChange={(e) => onChapterChange(e.target.value)}
                className="text-xs bg-white border border-gray-300 px-2 py-1 font-bold text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:border-black"
                aria-label="Jump to chapter"
              >
                {book.tableOfContents.map((chapter, index) => (
                  <option key={chapter.id} value={chapter.id}>
                    Chapter {index + 1}: {chapter.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <button
            onClick={handleNextChapter}
            disabled={!hasNextChapter}
            className={`px-4 py-2 font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              hasNextChapter
                ? 'bg-black text-white hover:bg-gray-800'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label={`Next chapter${hasNextChapter ? `: ${book.tableOfContents[currentChapterIndex + 1]?.title}` : ' (unavailable)'}`}
          >
            Next →
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main id="main-content" className="max-w-4xl mx-auto p-8" role="main">
        {isLoading && !chapterContent?.content && (
          <div className="text-center py-12" role="status" aria-live="polite">
            {chapterContent?.thinking ? (
              <div className="space-y-4">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-black mb-4" aria-hidden="true"></div>
                <div className="bg-blue-50 border-2 border-blue-300 p-6 rounded-lg max-w-2xl mx-auto">
                  <h3 className="text-lg font-bold text-blue-800 mb-2">
                    {chapterContent.thinking.stage}
                  </h3>
                  <p className="text-blue-700 mb-4">{chapterContent.thinking.message}</p>
                  <div className="w-full bg-blue-200 rounded-full h-2 mb-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${chapterContent.thinking.progress}%` }}
                    />
                  </div>
                  <p className="text-sm text-blue-600">
                    {chapterContent.thinking.progress}% complete
                    {chapterContent.thinking.estimatedTime && (
                      <span> • ~{chapterContent.thinking.estimatedTime}s remaining</span>
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-black mb-4" aria-hidden="true"></div>
                <div className="inline-block animate-pulse">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded w-1/2 mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded w-5/6 mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded w-2/3"></div>
                </div>
                <p className="text-sm text-gray-600">Preparing to generate content...</p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-2 border-red-300 p-6 mb-8" role="alert" aria-live="assertive">
            <h2 className="text-xl font-bold text-red-800 mb-2">Error</h2>
            <p className="text-red-700 mb-4">{error}</p>
            <button
              onClick={generateChapterContent}
              className="bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
              aria-label="Retry generating chapter content"
            >
              Retry
            </button>
          </div>
        )}

        {(chapterContent || isLoading) && (
          <div className="space-y-8">
            {/* Chapter Content */}
            <article className="prose prose-lg max-w-none">
              <div 
                className="leading-relaxed text-gray-900"
                style={{ 
                  maxHeight: '70vh', 
                  overflowY: 'auto',
                  padding: '1rem',
                  border: '2px solid #e5e7eb',
                  borderRadius: '0'
                }}
                role="region"
                aria-label="Chapter content"
                tabIndex={0}
              >
                <ReactMarkdown
                  components={{
                    // Custom styling for markdown elements
                    h1: ({ children }) => (
                      <h1 className="text-3xl font-bold text-black mb-6 mt-8 first:mt-0">
                        {children}
                      </h1>
                    ),
                    h2: ({ children }) => (
                      <h2 className="text-2xl font-bold text-black mb-4 mt-6">
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3 className="text-xl font-bold text-black mb-3 mt-5">
                        {children}
                      </h3>
                    ),
                    h4: ({ children }) => (
                      <h4 className="text-lg font-bold text-black mb-2 mt-4">
                        {children}
                      </h4>
                    ),
                    p: ({ children }) => (
                      <p className="mb-4 text-gray-900 leading-relaxed">
                        {children}
                      </p>
                    ),
                    strong: ({ children }) => (
                      <strong className="font-bold text-black">
                        {children}
                      </strong>
                    ),
                    em: ({ children }) => (
                      <em className="italic text-gray-800">
                        {children}
                      </em>
                    ),
                    ul: ({ children }) => (
                      <ul className="list-disc list-inside mb-4 ml-4 text-gray-900">
                        {children}
                      </ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="list-decimal list-inside mb-4 ml-4 text-gray-900">
                        {children}
                      </ol>
                    ),
                    li: ({ children }) => (
                      <li className="mb-1">
                        {children}
                      </li>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-4 border-gray-400 pl-4 italic text-gray-700 mb-4">
                        {children}
                      </blockquote>
                    ),
                    code: ({ children }) => (
                      <code className="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-gray-800">
                        {children}
                      </code>
                    ),
                    pre: ({ children }) => (
                      <pre className="bg-gray-100 p-4 rounded overflow-x-auto mb-4">
                        {children}
                      </pre>
                    ),
                    hr: () => (
                      <hr className="border-gray-300 my-6" />
                    ),
                  }}
                >
                  {chapterContent?.content || ''}
                </ReactMarkdown>
              </div>
            </article>

            {/* Chapter Stats */}
            {chapterContent && (
              <section className="bg-gray-50 border-2 border-gray-300 p-6" aria-labelledby="stats-heading">
                <h3 id="stats-heading" className="text-lg font-bold text-black mb-4">Chapter Statistics</h3>
                <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <dt className="font-bold text-gray-700">Word Count:</dt>
                    <dd className="ml-2 text-gray-900">
                      {chapterContent.wordCount.toLocaleString()}
                      {isLoading && (
                        <span className="ml-2 text-xs text-blue-600 animate-pulse">(updating...)</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-gray-700">Reading Time:</dt>
                    <dd className="ml-2 text-gray-900">{calculateReadingTime(chapterContent.wordCount)} min</dd>
                  </div>
                  {chapterContent.qualityScore && (
                    <div>
                      <dt className="font-bold text-gray-700">Quality Score:</dt>
                      <dd className="ml-2 text-gray-900">{(chapterContent.qualityScore * 100).toFixed(0)}%</dd>
                    </div>
                  )}
                  {chapterContent.appropriatenessScore && (
                    <div>
                      <dt className="font-bold text-gray-700">Appropriateness:</dt>
                      <dd className="ml-2 text-gray-900">{(chapterContent.appropriatenessScore * 100).toFixed(0)}%</dd>
                    </div>
                  )}
                </dl>
              
              {/* Prompt View Button */}
              {chapterContent.promptData && (
                <div className="mt-4 pt-4 border-t border-gray-300">
                  <button
                    onClick={() => setIsPromptSheetOpen(true)}
                    className="btn-secondary"
                  >
                    View Generation Prompt
                  </button>
                </div>
              )}
              </section>
            )}

            {/* Content Validation Feedback */}
            {chapterContent && (chapterContent.suggestions?.length || chapterContent.warnings?.length || chapterContent.strengths?.length) && (
              <section className="space-y-4" aria-labelledby="feedback-heading">
                <h3 id="feedback-heading" className="sr-only">Content Quality Feedback</h3>
                {chapterContent.strengths && chapterContent.strengths.length > 0 && (
                  <div className="bg-green-50 border-2 border-green-300 p-4" role="region" aria-labelledby="strengths-heading">
                    <h4 id="strengths-heading" className="font-bold text-green-800 mb-2">Strengths</h4>
                    <ul className="list-disc list-inside text-green-700 space-y-1">
                      {chapterContent.strengths.map((strength, index) => (
                        <li key={index}>{strength}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {chapterContent.warnings && chapterContent.warnings.length > 0 && (
                  <div className="bg-yellow-50 border-2 border-yellow-300 p-4" role="region" aria-labelledby="warnings-heading">
                    <h4 id="warnings-heading" className="font-bold text-yellow-800 mb-2">Warnings</h4>
                    <ul className="list-disc list-inside text-yellow-700 space-y-1">
                      {chapterContent.warnings.map((warning, index) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {chapterContent.suggestions && chapterContent.suggestions.length > 0 && (
                  <div className="bg-blue-50 border-2 border-blue-300 p-4" role="region" aria-labelledby="suggestions-heading">
                    <h4 id="suggestions-heading" className="font-bold text-blue-800 mb-2">Suggestions</h4>
                    <ul className="list-disc list-inside text-blue-700 space-y-1">
                      {chapterContent.suggestions.map((suggestion, index) => (
                        <li key={index}>{suggestion}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      {/* Footer Navigation */}
      <footer className="border-t-4 border-black bg-gray-50 p-4 mt-8" role="contentinfo">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <button
            onClick={handlePreviousChapter}
            disabled={!hasPreviousChapter}
            className={`px-6 py-3 font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              hasPreviousChapter
                ? 'bg-black text-white hover:bg-gray-800'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label={`Previous chapter${hasPreviousChapter ? `: ${book.tableOfContents[currentChapterIndex - 1]?.title}` : ' (unavailable)'}`}
          >
            ← Previous Chapter
          </button>
          
          <button
            onClick={onReturnToTOC}
            className="bg-gray-600 text-white px-6 py-3 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            aria-label="Return to table of contents"
          >
            Table of Contents
          </button>
          
          <button
            onClick={handleNextChapter}
            disabled={!hasNextChapter}
            className={`px-6 py-3 font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              hasNextChapter
                ? 'bg-black text-white hover:bg-gray-800'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            aria-label={`Next chapter${hasNextChapter ? `: ${book.tableOfContents[currentChapterIndex + 1]?.title}` : ' (unavailable)'}`}
          >
            Next Chapter →
          </button>
        </div>
      </footer>

      {/* Prompt Display Sheet */}
      <PromptDisplaySheet
        isOpen={isPromptSheetOpen}
        onClose={() => setIsPromptSheetOpen(false)}
        promptData={chapterContent?.promptData}
      />
    </div>
  )
}