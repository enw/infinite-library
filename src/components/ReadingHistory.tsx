/**
 * Reading History Component
 * Displays detailed reading analytics and history
 */

'use client';

import { useMemo } from 'react';
import { Book } from '@/types/book';
import { useBookContext } from '@/lib/book-context';

interface ReadingHistoryProps {
  onBookSelect?: (book: Book) => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}

export default function ReadingHistory({ 
  onBookSelect,
  onClose,
  showCloseButton = true 
}: ReadingHistoryProps) {
  const { sessionBooks, currentBook, loadBook } = useBookContext();

  const analytics = useMemo(() => {
    const processedBooks = sessionBooks.map(book => {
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

    // Calculate statistics
    const totalBooks = processedBooks.length;
    const completedBooks = processedBooks.filter(book => book.isCompleted).length;
    const readingBooks = processedBooks.filter(book => book.isReading).length;
    const recentBooks = processedBooks.filter(book => book.isRecent).length;
    const totalChapters = processedBooks.reduce((sum, book) => sum + book.totalChapters, 0);
    const completedChapters = processedBooks.reduce((sum, book) => sum + book.completedChapters, 0);
    const overallProgress = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
    const averageProgress = totalBooks > 0 ? Math.round(processedBooks.reduce((sum, book) => sum + book.progressPercentage, 0) / totalBooks) : 0;

    // Reading streaks and patterns
    const booksByMonth = processedBooks.reduce((acc, book) => {
      const month = new Date(book.createdAt).toISOString().substring(0, 7);
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const mostProductiveMonth = Object.entries(booksByMonth).reduce((max, [month, count]) => 
      count > max.count ? { month, count } : max, 
      { month: '', count: 0 }
    );

    // Era preferences
    const eraCounts = processedBooks.reduce((acc, book) => {
      const era = book.metadata.era;
      acc[era] = (acc[era] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    const favoriteEra = Object.entries(eraCounts).reduce((max, [era, count]) => 
      count > max.count ? { era: parseInt(era), count } : max, 
      { era: 0, count: 0 }
    );

    // Length preferences
    const lengthCounts = processedBooks.reduce((acc, book) => {
      const length = book.metadata.length;
      acc[length] = (acc[length] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const favoriteLength = Object.entries(lengthCounts).reduce((max, [length, count]) => 
      count > max.count ? { length, count } : max, 
      { length: '', count: 0 }
    );

    return {
      totalBooks,
      completedBooks,
      readingBooks,
      recentBooks,
      totalChapters,
      completedChapters,
      overallProgress,
      averageProgress,
      mostProductiveMonth,
      favoriteEra,
      favoriteLength,
      booksByMonth,
      eraCounts,
      lengthCounts,
    };
  }, [sessionBooks]);

  const handleBookSelect = (book: Book) => {
    loadBook(book.id);
    onBookSelect?.(book);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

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

  if (sessionBooks.length === 0) {
    return (
      <div className="min-h-screen bg-white">
        <header className="border-b-4 border-black bg-gray-50 p-4" role="banner">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <h1 className="text-2xl sm:text-3xl font-bold text-black">Reading History</h1>
            {showCloseButton && (
              <button
                onClick={onClose}
                className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                aria-label="Close reading history"
              >
                Close
              </button>
            )}
          </div>
        </header>

        <main className="max-w-4xl mx-auto p-8" role="main">
          <div className="text-center py-12">
            <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-black mb-4">No Reading History</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Start reading books to see your reading analytics and history here.
            </p>
            <button
              onClick={onClose}
              className="bg-black text-white px-6 py-3 font-bold hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Start Reading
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
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-2xl sm:text-3xl font-bold text-black">Reading History</h1>
          {showCloseButton && (
            <button
              onClick={onClose}
              className="bg-gray-600 text-white px-4 py-2 font-bold hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
              aria-label="Close reading history"
            >
              Close
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8" role="main">
        {/* Overview Statistics */}
        <div className="bg-gray-50 border-2 border-gray-300 p-6 mb-6">
          <h2 className="text-xl font-bold text-black mb-4">Reading Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-black">{analytics.totalBooks}</div>
              <div className="text-sm text-gray-600">Total Books</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{analytics.completedBooks}</div>
              <div className="text-sm text-gray-600">Completed</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">{analytics.readingBooks}</div>
              <div className="text-sm text-gray-600">In Progress</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600">{analytics.overallProgress}%</div>
              <div className="text-sm text-gray-600">Overall Progress</div>
            </div>
          </div>
          <div className="mt-4 text-center text-sm text-gray-600">
            {analytics.completedChapters} of {analytics.totalChapters} chapters completed
          </div>
        </div>

        {/* Reading Patterns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Preferences */}
          <div className="bg-gray-50 border-2 border-gray-300 p-4">
            <h3 className="text-lg font-bold text-black mb-4">Reading Preferences</h3>
            <div className="space-y-3">
              <div>
                <div className="text-sm text-gray-600">Favorite Era</div>
                <div className="text-lg font-bold text-black">
                  {analytics.favoriteEra.era}s ({analytics.favoriteEra.count} books)
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Preferred Length</div>
                <div className="text-lg font-bold text-black capitalize">
                  {analytics.favoriteLength.length} ({analytics.favoriteLength.count} books)
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-600">Most Productive Month</div>
                <div className="text-lg font-bold text-black">
                  {analytics.mostProductiveMonth.month} ({analytics.mostProductiveMonth.count} books)
                </div>
              </div>
            </div>
          </div>

          {/* Progress Chart */}
          <div className="bg-gray-50 border-2 border-gray-300 p-4">
            <h3 className="text-lg font-bold text-black mb-4">Reading Progress</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Overall Progress</span>
                  <span>{analytics.overallProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 h-3 border border-gray-300">
                  <div 
                    className="bg-blue-600 h-full transition-all duration-300"
                    style={{ width: `${analytics.overallProgress}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm text-gray-600 mb-1">
                  <span>Average Book Progress</span>
                  <span>{analytics.averageProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 h-3 border border-gray-300">
                  <div 
                    className="bg-green-600 h-full transition-all duration-300"
                    style={{ width: `${analytics.averageProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-gray-50 border-2 border-gray-300 p-4">
          <h3 className="text-lg font-bold text-black mb-4">Recent Activity</h3>
          <div className="space-y-3">
            {sessionBooks
              .sort((a, b) => new Date(b.metadata.generatedAt || b.createdAt).getTime() - new Date(a.metadata.generatedAt || a.createdAt).getTime())
              .slice(0, 5)
              .map((book) => {
                const isCurrentBook = currentBook?.id === book.id;
                const totalChapters = book.tableOfContents.length;
                const completedChapters = book.tableOfContents.filter(chapter => chapter.content).length;
                const progressPercentage = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
                const lastAccessed = book.metadata.generatedAt || book.createdAt;

                return (
                  <div
                    key={book.id}
                    onClick={() => handleBookSelect(book)}
                    className={`p-3 border border-gray-300 cursor-pointer hover:border-black transition-colors ${
                      isCurrentBook ? 'border-black bg-white' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-black text-sm truncate">
                          {book.metadata.subject}
                        </h4>
                        <p className="text-xs text-gray-600">
                          {book.metadata.era}s • {progressPercentage}% complete • {formatRelativeTime(lastAccessed)}
                        </p>
                      </div>
                      {isCurrentBook && (
                        <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">
                          CURRENT
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </main>
    </div>
  );
}
