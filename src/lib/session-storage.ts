/**
 * Session Storage Utilities
 * Handles book persistence and session management
 */

import { Book, BookMetadata, Chapter } from '@/types/book';

export interface SessionData {
  books: Book[];
  currentBookId?: string;
  lastAccessed: string;
}

export interface BookProgress {
  bookId: string;
  currentChapterId?: string;
  completedChapters: string[];
  lastReadAt: string;
  totalReadingTime: number; // in minutes
}

export interface MemoryStats {
  totalBooks: number;
  totalChapters: number;
  totalContentSize: number; // in bytes
  estimatedMemoryUsage: number; // in MB
  oldestBookAge: number; // in hours
  lastCleanup: string;
}

export interface CleanupPolicy {
  maxBooks: number;
  maxChaptersPerBook: number;
  maxContentSizePerChapter: number; // in bytes
  maxTotalContentSize: number; // in bytes
  sessionExpiryHours: number;
  autoCleanupEnabled: boolean;
  compressionEnabled: boolean;
}

export interface CleanupStats {
  totalBooks: number;
  completedBooks: number;
  incompleteBooks: number;
  totalChapters: number;
  completedChapters: number;
  totalContentSize: number;
  oldestBookAge: number;
  newestBookAge: number;
  estimatedSavings: {
    clearCompleted: number;
    clearOld24h: number;
    clearOld7d: number;
    clearAll: number;
  };
}

export class SessionStorage {
  private static readonly STORAGE_KEY = 'infinite-library-session';
  private static readonly CLEANUP_KEY = 'infinite-library-cleanup';
  private static readonly MAX_BOOKS_PER_SESSION = 10; // Prevent memory bloat
  private static readonly SESSION_EXPIRY_HOURS = 24; // Auto-cleanup old sessions
  private static readonly MAX_CONTENT_SIZE_PER_CHAPTER = 50000; // 50KB per chapter
  private static readonly MAX_TOTAL_CONTENT_SIZE = 5000000; // 5MB total
  private static readonly CLEANUP_INTERVAL_MS = 300000; // 5 minutes

  private static cleanupTimer: NodeJS.Timeout | null = null;
  private static cleanupPolicy: CleanupPolicy = {
    maxBooks: 10,
    maxChaptersPerBook: 20,
    maxContentSizePerChapter: 50000,
    maxTotalContentSize: 5000000,
    sessionExpiryHours: 24,
    autoCleanupEnabled: true,
    compressionEnabled: true,
  };

  /**
   * Get the current session data from localStorage
   */
  private static getSessionData(): SessionData {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) {
        return {
          books: [],
          lastAccessed: new Date().toISOString(),
        };
      }

      const data = JSON.parse(stored) as SessionData;
      
      // Check if session has expired
      const lastAccessed = new Date(data.lastAccessed);
      const now = new Date();
      const hoursSinceLastAccess = (now.getTime() - lastAccessed.getTime()) / (1000 * 60 * 60);
      
      if (hoursSinceLastAccess > this.SESSION_EXPIRY_HOURS) {
        this.clearSession();
        return {
          books: [],
          lastAccessed: new Date().toISOString(),
        };
      }

