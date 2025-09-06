/**
 * Recent Books Component
 * Displays a quick access list of recently accessed books
 */

'use client';

import { useMemo } from 'react';
import { Book } from '@/types/book';
import { useBookContext } from '@/lib/book-context';

interface RecentBooksProps {
  maxBooks?: number;
  onBookSelect?: (book: Book) => void;
  showProgress?: boolean;
  className?: string;
}

export default function RecentBooks({ 
  maxBooks = 5, 
  onBookSelect,
  showProgress = true,
  className = ''
}: RecentBooksProps) {
  const { sessionBooks, currentBook, loadBook } = useBookContext();

  const recentBooks = useMemo(() => {
    return sessionBooks
      .map(book => {
        const totalChapters = book.tableOfContents.length;
        const completedChapters = book.tableOfContents.filter(chapter => chapter.content).length;
        const progressPercentage = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
        const lastAccessed = book.metadata.generatedAt || book.createdAt;
        const daysSinceCreated = Math.floor((Date.now() - new Date(book.createdAt).getTime()) / (1000 * 60 * 60 * 24));
        const isRecent = daysSinceCreated <= 7;

        return {
          ...book,
          totalChapters,
          completedChapters,
          progressPercentage,
          lastAccessed,
          daysSinceCreated,
          isRecent,
        };
      })
      .sort((a, b) => new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime())
      .slice(0, maxBooks);
  }, [sessionBooks, maxBooks]);

  const handleBookSelect = (book: Book) => {
    loadBook(book.id);
    onBookSelect?.(book);
  };

  const formatRelativeTime = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (recentBooks.length === 0) {
    return (
      <div className={`bg-gray-50 border-2 border-gray-300 p-4 ${className}`}>
        <h3 className="text-lg font-bold text-black mb-2">Recent Books</h3>
        <p className="text-gray-600 text-sm">No books yet. Create your first book to get started!</p>
      </div>
    );
  }

  return (
    <div className={`bg-gray-50 border-2 border-gray-300 p-4 ${className}`}>
      <h3 className="text-lg font-bold text-black mb-4">Recent Books</h3>
      <div className="space-y-3">
        {recentBooks.map((book) => {
          const isCurrentBook = currentBook?.id === book.id;
          
          return (
            <div
              key={book.id}
              onClick={() => handleBookSelect(book)}
              className={`p-3 border border-gray-300 cursor-pointer hover:border-black transition-colors ${
                isCurrentBook ? 'border-black bg-white' : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-black text-sm truncate">
                      {book.metadata.subject}
                    </h4>
                    {book.isRecent && (
                      <span className="bg-purple-100 text-purple-800 text-xs font-bold px-1 py-0.5 rounded">
                        NEW
                      </span>
                    )}
                    {isCurrentBook && (
                      <span className="bg-blue-100 text-blue-800 text-xs font-bold px-1 py-0.5 rounded">
                        CURRENT
                      </span>
                    )}
                  </div>
                  
                  <p className="text-xs text-gray-600 mb-2">
                    {book.metadata.era}s • {book.totalChapters} chapters
                  </p>
                  
                  {showProgress && (
                    <div className="mb-2">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Progress</span>
                        <span>{book.progressPercentage}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-1.5 border border-gray-300">
                        <div 
                          className={`h-full transition-all duration-300 ${
                            book.progressPercentage === 100 ? 'bg-green-600' : 
                            book.progressPercentage > 0 ? 'bg-blue-600' : 'bg-gray-400'
                          }`}
                          style={{ width: `${book.progressPercentage}%` }}
                        />
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs text-gray-500">
                    Last accessed: {formatRelativeTime(book.lastAccessed)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      
      {sessionBooks.length > maxBooks && (
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            Showing {maxBooks} of {sessionBooks.length} books
          </p>
        </div>
      )}
    </div>
  );
}
