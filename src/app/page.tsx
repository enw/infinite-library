'use client'

import { useState, useEffect } from 'react'
import { BookFormData, Chapter } from '@/types/book'
import BookForm from '@/components/BookForm'
import TableOfContents from '@/components/TableOfContents'
import ChapterReader from '@/components/ChapterReader'
import BookList from '@/components/BookList'
import RecentBooks from '@/components/RecentBooks'
import ReadingHistory from '@/components/ReadingHistory'
import { BookProvider, useBookContext } from '@/lib/book-context'

type AppState = 'form' | 'toc' | 'reading' | 'library' | 'history'

function AppContent() {
  const {
    currentBook,
    currentChapterId,
    appState,
    generationStatus,
    error,
    generateNewBook,
    navigateToChapter,
    navigateToTOC,
    navigateToForm,
    navigateToPreviousChapter,
    navigateToNextChapter,
    updateChapterContent,
    clearError,
    setError
  } = useBookContext()

  const [showLibrary, setShowLibrary] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [tocPromptData, setTocPromptData] = useState<any>(null)

  // Load prompt data from session storage
  useEffect(() => {
    const storedPromptData = sessionStorage.getItem('tocPromptData')
    if (storedPromptData) {
      try {
        setTocPromptData(JSON.parse(storedPromptData))
      } catch (error) {
        console.error('Failed to parse stored prompt data:', error)
      }
    }
  }, [currentBook]) // Reload when book changes

  // Handle book form submission
  const handleBookSubmit = async (formData: BookFormData) => {
    try {
      await generateNewBook(formData)
    } catch (err) {
      console.error('TOC generation error:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate table of contents')
    }
  }

  // Handle chapter click from table of contents
  const handleChapterClick = (chapter: Chapter) => {
    navigateToChapter(chapter.id)
  }

  // Handle return to table of contents
  const handleReturnToTOC = () => {
    navigateToTOC()
  }

  // Handle chapter change in reader
  const handleChapterChange = (chapterId: string) => {
    navigateToChapter(chapterId)
  }

  // Handle new book generation
  const handleNewBook = () => {
    navigateToForm()
  }

  // Handle library toggle
  const handleToggleLibrary = () => {
    setShowLibrary(!showLibrary)
  }

  // Handle library close
  const handleCloseLibrary = () => {
    setShowLibrary(false)
  }

  const handleToggleHistory = () => {
    setShowHistory(!showHistory)
  }

  const handleCloseHistory = () => {
    setShowHistory(false)
  }

  // Show library if toggled
  if (showLibrary) {
    return (
      <BookList
        onBookSelect={() => setShowLibrary(false)}
        onClose={handleCloseLibrary}
        showCloseButton={true}
      />
    )
  }

  // Show reading history if toggled
  if (showHistory) {
    return (
      <ReadingHistory
        onBookSelect={() => setShowHistory(false)}
        onClose={handleCloseHistory}
        showCloseButton={true}
      />
    )
  }

  // Render based on current app state
  if (appState === 'reading' && currentBook && currentChapterId) {
    return (
      <ChapterReader
        book={currentBook}
        currentChapterId={currentChapterId}
        onChapterChange={handleChapterChange}
        onReturnToTOC={handleReturnToTOC}
      />
    )
  }

  if (appState === 'toc' && currentBook) {
    return (
      <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-black">Table of Contents</h1>
            <p className="text-base sm:text-lg text-gray-600 mt-1 break-words">
              {currentBook.metadata?.subject || 'Unknown Subject'} • {currentBook.metadata?.era || 'Unknown Era'}s • {currentBook.metadata?.length || 'Unknown Length'} length
            </p>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <button
              onClick={handleToggleHistory}
              className="bg-purple-600 text-white px-4 py-2 font-bold hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors w-full sm:w-auto"
              aria-label="Open reading history"
            >
              History
            </button>
            <button
              onClick={handleToggleLibrary}
              className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors w-full sm:w-auto"
              aria-label="Open book library"
            >
              Library
            </button>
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
            book={currentBook}
            onChapterClick={handleChapterClick}
            isLoading={generationStatus === 'generating-toc'}
            error={error}
            promptData={tocPromptData}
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
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <h1 className="text-3xl sm:text-4xl font-bold text-black mb-2">Infinite Library</h1>
            <p className="text-lg sm:text-xl text-gray-600 px-4">
              Generate historical books with AI-powered table of contents and chapter content
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleToggleHistory}
              className="bg-purple-600 text-white px-4 py-2 font-bold hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 transition-colors"
              aria-label="Open reading history"
            >
              History
            </button>
            <button
              onClick={handleToggleLibrary}
              className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Open book library"
            >
              Library
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Book Form */}
          <div className="lg:col-span-2">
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
                onClick={clearError}
                className="mt-3 bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}
            </div>
          </div>

          {/* Recent Books Sidebar */}
          <div className="lg:col-span-1">
            <RecentBooks 
              maxBooks={5}
              onBookSelect={() => {}}
              showProgress={true}
              className="sticky top-4"
            />
          </div>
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

export default function Home() {
  return (
    <BookProvider>
      <AppContent />
    </BookProvider>
  )
}
