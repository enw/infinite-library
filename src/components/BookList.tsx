/**
 * Book List Component
 * Displays a list of books in the current session with management options
 */

'use client';

import { useState, useMemo } from 'react';
import { Book } from '@/types/book';
import { useBookContext } from '@/lib/book-context';
import ClearSessionDialog from './ClearSessionDialog';

interface BookListProps {
  onBookSelect?: (book: Book) => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}

export default function BookList({ 
  onBookSelect, 
  onClose, 
  showCloseButton = true 
}: BookListProps) {
  const { 
    sessionBooks, 
    currentBook, 
    loadBook, 
    deleteBook, 
    clearSession,
    clearBooks,
    clearCompletedBooks,
    clearOldBooks,
    clearAllData,
    exportSession,
    importSession 
  } = useBookContext();

  const [showClearDialog, setShowClearDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'progress' | 'created'>('recent');
  const [filterBy, setFilterBy] = useState<'all' | 'reading' | 'completed' | 'recent'>('all');
  const [showStats, setShowStats] = useState(false);

  const handleBookSelect = (book: Book) => {
    loadBook(book.id);
    onBookSelect?.(book);
  };

  const handleDeleteBook = (bookId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (window.confirm('Are you sure you want to delete this book? This action cannot be undone.')) {
      deleteBook(bookId);
    }
  };

  const handleExportSession = () => {
    const sessionData = exportSession();
    const blob = new Blob([sessionData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infinite-library-session-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportSession = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        if (content) {
          const success = importSession(content);
          if (success) {
            alert('Session data imported successfully!');
          } else {
            alert('Failed to import session data. Please check the file format.');
          }
        }
      };
      reader.readAsText(file);
    }
    // Reset input value to allow importing the same file again
    event.target.value = '';
  };

  const handleClearSession = (action: string) => {
    switch (action) {
      case 'clearCompleted':
        clearCompletedBooks();
        break;
      case 'clearOld24h':
        clearOldBooks(24);
        break;
      case 'clearOld7d':
        clearOldBooks(24 * 7);
        break;
      case 'clearBooks':
        clearBooks();
        break;
      case 'clearSession':
        clearSession();
        break;
      case 'clearAll':
        clearAllData();
        break;
      default:
        console.error('Unknown clear action:', action);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Enhanced book processing and analytics
  const processedBooks = useMemo(() => {
    return sessionBooks.map(book => {
      const totalChapters = book.tableOfContents.length;
      const completedChapters = book.tableOfContents.filter(chapter => chapter.content).length;
      const progressPercentage = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
      const isCompleted = completedChapters === totalChapters && totalChapters > 0;
      const isReading = completedChapters > 0 && !isCompleted;
      const lastAccessed = book.metadata.generatedAt || book.createdAt;
      const daysSinceCreated = Math.floor((Date.now() - new Date(book.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      const isRecent = daysSinceCreated <= 7;

      return {
        ...book,
        totalChapters,
        completedChapters,
        progressPercentage,
        isCompleted,
        isReading,
        lastAccessed,
        daysSinceCreated,
        isRecent,
      };
    });
  }, [sessionBooks]);

  // Filter and sort books
  const filteredAndSortedBooks = useMemo(() => {
    let filtered = processedBooks;

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(book => 
        book.metadata.subject.toLowerCase().includes(query) ||
        book.metadata.era.toString().includes(query) ||
        book.tableOfContents.some(chapter => 
          chapter.title.toLowerCase().includes(query)
        )
      );
    }

    // Apply category filter
    switch (filterBy) {
      case 'reading':
        filtered = filtered.filter(book => book.isReading);
        break;
      case 'completed':
        filtered = filtered.filter(book => book.isCompleted);
        break;
      case 'recent':
        filtered = filtered.filter(book => book.isRecent);
        break;
      default:
        // 'all' - no additional filtering
        break;
    }

    // Apply sorting
    switch (sortBy) {
      case 'title':
        filtered.sort((a, b) => a.metadata.subject.localeCompare(b.metadata.subject));
        break;
      case 'progress':
        filtered.sort((a, b) => b.progressPercentage - a.progressPercentage);
        break;
      case 'created':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'recent':
      default:
        filtered.sort((a, b) => new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime());
        break;
    }

    return filtered;
  }, [processedBooks, searchQuery, filterBy, sortBy]);

  // Calculate statistics
  const statistics = useMemo(() => {
    const totalBooks = processedBooks.length;
    const completedBooks = processedBooks.filter(book => book.isCompleted).length;
    const readingBooks = processedBooks.filter(book => book.isReading).length;
    const recentBooks = processedBooks.filter(book => book.isRecent).length;
    const totalChapters = processedBooks.reduce((sum, book) => sum + book.totalChapters, 0);
    const completedChapters = processedBooks.reduce((sum, book) => sum + book.completedChapters, 0);
    const overallProgress = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
    const averageProgress = totalBooks > 0 ? Math.round(processedBooks.reduce((sum, book) => sum + book.progressPercentage, 0) / totalBooks) : 0;

    return {
      totalBooks,
      completedBooks,
      readingBooks,
      recentBooks,
      totalChapters,
      completedChapters,
      overallProgress,
      averageProgress,
    };
  }, [processedBooks]);

  const formatRelativeTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return formatDate(dateString);
  };

  const getBookProgress = (book: Book) => {
    const totalChapters = book.tableOfContents.length;
    const completedChapters = book.tableOfContents.filter(ch => ch.content).length;
    const progressPercentage = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
    
    return {
      totalChapters,
      completedChapters,
      progressPercentage
    };
  };

  if (sessionBooks.length === 0) {
    return (
      <div className="min-h-screen bg-white">
        {/* Header */}
        <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <h1 className="text-2xl sm:text-3xl font-bold text-black">Book Library</h1>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                aria-label="Close book library"
              >
                Close
              </button>
            )}
          </div>
        </header>

        {/* Empty State */}
        <main className="max-w-4xl mx-auto p-8" role="main">
          <div className="text-center py-12">
            <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-black mb-4">No Books Yet</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Your book library is empty. Generate your first historical book to get started!
            </p>
            <button
              onClick={onClose}
              className="bg-black text-white px-6 py-3 font-bold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Create Your First Book
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-black">Book Library</h1>
            <p className="text-base sm:text-lg text-gray-600 mt-1">
              {sessionBooks.length} book{sessionBooks.length !== 1 ? 's' : ''} in your library
            </p>
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <label className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors cursor-pointer">
              Import Session
              <input
                type="file"
                accept=".json"
                onChange={handleImportSession}
                className="hidden"
                aria-label="Import session data"
              />
            </label>
            <button
              onClick={handleExportSession}
              className="bg-green-600 text-white px-4 py-2 font-bold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Export session data"
            >
              Export Session
            </button>
            <button
              onClick={() => setShowClearDialog(true)}
              className="bg-red-600 text-white px-4 py-2 font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Clear session data"
            >
              Clear Data
            </button>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                aria-label="Close book library"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
        {/* Search and Filter Controls */}
        <div className="bg-gray-50 border-2 border-gray-300 p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search books by title, era, or chapter..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 focus:border-black focus:outline-none"
              />
            </div>
            
            {/* Filter */}
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value as 'all' | 'reading' | 'completed' | 'recent')}
              className="px-4 py-2 border-2 border-gray-300 focus:border-black focus:outline-none"
            >
              <option value="all">All Books</option>
              <option value="reading">Currently Reading</option>
              <option value="completed">Completed</option>
              <option value="recent">Recent (7 days)</option>
            </select>
            
            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'progress' | 'created')}
              className="px-4 py-2 border-2 border-gray-300 focus:border-black focus:outline-none"
            >
              <option value="recent">Recently Accessed</option>
              <option value="title">Title A-Z</option>
              <option value="progress">Progress</option>
              <option value="created">Date Created</option>
            </select>
            
            {/* Stats Toggle */}
            <button
              onClick={() => setShowStats(!showStats)}
              className="bg-blue-600 text-white px-4 py-2 font-bold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              {showStats ? 'Hide' : 'Show'} Stats
            </button>
          </div>
        </div>

        {/* Statistics Panel */}
        {showStats && (
          <div className="bg-gray-50 border-2 border-gray-300 p-4 mb-6">
            <h3 className="text-lg font-bold text-black mb-4">Reading Statistics</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-black">{statistics.totalBooks}</div>
                <div className="text-sm text-gray-600">Total Books</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{statistics.completedBooks}</div>
                <div className="text-sm text-gray-600">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{statistics.readingBooks}</div>
                <div className="text-sm text-gray-600">Reading</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{statistics.overallProgress}%</div>
                <div className="text-sm text-gray-600">Overall Progress</div>
              </div>
            </div>
            <div className="mt-4 text-center text-sm text-gray-600">
              {statistics.completedChapters} of {statistics.totalChapters} chapters completed
            </div>
          </div>
        )}

        {/* Book List */}
        <div className="space-y-4">
          {filteredAndSortedBooks.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-gray-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-black mb-2">No Books Found</h3>
              <p className="text-gray-600">
                {searchQuery ? 'Try adjusting your search terms' : 'No books match the selected filter'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAndSortedBooks.map((book) => {
            const isCurrentBook = currentBook?.id === book.id;
            
            return (
              <div
                key={book.id}
                onClick={() => handleBookSelect(book)}
                className={`bg-white border-2 border-gray-300 p-6 cursor-pointer hover:border-black transition-colors ${
                  isCurrentBook ? 'border-black bg-gray-50' : ''
                }`}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBookSelect(book);
                  }
                }}
                aria-label={`Select book: ${book.metadata.subject}`}
              >
                {/* Book Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-bold text-black truncate">
                        {book.metadata.subject}
                      </h3>
                      {book.isCompleted && (
                        <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded">
                          ✓
                        </span>
                      )}
                      {book.isReading && (
                        <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">
                          📖
                        </span>
                      )}
                      {book.isRecent && (
                        <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2 py-1 rounded">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      {book.metadata.era}s • {book.metadata.length} length • {book.totalChapters} chapters
                    </p>
                  </div>
                  <button
                    onClick={(e) => handleDeleteBook(book.id, e)}
                    className="ml-2 text-gray-400 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 rounded p-1"
                    aria-label={`Delete book: ${book.metadata.subject}`}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
                    <span>Progress</span>
                    <span>{book.progressPercentage}%</span>
                  </div>
                  <div className="w-full bg-gray-300 h-2 border border-gray-400">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        book.isCompleted ? 'bg-green-600' : 
                        book.isReading ? 'bg-blue-600' : 'bg-gray-600'
                      }`}
                      style={{ width: `${book.progressPercentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {book.completedChapters} of {book.totalChapters} chapters completed
                  </p>
                </div>

                {/* Book Stats */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Created:</span>
                    <span className="text-gray-900">{formatDate(book.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Last accessed:</span>
                    <span className="text-gray-900">{formatRelativeTime(book.lastAccessed)}</span>
                  </div>
                  {book.daysSinceCreated > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Age:</span>
                      <span className="text-gray-900">
                        {book.daysSinceCreated === 1 ? '1 day' : `${book.daysSinceCreated} days`}
                      </span>
                    </div>
                  )}
                  {book.currentChapterId && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Current Chapter:</span>
                      <span className="text-gray-900">
                        {book.tableOfContents.find(ch => ch.id === book.currentChapterId)?.title || 'Unknown'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Current Book Indicator */}
                {isCurrentBook && (
                  <div className="mt-4 bg-black text-white px-3 py-1 text-xs font-bold text-center">
                    Currently Reading
                  </div>
                )}
              </div>
            );
          })}
            </div>
          )}
        </div>

        {/* Session Statistics */}
        <div className="mt-8 bg-gray-50 border-2 border-gray-300 p-6">
          <h3 className="text-lg font-bold text-black mb-4">Session Statistics</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <dt className="font-bold text-gray-700">Total Books:</dt>
              <dd className="text-gray-900">{sessionBooks.length}</dd>
            </div>
            <div>
              <dt className="font-bold text-gray-700">Total Chapters:</dt>
              <dd className="text-gray-900">
                {sessionBooks.reduce((total, book) => total + book.tableOfContents.length, 0)}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-gray-700">Completed Chapters:</dt>
              <dd className="text-gray-900">
                {sessionBooks.reduce((total, book) => 
                  total + book.tableOfContents.filter(ch => ch.content).length, 0
                )}
              </dd>
            </div>
            <div>
              <dt className="font-bold text-gray-700">Session Started:</dt>
              <dd className="text-gray-900">
                {sessionBooks.length > 0 ? formatDate(sessionBooks[0].createdAt) : 'N/A'}
              </dd>
            </div>
          </div>
        </div>
      </main>

      {/* Clear Session Dialog */}
      <ClearSessionDialog
        isOpen={showClearDialog}
        onClose={() => setShowClearDialog(false)}
        onConfirm={handleClearSession}
      />
    </div>
  );
}