      return data;
    } catch (error) {
      console.error('Error reading session data:', error);
      return {
        books: [],
        lastAccessed: new Date().toISOString(),
      };
    }
  }

  /**
   * Save session data to localStorage
   */
  private static saveSessionData(data: SessionData): void {
    try {
      const updatedData = {
        ...data,
        lastAccessed: new Date().toISOString(),
      };
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedData));
    } catch (error) {
      console.error('Error saving session data:', error);
    }
  }

  /**
   * Save a book to the session
   */
  static saveBook(book: Book): void {
    const sessionData = this.getSessionData();
    
    // Check if book already exists and update it
    const existingIndex = sessionData.books.findIndex(b => b.id === book.id);
    if (existingIndex >= 0) {
      sessionData.books[existingIndex] = book;
    } else {
      // Add new book, but limit total books to prevent memory issues
      if (sessionData.books.length >= this.MAX_BOOKS_PER_SESSION) {
        // Remove oldest book (FIFO)
        sessionData.books.shift();
      }
      sessionData.books.push(book);
    }

    // Set as current book
    sessionData.currentBookId = book.id;
    
    this.saveSessionData(sessionData);
  }

  /**
   * Get a book by ID
   */
  static getBook(bookId: string): Book | null {
    const sessionData = this.getSessionData();
    return sessionData.books.find(book => book.id === bookId) || null;
  }

  /**
   * Get the current book
   */
  static getCurrentBook(): Book | null {
    const sessionData = this.getSessionData();
    if (!sessionData.currentBookId) {
      return null;
    }
    return this.getBook(sessionData.currentBookId);
  }

  /**
   * Set the current book
   */
  static setCurrentBook(bookId: string): void {
    const sessionData = this.getSessionData();
    const book = sessionData.books.find(b => b.id === bookId);
    if (book) {
      sessionData.currentBookId = bookId;
      this.saveSessionData(sessionData);
    }
  }

  /**
   * Get all books in the session
   */
  static getAllBooks(): Book[] {
    const sessionData = this.getSessionData();
    return [...sessionData.books]; // Return copy to prevent mutation
  }

  /**
   * Update a chapter's content in a book
   */
  static updateChapterContent(bookId: string, chapterId: string, content: string): void {
    const sessionData = this.getSessionData();
    const book = sessionData.books.find(b => b.id === bookId);
    
    if (book) {
      const chapter = book.tableOfContents.find(c => c.id === chapterId);
      if (chapter) {
        chapter.content = content;
        chapter.generatedAt = new Date().toISOString();
        this.saveSessionData(sessionData);
      }
    }
  }

  /**
   * Update reading progress for a book
   */
  static updateReadingProgress(bookId: string, currentChapterId?: string): void {
    const sessionData = this.getSessionData();
    const book = sessionData.books.find(b => b.id === bookId);
    
    if (book) {
      book.currentChapterId = currentChapterId;
      this.saveSessionData(sessionData);
    }
  }

  /**
   * Delete a book from the session
   */
  static deleteBook(bookId: string): void {
    const sessionData = this.getSessionData();
    sessionData.books = sessionData.books.filter(book => book.id !== bookId);
    
    // If we deleted the current book, clear the current book reference
    if (sessionData.currentBookId === bookId) {
      sessionData.currentBookId = undefined;
    }
    
    this.saveSessionData(sessionData);
  }

  /**
   * Clear all session data
   */
  static clearSession(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      localStorage.removeItem(this.CLEANUP_KEY);
    } catch (error) {
      console.error('Error clearing session data:', error);
    }
  }

  /**
   * Clear only books but keep settings
   */
  static clearBooks(): void {
    try {
      const data = this.getSessionData();
      const clearedData: SessionData = {
        books: [],
        currentBookId: undefined,
        lastAccessed: new Date().toISOString(),
      };
      this.saveSessionData(clearedData);
    } catch (error) {
      console.error('Error clearing books:', error);
    }
  }

  /**
   * Clear only completed books (keep books with unread chapters)
   */
  static clearCompletedBooks(): void {
    try {
      const data = this.getSessionData();
      const incompleteBooks = data.books.filter(book => {
        const hasUnreadChapters = book.tableOfContents.some(chapter => !chapter.content);
        return hasUnreadChapters;
      });

      const clearedData: SessionData = {
        books: incompleteBooks,
        currentBookId: incompleteBooks.find(book => book.id === data.currentBookId) ? data.currentBookId : undefined,
        lastAccessed: new Date().toISOString(),
      };
      this.saveSessionData(clearedData);
    } catch (error) {
      console.error('Error clearing completed books:', error);
    }
  }

  /**
   * Clear books older than specified hours
   */
  static clearOldBooks(hoursOld: number): void {
    try {
      const data = this.getSessionData();
      const cutoffTime = new Date(Date.now() - hoursOld * 60 * 60 * 1000);
      
      const recentBooks = data.books.filter(book => {
        const bookTime = new Date(book.createdAt).getTime();
        return bookTime > cutoffTime.getTime();
      });

      const clearedData: SessionData = {
        books: recentBooks,
        currentBookId: recentBooks.find(book => book.id === data.currentBookId) ? data.currentBookId : undefined,
        lastAccessed: new Date().toISOString(),
      };
      this.saveSessionData(clearedData);
    } catch (error) {
      console.error('Error clearing old books:', error);
    }
  }

  /**
   * Clear all data including settings and preferences
   */
  static clearAllData(): void {
    try {
      // Clear all infinite-library related data
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('infinite-library')) {
          keysToRemove.push(key);
        }
      }
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
    } catch (error) {
      console.error('Error clearing all data:', error);
    }
  }

  /**
   * Get session data size in bytes
   */
  static getSessionDataSize(): number {
    try {
      const data = this.getSessionData();
      return JSON.stringify(data).length;
    } catch (error) {
      console.error('Error calculating session data size:', error);
      return 0;
    }
  }

  /**
   * Get detailed cleanup statistics
   */
  static getCleanupStats(): CleanupStats {
    const data = this.getSessionData();
    const stats = this.getMemoryStats();
    
    const completedBooks = data.books.filter(book => 
      book.tableOfContents.every(chapter => chapter.content)
    ).length;
    
    const incompleteBooks = data.books.length - completedBooks;
    
    const completedChapters = data.books.reduce((total, book) => 
      total + book.tableOfContents.filter(chapter => chapter.content).length, 0
    );
    
    const totalChapters = data.books.reduce((total, book) => 
      total + book.tableOfContents.length, 0
    );

    // Calculate estimated savings
    const completedBooksData = data.books.filter(book => 
      book.tableOfContents.every(chapter => chapter.content)
    );
    
    const completedBooksSize = completedBooksData.reduce((total, book) => 
      total + book.tableOfContents.reduce((bookTotal, chapter) => 
        bookTotal + (chapter.content?.length || 0), 0
      ), 0
    );

    const now = Date.now();
    const old24hBooks = data.books.filter(book => 
      (now - new Date(book.createdAt).getTime()) > 24 * 60 * 60 * 1000
    );
    
    const old7dBooks = data.books.filter(book => 
      (now - new Date(book.createdAt).getTime()) > 7 * 24 * 60 * 60 * 1000
    );

    const old24hSize = old24hBooks.reduce((total, book) => 
      total + book.tableOfContents.reduce((bookTotal, chapter) => 
        bookTotal + (chapter.content?.length || 0), 0
      ), 0
    );

    const old7dSize = old7dBooks.reduce((total, book) => 
      total + book.tableOfContents.reduce((bookTotal, chapter) => 
        bookTotal + (chapter.content?.length || 0), 0
      ), 0
    );

    return {
      totalBooks: data.books.length,
      completedBooks,
      incompleteBooks,
      totalChapters,
      completedChapters,
      totalContentSize: stats.totalContentSize,
      oldestBookAge: stats.oldestBookAge,
      newestBookAge: data.books.length > 0 ? 
        (now - Math.min(...data.books.map(book => new Date(book.createdAt).getTime()))) / (1000 * 60 * 60) : 0,
      estimatedSavings: {
        clearCompleted: completedBooksSize,
        clearOld24h: old24hSize,
        clearOld7d: old7dSize,
        clearAll: stats.totalContentSize,
      },
    };
  }

  /**
   * Get session statistics
   */
  static getSessionStats(): {
    totalBooks: number;
    currentBookId?: string;
    lastAccessed: string;
    totalChapters: number;
    completedChapters: number;
  } {
    const sessionData = this.getSessionData();
    const totalChapters = sessionData.books.reduce((total, book) => total + book.tableOfContents.length, 0);
    const completedChapters = sessionData.books.reduce((total, book) => 
      total + book.tableOfContents.filter(chapter => chapter.content).length, 0
    );

    return {
      totalBooks: sessionData.books.length,
      currentBookId: sessionData.currentBookId,
      lastAccessed: sessionData.lastAccessed,
      totalChapters,
      completedChapters,
    };
  }

  /**
   * Check if localStorage is available
   */
  static isAvailable(): boolean {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Export session data for backup
   */
  static exportSessionData(): string {
    const sessionData = this.getSessionData();
    return JSON.stringify(sessionData, null, 2);
  }

  /**
   * Import session data from backup
   */
  static importSessionData(jsonData: string): boolean {
    try {
      const data = JSON.parse(jsonData) as SessionData;
      
      // Validate the data structure
      if (!data.books || !Array.isArray(data.books)) {
        throw new Error('Invalid session data format');
      }

      this.saveSessionData(data);
      return true;
    } catch (error) {
      console.error('Error importing session data:', error);
      return false;
    }
  }

  // ==================== CLEANUP AND MEMORY MANAGEMENT ====================

  /**
   * Initialize automatic cleanup
   */
  static initializeCleanup(): void {
    if (typeof window === 'undefined') return;
    
    // Clear existing timer
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }

    // Start cleanup timer if enabled
    if (this.cleanupPolicy.autoCleanupEnabled) {
      this.cleanupTimer = setInterval(() => {
        this.performCleanup();
      }, this.CLEANUP_INTERVAL_MS);
    }

    // Perform initial cleanup
    this.performCleanup();
  }

  /**
   * Stop automatic cleanup
   */
  static stopCleanup(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  /**
   * Perform comprehensive cleanup based on policy
   */
  static performCleanup(): void {
    try {
      const data = this.getSessionData();
      let needsSave = false;
      let cleanedBooks = [...data.books];

      // 1. Remove expired books
      const now = new Date();
      cleanedBooks = cleanedBooks.filter(book => {
        const bookAge = (now.getTime() - new Date(book.createdAt).getTime()) / (1000 * 60 * 60);
        return bookAge <= this.cleanupPolicy.sessionExpiryHours;
      });

      if (cleanedBooks.length !== data.books.length) {
        needsSave = true;
        console.log(`Cleaned up ${data.books.length - cleanedBooks.length} expired books`);
      }

      // 2. Limit number of books
      if (cleanedBooks.length > this.cleanupPolicy.maxBooks) {
        // Sort by last accessed (most recent first)
        cleanedBooks.sort((a, b) => {
          const aTime = new Date(a.metadata.generatedAt || a.createdAt).getTime();
          const bTime = new Date(b.metadata.generatedAt || b.createdAt).getTime();
          return bTime - aTime;
        });

        const removedCount = cleanedBooks.length - this.cleanupPolicy.maxBooks;
        cleanedBooks = cleanedBooks.slice(0, this.cleanupPolicy.maxBooks);
        needsSave = true;
        console.log(`Removed ${removedCount} oldest books to stay within limit`);
      }

      // 3. Clean up individual books
      const originalBookCount = cleanedBooks.length;
      cleanedBooks = cleanedBooks.map(book => {
        const cleanedBook = this.cleanupBook(book);
        return cleanedBook;
      }).filter(book => book !== null) as Book[];

      if (cleanedBooks.length !== originalBookCount) {
        needsSave = true;
      }

      // 4. Compress content if enabled
      if (this.cleanupPolicy.compressionEnabled) {
        cleanedBooks = cleanedBooks.map(book => this.compressBook(book));
      }

      // 5. Check total content size
      const totalSize = this.calculateTotalContentSize(cleanedBooks);
      if (totalSize > this.cleanupPolicy.maxTotalContentSize) {
        cleanedBooks = this.reduceContentSize(cleanedBooks);
        needsSave = true;
        console.log(`Reduced content size to stay within ${this.cleanupPolicy.maxTotalContentSize} bytes`);
      }

      // 6. Update current book if it was removed
      let currentBookId = data.currentBookId;
      if (currentBookId && !cleanedBooks.find(book => book.id === currentBookId)) {
        currentBookId = cleanedBooks.length > 0 ? cleanedBooks[0].id : undefined;
        needsSave = true;
      }

      // 7. Save cleaned data
      if (needsSave) {
        const cleanedData: SessionData = {
          books: cleanedBooks,
          currentBookId,
          lastAccessed: new Date().toISOString(),
        };
        this.saveSessionData(cleanedData);
      }

      // 8. Update cleanup timestamp
      this.updateCleanupTimestamp();

    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  /**
   * Clean up individual book content
   */
  private static cleanupBook(book: Book): Book | null {
    try {
      // Remove chapters with no content
      const cleanedChapters = book.tableOfContents.filter(chapter => 
        chapter.content && chapter.content.trim().length > 0
      );

      // Limit number of chapters
      if (cleanedChapters.length > this.cleanupPolicy.maxChaptersPerBook) {
        cleanedChapters.splice(this.cleanupPolicy.maxChaptersPerBook);
      }

      // Truncate chapter content if too large
      const truncatedChapters = cleanedChapters.map(chapter => {
        if (chapter.content && chapter.content.length > this.cleanupPolicy.maxContentSizePerChapter) {
          return {
            ...chapter,
            content: chapter.content.substring(0, this.cleanupPolicy.maxContentSizePerChapter) + '... [truncated]'
          };
        }
        return chapter;
      });

      // Return null if book has no valid chapters
      if (truncatedChapters.length === 0) {
        return null;
      }

      return {
        ...book,
        tableOfContents: truncatedChapters,
      };
    } catch (error) {
      console.error('Error cleaning up book:', error);
      return null;
    }
  }

  /**
   * Compress book content (simple compression)
   */
  private static compressBook(book: Book): Book {
    if (!this.cleanupPolicy.compressionEnabled) return book;

    try {
      const compressedChapters = book.tableOfContents.map(chapter => {
        if (!chapter.content) return chapter;

        // Simple compression: remove extra whitespace and compress repeated characters
        const compressed = chapter.content
          .replace(/\s+/g, ' ') // Replace multiple whitespace with single space
          .replace(/\n\s*\n/g, '\n\n') // Replace multiple newlines with double newline
          .trim();

        return {
          ...chapter,
          content: compressed,
        };
      });

      return {
        ...book,
        tableOfContents: compressedChapters,
      };
    } catch (error) {
      console.error('Error compressing book:', error);
      return book;
    }
  }

  /**
   * Calculate total content size in bytes
   */
  private static calculateTotalContentSize(books: Book[]): number {
    return books.reduce((total, book) => {
      return total + book.tableOfContents.reduce((bookTotal, chapter) => {
        return bookTotal + (chapter.content ? chapter.content.length : 0);
      }, 0);
    }, 0);
  }

  /**
   * Reduce content size by removing oldest chapters
   */
  private static reduceContentSize(books: Book[]): Book[] {
    const targetSize = this.cleanupPolicy.maxTotalContentSize * 0.8; // 80% of max size
    let currentSize = this.calculateTotalContentSize(books);

    if (currentSize <= targetSize) return books;

    // Create a list of all chapters with their book and chapter info
    const allChapters: Array<{
      bookId: string;
      chapterId: string;
      content: string;
      createdAt: string;
    }> = [];

    books.forEach(book => {
      book.tableOfContents.forEach(chapter => {
        if (chapter.content) {
          allChapters.push({
            bookId: book.id,
            chapterId: chapter.id,
            content: chapter.content,
            createdAt: chapter.generatedAt || book.createdAt,
          });
        }
      });
    });

    // Sort by creation date (oldest first)
    allChapters.sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    // Remove chapters until we're under the target size
    const chaptersToRemove = new Set<string>();
    for (const chapter of allChapters) {
      if (currentSize <= targetSize) break;
      
      chaptersToRemove.add(`${chapter.bookId}-${chapter.chapterId}`);
      currentSize -= chapter.content.length;
    }

    // Apply removals to books
    return books.map(book => ({
      ...book,
      tableOfContents: book.tableOfContents.map(chapter => {
        const key = `${book.id}-${chapter.id}`;
        if (chaptersToRemove.has(key)) {
          return {
            ...chapter,
            content: undefined,
          };
        }
        return chapter;
      }),
    }));
  }

  /**
   * Get memory usage statistics
   */
  static getMemoryStats(): MemoryStats {
    const data = this.getSessionData();
    const totalBooks = data.books.length;
    const totalChapters = data.books.reduce((sum, book) => sum + book.tableOfContents.length, 0);
    const totalContentSize = this.calculateTotalContentSize(data.books);
    const estimatedMemoryUsage = totalContentSize / (1024 * 1024); // Convert to MB

    // Find oldest book
    const oldestBook = data.books.reduce((oldest, book) => {
      const bookTime = new Date(book.createdAt).getTime();
      const oldestTime = oldest ? new Date(oldest.createdAt).getTime() : Infinity;
      return bookTime < oldestTime ? book : oldest;
    }, null as Book | null);

    const oldestBookAge = oldestBook 
      ? (Date.now() - new Date(oldestBook.createdAt).getTime()) / (1000 * 60 * 60)
      : 0;

    const lastCleanup = this.getLastCleanupTime();

    return {
      totalBooks,
      totalChapters,
      totalContentSize,
      estimatedMemoryUsage,
      oldestBookAge,
      lastCleanup,
    };
  }

  /**
   * Update cleanup policy
   */
  static updateCleanupPolicy(policy: Partial<CleanupPolicy>): void {
    this.cleanupPolicy = { ...this.cleanupPolicy, ...policy };
    
    // Restart cleanup with new policy
    this.stopCleanup();
    this.initializeCleanup();
  }

  /**
   * Get current cleanup policy
   */
  static getCleanupPolicy(): CleanupPolicy {
    return { ...this.cleanupPolicy };
  }

  /**
   * Force immediate cleanup
   */
  static forceCleanup(): void {
    this.performCleanup();
  }

  /**
   * Get last cleanup timestamp
   */
  private static getLastCleanupTime(): string {
    try {
      const stored = localStorage.getItem(this.CLEANUP_KEY);
      return stored || new Date().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  /**
   * Update cleanup timestamp
   */
  private static updateCleanupTimestamp(): void {
    try {
      localStorage.setItem(this.CLEANUP_KEY, new Date().toISOString());
    } catch (error) {
      console.error('Error updating cleanup timestamp:', error);
    }
  }

  /**
   * Reset cleanup policy to defaults
   */
  static resetCleanupPolicy(): void {
    this.cleanupPolicy = {
      maxBooks: 10,
      maxChaptersPerBook: 20,
      maxContentSizePerChapter: 50000,
      maxTotalContentSize: 5000000,
      sessionExpiryHours: 24,
      autoCleanupEnabled: true,
      compressionEnabled: true,
    };
    this.stopCleanup();
    this.initializeCleanup();
  }
}
