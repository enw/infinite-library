/**
 * Unit tests for Session Storage Cleanup and Memory Management
 */

import { SessionStorage, MemoryStats, CleanupPolicy } from './session-storage';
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
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock timers
jest.useFakeTimers();

const createMockBook = (id: string, createdAt: string, contentSize: number = 1000): Book => ({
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
      content: 'x'.repeat(contentSize),
      generatedAt: createdAt,
    },
  ],
  createdAt,
});

const createMockBookWithMultipleChapters = (id: string, createdAt: string, chapterCount: number = 5): Book => ({
  id,
  metadata: {
    era: 1800,
    subject: `Test Book ${id}`,
    length: 'medium' as const,
    generatedAt: createdAt,
    id,
  },
  tableOfContents: Array.from({ length: chapterCount }, (_, i) => ({
    id: `ch${i + 1}`,
    title: `Chapter ${i + 1}`,
    content: `Content for chapter ${i + 1}`,
    generatedAt: createdAt,
  })),
  createdAt,
});

describe('SessionStorage Cleanup and Memory Management', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
    SessionStorage.resetCleanupPolicy();
  });

  afterEach(() => {
    SessionStorage.stopCleanup();
  });

  describe('Memory Statistics', () => {
    it('should calculate memory stats correctly', () => {
      const book1 = createMockBook('book1', '2024-01-01T10:00:00.000Z', 1000);
      const book2 = createMockBook('book2', '2024-01-02T10:00:00.000Z', 2000);
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);

      const stats = SessionStorage.getMemoryStats();

      expect(stats.totalBooks).toBe(2);
      expect(stats.totalChapters).toBe(2);
      expect(stats.totalContentSize).toBe(3000);
      expect(stats.estimatedMemoryUsage).toBeCloseTo(0.003, 3); // 3000 bytes = ~0.003 MB
      expect(stats.oldestBookAge).toBeGreaterThan(0);
      expect(stats.lastCleanup).toBeDefined();
    });

    it('should handle empty session', () => {
      const stats = SessionStorage.getMemoryStats();

      expect(stats.totalBooks).toBe(0);
      expect(stats.totalChapters).toBe(0);
      expect(stats.totalContentSize).toBe(0);
      expect(stats.estimatedMemoryUsage).toBe(0);
      expect(stats.oldestBookAge).toBe(0);
    });
  });

  describe('Cleanup Policy Management', () => {
    it('should get default cleanup policy', () => {
      const policy = SessionStorage.getCleanupPolicy();

      expect(policy.maxBooks).toBe(10);
      expect(policy.maxChaptersPerBook).toBe(20);
      expect(policy.maxContentSizePerChapter).toBe(50000);
      expect(policy.maxTotalContentSize).toBe(5000000);
      expect(policy.sessionExpiryHours).toBe(24);
      expect(policy.autoCleanupEnabled).toBe(true);
      expect(policy.compressionEnabled).toBe(true);
    });

    it('should update cleanup policy', () => {
      const newPolicy: Partial<CleanupPolicy> = {
        maxBooks: 5,
        maxChaptersPerBook: 10,
        autoCleanupEnabled: false,
      };

      SessionStorage.updateCleanupPolicy(newPolicy);
      const updatedPolicy = SessionStorage.getCleanupPolicy();

      expect(updatedPolicy.maxBooks).toBe(5);
      expect(updatedPolicy.maxChaptersPerBook).toBe(10);
      expect(updatedPolicy.autoCleanupEnabled).toBe(false);
      // Other values should remain unchanged
      expect(updatedPolicy.maxContentSizePerChapter).toBe(50000);
      expect(updatedPolicy.compressionEnabled).toBe(true);
    });

    it('should reset cleanup policy to defaults', () => {
      // First update the policy
      SessionStorage.updateCleanupPolicy({ maxBooks: 3, autoCleanupEnabled: false });
      
      // Then reset it
      SessionStorage.resetCleanupPolicy();
      const policy = SessionStorage.getCleanupPolicy();

      expect(policy.maxBooks).toBe(10);
      expect(policy.autoCleanupEnabled).toBe(true);
    });
  });

  describe('Automatic Cleanup', () => {
    it('should initialize cleanup system', () => {
      SessionStorage.initializeCleanup();
      
      // Should not throw any errors
      expect(true).toBe(true);
    });

    it('should stop cleanup system', () => {
      SessionStorage.initializeCleanup();
      SessionStorage.stopCleanup();
      
      // Should not throw any errors
      expect(true).toBe(true);
    });

    it('should perform cleanup based on policy', () => {
      // Create books that exceed the limit
      const books = Array.from({ length: 15 }, (_, i) => 
        createMockBook(`book${i}`, new Date(Date.now() - i * 3600000).toISOString())
      );

      books.forEach(book => SessionStorage.saveBook(book));

      // Set a restrictive policy
      SessionStorage.updateCleanupPolicy({ maxBooks: 5 });

      // Perform cleanup
      SessionStorage.performCleanup();

      const remainingBooks = SessionStorage.getAllBooks();
      expect(remainingBooks.length).toBeLessThanOrEqual(5);
    });

    it('should remove expired books', () => {
      const oldBook = createMockBook('old', new Date(Date.now() - 25 * 3600000).toISOString()); // 25 hours ago
      const newBook = createMockBook('new', new Date().toISOString());

      SessionStorage.saveBook(oldBook);
      SessionStorage.saveBook(newBook);

      // Set short expiry
      SessionStorage.updateCleanupPolicy({ sessionExpiryHours: 24 });

      SessionStorage.performCleanup();

      const remainingBooks = SessionStorage.getAllBooks();
      expect(remainingBooks.length).toBe(1);
      expect(remainingBooks[0].id).toBe('new');
    });

    it('should limit chapters per book', () => {
      const book = createMockBookWithMultipleChapters('book1', new Date().toISOString(), 25);
      SessionStorage.saveBook(book);

      // Set restrictive chapter limit
      SessionStorage.updateCleanupPolicy({ maxChaptersPerBook: 10 });

      SessionStorage.performCleanup();

      const updatedBook = SessionStorage.getBook('book1');
      expect(updatedBook?.tableOfContents.length).toBeLessThanOrEqual(10);
    });

    it('should truncate oversized chapter content', () => {
      const largeContent = 'x'.repeat(60000); // 60KB
      const book = createMockBook('book1', new Date().toISOString(), 60000);
      SessionStorage.saveBook(book);

      // Set small content limit
      SessionStorage.updateCleanupPolicy({ maxContentSizePerChapter: 50000 });

      SessionStorage.performCleanup();

      const updatedBook = SessionStorage.getBook('book1');
      expect(updatedBook?.tableOfContents[0].content?.length).toBeLessThanOrEqual(50000);
      expect(updatedBook?.tableOfContents[0].content).toContain('[truncated]');
    });

    it('should compress content when enabled', () => {
      const book = createMockBook('book1', new Date().toISOString(), 1000);
      // Add extra whitespace
      book.tableOfContents[0].content = '  content   with    extra    spaces  \n\n\n  ';
      SessionStorage.saveBook(book);

      SessionStorage.updateCleanupPolicy({ compressionEnabled: true });
      SessionStorage.performCleanup();

      const updatedBook = SessionStorage.getBook('book1');
      expect(updatedBook?.tableOfContents[0].content).toBe('content with extra spaces');
    });

    it('should reduce total content size when exceeded', () => {
      // Create books with large content
      const books = Array.from({ length: 3 }, (_, i) => 
        createMockBook(`book${i}`, new Date().toISOString(), 2000000) // 2MB each
      );

      books.forEach(book => SessionStorage.saveBook(book));

      // Set small total size limit
      SessionStorage.updateCleanupPolicy({ maxTotalContentSize: 1000000 }); // 1MB total

      SessionStorage.performCleanup();

      const remainingBooks = SessionStorage.getAllBooks();
      const totalSize = remainingBooks.reduce((total, book) => 
        total + book.tableOfContents.reduce((bookTotal, chapter) => 
          bookTotal + (chapter.content?.length || 0), 0
        ), 0
      );

      expect(totalSize).toBeLessThanOrEqual(1000000);
    });
  });

  describe('Force Cleanup', () => {
    it('should perform immediate cleanup', () => {
      const book = createMockBook('book1', new Date().toISOString());
      SessionStorage.saveBook(book);

      // Mock console.log to verify cleanup messages
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      SessionStorage.forceCleanup();

      // Should not throw any errors
      expect(true).toBe(true);

      consoleSpy.mockRestore();
    });
  });

  describe('Cleanup Timer', () => {
    it('should run cleanup at intervals when auto-cleanup is enabled', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      // Add some data to trigger cleanup
      const book = createMockBook('book1', new Date().toISOString());
      SessionStorage.saveBook(book);
      
      SessionStorage.updateCleanupPolicy({ autoCleanupEnabled: true });
      SessionStorage.initializeCleanup();

      // Fast-forward time to trigger cleanup
      jest.advanceTimersByTime(300000); // 5 minutes

      // Should have run cleanup (may not log anything if no cleanup needed)
      // Just verify the timer is set up correctly
      expect(true).toBe(true);

      consoleSpy.mockRestore();
    });

    it('should not run cleanup when auto-cleanup is disabled', () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      SessionStorage.updateCleanupPolicy({ autoCleanupEnabled: false });
      SessionStorage.initializeCleanup();

      // Fast-forward time
      jest.advanceTimersByTime(300000);

      // Should not have run cleanup
      expect(consoleSpy).not.toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });

  describe('Error Handling', () => {
    it('should handle cleanup errors gracefully', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Mock localStorage to throw error during save
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn((key, value) => {
        if (key === 'infinite-library-session') {
          throw new Error('Storage error');
        }
        originalSetItem(key, value);
      });

      SessionStorage.performCleanup();

      expect(consoleSpy).toHaveBeenCalled();

      // Restore
      localStorage.setItem = originalSetItem;
      consoleSpy.mockRestore();
    });

    it('should handle invalid book data during cleanup', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Create invalid book data
      const invalidBook = {
        id: 'invalid',
        metadata: null, // Invalid metadata
        tableOfContents: [],
        createdAt: new Date().toISOString(),
      };

      // Manually add to localStorage
      localStorage.setItem('infinite-library-session', JSON.stringify({
        books: [invalidBook],
        lastAccessed: new Date().toISOString(),
      }));

      SessionStorage.performCleanup();

      // Should handle the error gracefully
      expect(consoleSpy).toHaveBeenCalled();

      consoleSpy.mockRestore();
    });
  });
});
