/**
 * Unit tests for Session Storage Utilities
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
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('SessionStorage', () => {
  beforeEach(() => {
    localStorageMock.clear();
    // Reset any static state if needed
  });

  describe('Basic functionality', () => {
    it('should initialize with empty session when no data exists', () => {
      const stats = SessionStorage.getSessionStats();
      expect(stats.totalBooks).toBe(0);
      expect(stats.currentBookId).toBeUndefined();
      expect(stats.totalChapters).toBe(0);
      expect(stats.completedChapters).toBe(0);
    });

    it('should check localStorage availability', () => {
      expect(SessionStorage.isAvailable()).toBe(true);
    });
  });

  describe('Book management', () => {
    const mockBook: Book = {
      id: 'test-book-1',
      metadata: {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
        generatedAt: '2024-01-01T00:00:00.000Z',
        id: 'test-book-1',
      },
      tableOfContents: [
        {
          id: 'chapter-1',
          title: 'Chapter 1',
          description: 'Test chapter 1',
        },
        {
          id: 'chapter-2',
          title: 'Chapter 2',
          description: 'Test chapter 2',
        },
      ],
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    it('should save a new book', () => {
      SessionStorage.saveBook(mockBook);
      
      const savedBook = SessionStorage.getBook('test-book-1');
      expect(savedBook).toEqual(mockBook);
      
      const currentBook = SessionStorage.getCurrentBook();
      expect(currentBook).toEqual(mockBook);
    });

    it('should update an existing book', () => {
      SessionStorage.saveBook(mockBook);
      
      const updatedBook = {
        ...mockBook,
        tableOfContents: [
          ...mockBook.tableOfContents,
          {
            id: 'chapter-3',
            title: 'Chapter 3',
            description: 'New chapter',
          },
        ],
      };
      
      SessionStorage.saveBook(updatedBook);
      
      const savedBook = SessionStorage.getBook('test-book-1');
      expect(savedBook?.tableOfContents).toHaveLength(3);
    });

    it('should get all books', () => {
      const book1 = { ...mockBook, id: 'book-1' };
      const book2 = { ...mockBook, id: 'book-2' };
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);
      
      const allBooks = SessionStorage.getAllBooks();
      expect(allBooks).toHaveLength(2);
      expect(allBooks.map(b => b.id)).toContain('book-1');
      expect(allBooks.map(b => b.id)).toContain('book-2');
    });

    it('should delete a book', () => {
      const book1 = { ...mockBook, id: 'book-1' };
      const book2 = { ...mockBook, id: 'book-2' };
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);
      
      SessionStorage.deleteBook('book-1');
      
      const allBooks = SessionStorage.getAllBooks();
      expect(allBooks).toHaveLength(1);
      expect(allBooks[0].id).toBe('book-2');
    });

    it('should handle current book when deleting', () => {
      const book1 = { ...mockBook, id: 'book-1' };
      const book2 = { ...mockBook, id: 'book-2' };
      
      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);
      
      // Delete current book (book-2)
      SessionStorage.deleteBook('book-2');
      
      const currentBook = SessionStorage.getCurrentBook();
      expect(currentBook?.id).toBe('book-1');
    });

    it('should clear current book when deleting the only book', () => {
      SessionStorage.saveBook(mockBook);
      SessionStorage.deleteBook('test-book-1');
      
      const currentBook = SessionStorage.getCurrentBook();
      expect(currentBook).toBeNull();
    });
  });

  describe('Chapter content management', () => {
    const mockBook: Book = {
      id: 'test-book-1',
      metadata: {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
        generatedAt: '2024-01-01T00:00:00.000Z',
        id: 'test-book-1',
      },
      tableOfContents: [
        {
          id: 'chapter-1',
          title: 'Chapter 1',
          description: 'Test chapter 1',
        },
      ],
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
      SessionStorage.saveBook(mockBook);
    });

    it('should update chapter content', () => {
      const content = 'This is the chapter content.';
      SessionStorage.updateChapterContent('test-book-1', 'chapter-1', content);
      
      const book = SessionStorage.getBook('test-book-1');
      const chapter = book?.tableOfContents.find(c => c.id === 'chapter-1');
      
      expect(chapter?.content).toBe(content);
      expect(chapter?.generatedAt).toBeDefined();
    });

    it('should not update chapter content for non-existent book', () => {
      const content = 'This is the chapter content.';
      SessionStorage.updateChapterContent('non-existent-book', 'chapter-1', content);
      
      // Should not throw error and should not affect existing data
      const book = SessionStorage.getBook('test-book-1');
      const chapter = book?.tableOfContents.find(c => c.id === 'chapter-1');
      expect(chapter?.content).toBeUndefined();
    });

    it('should not update chapter content for non-existent chapter', () => {
      const content = 'This is the chapter content.';
      SessionStorage.updateChapterContent('test-book-1', 'non-existent-chapter', content);
      
      // Should not throw error and should not affect existing data
      const book = SessionStorage.getBook('test-book-1');
      expect(book?.tableOfContents).toHaveLength(1);
    });
  });

  describe('Reading progress management', () => {
    const mockBook: Book = {
      id: 'test-book-1',
      metadata: {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
        generatedAt: '2024-01-01T00:00:00.000Z',
        id: 'test-book-1',
      },
      tableOfContents: [
        {
          id: 'chapter-1',
          title: 'Chapter 1',
        },
        {
          id: 'chapter-2',
          title: 'Chapter 2',
        },
      ],
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
      SessionStorage.saveBook(mockBook);
    });

    it('should update reading progress', () => {
      SessionStorage.updateReadingProgress('test-book-1', 'chapter-2');
      
      const book = SessionStorage.getBook('test-book-1');
      expect(book?.currentChapterId).toBe('chapter-2');
    });

    it('should clear reading progress', () => {
      SessionStorage.updateReadingProgress('test-book-1', 'chapter-2');
      SessionStorage.updateReadingProgress('test-book-1');
      
      const book = SessionStorage.getBook('test-book-1');
      expect(book?.currentChapterId).toBeUndefined();
    });

    it('should not update reading progress for non-existent book', () => {
      SessionStorage.updateReadingProgress('non-existent-book', 'chapter-1');
      
      // Should not throw error
      const book = SessionStorage.getBook('test-book-1');
      expect(book?.currentChapterId).toBeUndefined();
    });
  });

  describe('Session statistics', () => {
    it('should calculate correct statistics', () => {
      const book1: Book = {
        id: 'book-1',
        metadata: {
          era: 1800,
          subject: 'Subject 1',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'book-1',
        },
        tableOfContents: [
          { id: 'ch1', title: 'Chapter 1', content: 'Content 1' },
          { id: 'ch2', title: 'Chapter 2' },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      const book2: Book = {
        id: 'book-2',
        metadata: {
          era: 1900,
          subject: 'Subject 2',
          length: 'medium',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'book-2',
        },
        tableOfContents: [
          { id: 'ch3', title: 'Chapter 3', content: 'Content 3' },
          { id: 'ch4', title: 'Chapter 4', content: 'Content 4' },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      SessionStorage.saveBook(book1);
      SessionStorage.saveBook(book2);

      const stats = SessionStorage.getSessionStats();
      expect(stats.totalBooks).toBe(2);
      expect(stats.currentBookId).toBe('book-2');
      expect(stats.totalChapters).toBe(4);
      expect(stats.completedChapters).toBe(3); // ch1, ch3, ch4 have content
    });
  });

  describe('Session management', () => {
    it('should clear session data', () => {
      const mockBook: Book = {
        id: 'test-book-1',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book-1',
        },
        tableOfContents: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      SessionStorage.saveBook(mockBook);
      expect(SessionStorage.getAllBooks()).toHaveLength(1);

      SessionStorage.clearSession();
      expect(SessionStorage.getAllBooks()).toHaveLength(0);
      expect(SessionStorage.getCurrentBook()).toBeNull();
    });

    it('should handle localStorage errors gracefully', () => {
      // Mock localStorage to throw error
      const originalSetItem = localStorageMock.setItem;
      localStorageMock.setItem = jest.fn(() => {
        throw new Error('Storage quota exceeded');
      });

      const mockBook: Book = {
        id: 'test-book-1',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book-1',
        },
        tableOfContents: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      // Should not throw error
      expect(() => SessionStorage.saveBook(mockBook)).not.toThrow();

      // Restore original function
      localStorageMock.setItem = originalSetItem;
    });
  });

  describe('Data export/import', () => {
    it('should export session data', () => {
      const mockBook: Book = {
        id: 'test-book-1',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book-1',
        },
        tableOfContents: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      SessionStorage.saveBook(mockBook);
      const exported = SessionStorage.exportSessionData();
      
      expect(() => JSON.parse(exported)).not.toThrow();
      const parsed = JSON.parse(exported);
      expect(parsed.books).toHaveLength(1);
      expect(parsed.books[0].id).toBe('test-book-1');
    });

    it('should import valid session data', () => {
      const validData = {
        books: [{
          id: 'imported-book',
          metadata: {
            era: 1900,
            subject: 'Imported Subject',
            length: 'medium',
            generatedAt: '2024-01-01T00:00:00.000Z',
            id: 'imported-book',
          },
          tableOfContents: [],
          createdAt: '2024-01-01T00:00:00.000Z',
        }],
        currentBookId: 'imported-book',
        lastAccessed: '2024-01-01T00:00:00.000Z',
      };

      const result = SessionStorage.importSessionData(JSON.stringify(validData));
      expect(result).toBe(true);
      
      const importedBook = SessionStorage.getBook('imported-book');
      expect(importedBook?.id).toBe('imported-book');
    });

    it('should reject invalid session data', () => {
      const invalidData = '{"invalid": "data"}';
      const result = SessionStorage.importSessionData(invalidData);
      expect(result).toBe(false);
    });
  });

  describe('Memory management', () => {
    it('should limit number of books per session', () => {
      // Create more than MAX_BOOKS_PER_SESSION books
      for (let i = 0; i < 12; i++) {
        const book: Book = {
          id: `book-${i}`,
          metadata: {
            era: 1800,
            subject: `Subject ${i}`,
            length: 'short',
            generatedAt: '2024-01-01T00:00:00.000Z',
            id: `book-${i}`,
          },
          tableOfContents: [],
          createdAt: '2024-01-01T00:00:00.000Z',
        };
        SessionStorage.saveBook(book);
      }

      const allBooks = SessionStorage.getAllBooks();
      expect(allBooks).toHaveLength(10); // MAX_BOOKS_PER_SESSION
      expect(allBooks[0].id).toBe('book-2'); // First two books should be removed (FIFO)
      expect(allBooks[9].id).toBe('book-11'); // Last book should be the most recent
    });
  });
});
