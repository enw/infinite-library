/**
 * Unit tests for Session Storage Clear Functionality
 */

import { SessionStorage } from './session-storage';
import { Book, BookMetadata, Chapter } from '@/types/book';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (index: number) => {
      const keys = Object.keys(store);
      return keys[index] || null;
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

const createMockBook = (id: string, createdAt: string, hasContent: boolean = true): Book => ({
  id,
  metadata: {
    era: 1800,
    subject: `Test Book ${id}`,
    length: 'medium' as const,
    generatedAt: createdAt,
    id,
  },
  tableOfContents: [
    {
      id: 'ch1',
      title: 'Chapter 1',
      content: hasContent ? 'Content for chapter 1' : undefined,
      generatedAt: createdAt,
    },
    {
      id: 'ch2',
      title: 'Chapter 2',
      content: hasContent ? 'Content for chapter 2' : undefined,
      generatedAt: createdAt,
    },
  ],
  createdAt,
});

describe('SessionStorage Clear Functionality', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('Basic Clear Operations', () => {
    it('should clear all session data', () => {
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z');
      const book2 = createMockBook('book2', '2024-01-02T10:00:00.000Z');
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);

      expect(SessionStorage.getAllBooks()).toHaveLength(2);

      SessionStorage.clearSession();

      expect(SessionStorage.getAllBooks()).toHaveLength(0);
      expect(SessionStorage.getCurrentBook()).toBeNull();
    });

    it('should clear only books but keep settings', () => {
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z');
      SessionStorage.saveBook(book1);
      SessionStorage.setCurrentBook('book1');

      expect(SessionStorage.getAllBooks()).toHaveLength(1);
      expect(SessionStorage.getCurrentBook()).not.toBeNull();

      SessionStorage.clearBooks();

      expect(SessionStorage.getAllBooks()).toHaveLength(0);
      expect(SessionStorage.getCurrentBook()).toBeNull();
    });

    it('should clear all data including settings', () => {
      // Clear localStorage first
      localStorage.clear();
      
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z');
      SessionStorage.saveBook(book1);

      // Add some cleanup data
      localStorage.setItem('infinite-library-cleanup', 'test');

      // Verify data exists before clearing
      expect(SessionStorage.getAllBooks()).toHaveLength(1);
      expect(localStorage.getItem('infinite-library-cleanup')).toBe('test');

      SessionStorage.clearAllData();

      // After clearing all data, the session should be empty
      expect(SessionStorage.getAllBooks()).toHaveLength(0);
      expect(localStorage.getItem('infinite-library-cleanup')).toBeNull();
    });
  });

  describe('Selective Clear Operations', () => {
    it('should clear only completed books', () => {
      const completedBook = createMockBook('completed', '2024-01-01T10:00:00.000Z', true);
      const incompleteBook = createMockBook('incomplete', '2024-01-02T10:00:00.000Z', false);
      
      SessionStorage.saveBook(completedBook);
      SessionStorage.saveBook(incompleteBook);

      expect(SessionStorage.getAllBooks()).toHaveLength(2);

      SessionStorage.clearCompletedBooks();

      const remainingBooks = SessionStorage.getAllBooks();
      expect(remainingBooks).toHaveLength(1);
      expect(remainingBooks[0].id).toBe('incomplete');
    });

    it('should clear books older than specified hours', () => {
      const oldBook = createMockBook('old', new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString());
      const newBook = createMockBook('new', new Date().toISOString());
      
      SessionStorage.saveBook(oldBook);
      SessionStorage.saveBook(newBook);

      expect(SessionStorage.getAllBooks()).toHaveLength(2);

      SessionStorage.clearOldBooks(24);

      const remainingBooks = SessionStorage.getAllBooks();
      expect(remainingBooks).toHaveLength(1);
      expect(remainingBooks[0].id).toBe('new');
    });

    it('should not clear books within the specified time range', () => {
      const recentBook = createMockBook('recent', new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString());
      const veryRecentBook = createMockBook('very-recent', new Date().toISOString());
      
      SessionStorage.saveBook(recentBook);
      SessionStorage.saveBook(veryRecentBook);

      expect(SessionStorage.getAllBooks()).toHaveLength(2);

      SessionStorage.clearOldBooks(24);

      const remainingBooks = SessionStorage.getAllBooks();
      expect(remainingBooks).toHaveLength(2);
    });
  });

  describe('Data Size and Statistics', () => {
    it('should calculate session data size correctly', () => {
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z');
      SessionStorage.saveBook(book1);

      const size = SessionStorage.getSessionDataSize();
      expect(size).toBeGreaterThan(0);
      expect(typeof size).toBe('number');
    });

    it('should return minimal size for empty session', () => {
      const size = SessionStorage.getSessionDataSize();
      // Empty session still has some structure (books: [], lastAccessed: timestamp)
      expect(size).toBeGreaterThan(0);
      expect(size).toBeLessThan(100); // Should be small
    });

    it('should provide detailed cleanup statistics', () => {
      const completedBook = createMockBook('completed', '2024-01-01T10:00:00.000Z', true);
      const incompleteBook = createMockBook('incomplete', '2024-01-02T10:00:00.000Z', false);
      
      SessionStorage.saveBook(completedBook);
      SessionStorage.saveBook(incompleteBook);

      const stats = SessionStorage.getCleanupStats();

      expect(stats.totalBooks).toBe(2);
      expect(stats.completedBooks).toBe(1);
      expect(stats.incompleteBooks).toBe(1);
      expect(stats.totalChapters).toBe(4);
      expect(stats.completedChapters).toBe(2);
      expect(stats.totalContentSize).toBeGreaterThan(0);
      expect(stats.oldestBookAge).toBeGreaterThan(0);
      expect(stats.newestBookAge).toBeGreaterThanOrEqual(0);
      expect(stats.estimatedSavings).toBeDefined();
      expect(stats.estimatedSavings.clearCompleted).toBeGreaterThan(0);
      expect(stats.estimatedSavings.clearAll).toBeGreaterThan(0);
    });

    it('should handle empty session statistics', () => {
      const stats = SessionStorage.getCleanupStats();

      expect(stats.totalBooks).toBe(0);
      expect(stats.completedBooks).toBe(0);
      expect(stats.incompleteBooks).toBe(0);
      expect(stats.totalChapters).toBe(0);
      expect(stats.completedChapters).toBe(0);
      expect(stats.totalContentSize).toBe(0);
      expect(stats.oldestBookAge).toBe(0);
      expect(stats.newestBookAge).toBe(0);
    });
  });

  describe('Current Book Management', () => {
    it('should clear current book when it is removed', () => {
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z');
      const book2 = createMockBook('book2', '2024-01-02T10:00:00.000Z');
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);
      SessionStorage.setCurrentBook('book1');

      expect(SessionStorage.getCurrentBook()?.id).toBe('book1');

      // Clear the first book
      SessionStorage.deleteBook('book1');

      // Current book should be cleared since book1 was deleted
      expect(SessionStorage.getCurrentBook()).toBeNull();
    });

    it('should update current book when clearing completed books', () => {
      const completedBook = createMockBook('completed', '2024-01-01T10:00:00.000Z', true);
      const incompleteBook = createMockBook('incomplete', '2024-01-02T10:00:00.000Z', false);
      
      SessionStorage.saveBook(completedBook);
      SessionStorage.saveBook(incompleteBook);
      SessionStorage.setCurrentBook('completed');

      expect(SessionStorage.getCurrentBook()?.id).toBe('completed');

      SessionStorage.clearCompletedBooks();

      // Current book should be cleared since it was completed
      expect(SessionStorage.getCurrentBook()).toBeNull();
    });

    it('should keep current book when it is not removed', () => {
      const completedBook = createMockBook('completed', '2024-01-01T10:00:00.000Z', true);
      const incompleteBook = createMockBook('incomplete', '2024-01-02T10:00:00.000Z', false);
      
      SessionStorage.saveBook(completedBook);
      SessionStorage.saveBook(incompleteBook);
      SessionStorage.setCurrentBook('incomplete');

      expect(SessionStorage.getCurrentBook()?.id).toBe('incomplete');

      SessionStorage.clearCompletedBooks();

      // Current book should remain since it was not completed
      expect(SessionStorage.getCurrentBook()?.id).toBe('incomplete');
    });
  });

  describe('Error Handling', () => {
    it('should handle errors during clear operations gracefully', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Mock localStorage to throw error
      const originalRemoveItem = localStorage.removeItem;
      localStorage.removeItem = jest.fn(() => {
        throw new Error('Storage error');
      });

      SessionStorage.clearSession();

      expect(consoleSpy).toHaveBeenCalledWith('Error clearing session data:', expect.any(Error));

      // Restore
      localStorage.removeItem = originalRemoveItem;
      consoleSpy.mockRestore();
    });

    it('should handle errors during clear books operation', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Mock localStorage to throw error during save
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error('Storage error');
      });

      SessionStorage.clearBooks();

      expect(consoleSpy).toHaveBeenCalled();

      // Restore
      localStorage.setItem = originalSetItem;
      consoleSpy.mockRestore();
    });
  });

  describe('Edge Cases', () => {
    it('should handle clearing when no books exist', () => {
      expect(() => {
        SessionStorage.clearBooks();
        SessionStorage.clearCompletedBooks();
        SessionStorage.clearOldBooks(24);
      }).not.toThrow();
    });

    it('should handle clearing when all books are completed', () => {
      const completedBook1 = createMockBook('completed1', '2024-01-01T10:00:00.000Z', true);
      const completedBook2 = createMockBook('completed2', '2024-01-02T10:00:00.000Z', true);
      
      SessionStorage.saveBook(completedBook1);
      SessionStorage.saveBook(completedBook2);

      const booksBefore = SessionStorage.getAllBooks();
      expect(booksBefore).toHaveLength(2);

      SessionStorage.clearCompletedBooks();

      const booksAfter = SessionStorage.getAllBooks();
      expect(booksAfter).toHaveLength(0);
    });

    it('should handle clearing when all books are old', () => {
      const oldBook1 = createMockBook('old1', new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString());
      const oldBook2 = createMockBook('old2', new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString());
      
      SessionStorage.saveBook(oldBook1);
      SessionStorage.saveBook(oldBook2);

      const booksBefore = SessionStorage.getAllBooks();
      expect(booksBefore).toHaveLength(2);

      SessionStorage.clearOldBooks(24);

      const booksAfter = SessionStorage.getAllBooks();
      expect(booksAfter).toHaveLength(0);
    });
  });
});
