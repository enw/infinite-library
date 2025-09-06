'use client'

import { useState } from 'react'
import { Book, BookFormData, Chapter, GenerationStatus } from '@/types/book'
import BookForm from '@/components/BookForm'
import TableOfContents from '@/components/TableOfContents'
import ChapterReader from '@/components/ChapterReader'

type AppState = 'form' | 'toc' | 'reading'

export default function Home() {
  // App state management
  const [appState, setAppState] = useState<AppState>('form')
  const [book, setBook] = useState<Book | null>(null)
  const [currentChapterId, setCurrentChapterId] = useState<string | null>(null)
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  // Handle book form submission
  const handleBookSubmit = async (formData: BookFormData) => {
    setGenerationStatus('generating-toc')
    setError(null)

    try {
      const response = await fetch('/api/generate-toc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to generate table of contents')
      }

      const responseData = await response.json()
      let generatedBook: Book = responseData.data || responseData
      
      // Handle backward compatibility - if the book doesn't have metadata, create it
      if (generatedBook && !generatedBook.metadata) {
        generatedBook = {
          ...generatedBook,
          metadata: {
            era: generatedBook.era || 1850,
            subject: generatedBook.subject || 'Unknown Subject',
            length: generatedBook.length || 'medium',
            generatedAt: generatedBook.createdAt || new Date().toISOString(),
            id: generatedBook.id || `book-${Date.now()}`
          },
          tableOfContents: generatedBook.chapters || generatedBook.tableOfContents || []
        }
      }
      
      // Validate book structure
      if (!generatedBook || !generatedBook.metadata) {
        throw new Error('Invalid book data received from server')
      }
      
      setBook(generatedBook)
      setAppState('toc')
      setGenerationStatus('idle')
    } catch (err) {
      console.error('TOC generation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate table of contents')
      setGenerationStatus('error')
    }
  }

  // Handle chapter click from table of contents
  const handleChapterClick = (chapter: Chapter) => {
    setCurrentChapterId(chapter.id)
    setAppState('reading')
  }

  // Handle return to table of contents
  const handleReturnToTOC = () => {
    setAppState('toc')
    setCurrentChapterId(null)
  }

  // Handle chapter change in reader
  const handleChapterChange = (chapterId: string) => {
    setCurrentChapterId(chapterId)
  }

  // Handle new book generation
  const handleNewBook = () => {
    setBook(null)
    setCurrentChapterId(null)
    setAppState('form')
    setError(null)
    setGenerationStatus('idle')
  }

  // Render based on current app state
  if (appState === 'reading' && book && currentChapterId) {
    return (
      <ChapterReader
        book={book}
        currentChapterId={currentChapterId}
        onChapterChange={handleChapterChange}
        onReturnToTOC={handleReturnToTOC}
      />
    )
  }

  if (appState === 'toc' && book) {
    return (
      <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-black">Table of Contents</h1>
            <p className="text-base sm:text-lg text-gray-600 mt-1 break-words">
              {book.metadata?.subject || 'Unknown Subject'} • {book.metadata?.era || 'Unknown Era'}s • {book.metadata?.length || 'Unknown Length'} length
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={handleNewBook}
              className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors w-full sm:w-auto"
              aria-label="Generate new book"
            >
              New Book
            </button>
          </div>
        </div>
      </header>

        {/* Main Content */}
        <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
          <TableOfContents
            book={book}
            onChapterClick={handleChapterClick}
            isLoading={generationStatus === 'generating-toc'}
            error={error}
          />
        </main>
      </div>
    )
  }

  // Default form state
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl font-bold text-black mb-2">Infinite Library</h1>
          <p className="text-lg sm:text-xl text-gray-600 px-4">
            Generate historical books with AI-powered table of contents and chapter content
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
        <div className="bg-gray-50 border-2 border-gray-300 p-4 sm:p-6 lg:p-8">
          <h2 className="text-xl sm:text-2xl font-bold text-black mb-4 sm:mb-6 text-center">
            Create Your Historical Book
          </h2>
          <p className="text-gray-700 mb-6 sm:mb-8 text-center text-sm sm:text-base">
            Choose an era, subject, and length to generate a comprehensive table of contents 
            and detailed chapter content for your historical book.
          </p>
          
          <BookForm
            onSubmit={handleBookSubmit}
            isLoading={generationStatus === 'generating-toc'}
          />

          {error && (
            <div className="mt-6 bg-red-50 border-2 border-red-300 p-4" role="alert">
              <h3 className="text-lg font-bold text-red-800 mb-2">Error</h3>
              <p className="text-red-700">{error}</p>
              <button
                onClick={() => setError(null)}
                className="mt-3 bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Features Section */}
        <div className="mt-8 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          <div className="text-center">
            <div className="bg-black text-white w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 text-lg sm:text-2xl font-bold">
              1
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-black mb-2">Choose Your Era</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Select from 1500-2200 with 25-year increments for historical accuracy
            </p>
          </div>
          
          <div className="text-center">
            <div className="bg-black text-white w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 text-lg sm:text-2xl font-bold">
              2
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-black mb-2">Define Your Subject</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Enter any historical topic for comprehensive coverage
            </p>
          </div>
          
          <div className="text-center sm:col-span-2 lg:col-span-1">
            <div className="bg-black text-white w-12 h-12 sm:w-16 sm:h-16 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4 text-lg sm:text-2xl font-bold">
              3
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-black mb-2">Generate & Read</h3>
            <p className="text-gray-600 text-sm sm:text-base">
              Get AI-generated table of contents and detailed chapter content
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t-4 border-black bg-gray-50 p-4 sm:p-6 lg:p-8 mt-8 sm:mt-12" role="contentinfo">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-gray-600 mb-3 sm:mb-4 text-sm sm:text-base">
            Powered by AI • Built with Next.js • Accessible Design
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-6 text-xs sm:text-sm text-gray-500">
            <span>WCAG 2.1 AA Compliant</span>
            <span className="hidden sm:inline">•</span>
            <span>Keyboard Navigation</span>
            <span className="hidden sm:inline">•</span>
            <span>Screen Reader Support</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
