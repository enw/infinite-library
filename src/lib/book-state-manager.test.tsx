/**
 * Unit tests for Book State Manager Hook
 */

import { renderHook, act } from '@testing-library/react';
import { BookProvider } from './book-context';
import { useBookStateManager } from './book-state-manager';
import { Book, BookFormData } from '@/types/book';
import * as SessionStorage from './session-storage';

// Mock the session storage
jest.mock('./session-storage', () => ({
  isAvailable: jest.fn(() => true),
  getAllBooks: jest.fn(() => []),
  getCurrentBook: jest.fn(() => null),
  saveBook: jest.fn(),
  deleteBook: jest.fn(),
  setCurrentBook: jest.fn(),
  clearSession: jest.fn(),
  clearBooks: jest.fn(),
  clearCompletedBooks: jest.fn(),
  clearOldBooks: jest.fn(),
  clearAllData: jest.fn(),
  exportSession: jest.fn(() => '{"books":[]}'),
  importSession: jest.fn(() => true),
  getMemoryStats: jest.fn(() => ({
    totalBooks: 0,
    totalChapters: 0,
    totalContentSize: 0,
    estimatedMemoryUsage: 0,
    oldestBookAge: 0,
    lastCleanup: new Date().toISOString(),
  })),
  getCleanupPolicy: jest.fn(() => ({
    maxBooks: 10,
    maxChaptersPerBook: 20,
    maxContentSizePerChapter: 50000,
    maxTotalContentSize: 5000000,
    sessionExpiryHours: 24,
    autoCleanupEnabled: true,
    compressionEnabled: true,
  })),
  updateCleanupPolicy: jest.fn(),
  forceCleanup: jest.fn(),
  resetCleanupPolicy: jest.fn(),
  getCleanupStats: jest.fn(() => ({
    totalBooks: 0,
    completedBooks: 0,
    incompleteBooks: 0,
    totalChapters: 0,
    completedChapters: 0,
    totalContentSize: 0,
    oldestBookAge: 0,
    newestBookAge: 0,
    estimatedSavings: {
      clearCompleted: 0,
      clearOld24h: 0,
      clearOld7d: 0,
      clearAll: 0,
    },
  })),
  initializeCleanup: jest.fn(),
  stopCleanup: jest.fn(),
}));

// Mock the LLM client
const mockLLMClient = {
  generateTableOfContents: jest.fn(),
  generateChapterContent: jest.fn(),
};

jest.mock('./llm-client', () => mockLLMClient);

const createMockBook = (id: string, subject: string, era: number = 1800): Book => ({
  id,
  metadata: {
    era,
    subject,
    length: 'medium' as const,
    generatedAt: new Date().toISOString(),
    id,
  },
  tableOfContents: [
    {
      id: 'ch1',
      title: 'Chapter 1',
      content: 'Content for chapter 1',
      generatedAt: new Date().toISOString(),
    },
    {
      id: 'ch2',
      title: 'Chapter 2',
      content: undefined,
      generatedAt: new Date().toISOString(),
    },
  ],
  createdAt: new Date().toISOString(),
});

const createMockFormData = (): BookFormData => ({
  era: 1800,
  subject: 'Test Subject',
  length: 'medium',
});

describe('useBookStateManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (SessionStorage.getAllBooks as jest.Mock).mockReturnValue([]);
    (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(null);
  });

  const renderHookWithProvider = () => {
    return renderHook(() => useBookStateManager(), {
      wrapper: ({ children }) => <BookProvider>{children}</BookProvider>,
    });
  };

  describe('Initial State', () => {
    it('should initialize with default state', () => {
      const { result } = renderHookWithProvider();

      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.appState).toBe('form');
      expect(result.current.generationStatus).toBe('idle');
      expect(result.current.error).toBeNull();
    });

    it('should load session data on mount', () => {
      const mockBooks = [createMockBook('book1', 'Test Book 1')];
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBooks[0]);

      const { result } = renderHookWithProvider();

      expect(SessionStorage.initializeCleanup).toHaveBeenCalled();
      expect(result.current.sessionBooks).toEqual(mockBooks);
      expect(result.current.currentBook).toEqual(mockBooks[0]);
    });

    it('should stop cleanup on unmount', () => {
      const { unmount } = renderHookWithProvider();

      unmount();

      expect(SessionStorage.stopCleanup).toHaveBeenCalled();
    });
  });

  describe('Book Generation', () => {
    it('should generate a new book successfully', async () => {
      const mockTOC = {
        chapters: [
          { id: 'ch1', title: 'Chapter 1' },
          { id: 'ch2', title: 'Chapter 2' },
        ],
      };
      const mockFormData = createMockFormData();
      
      mockLLMClient.generateTableOfContents.mockResolvedValue(mockTOC);

      const { result } = renderHookWithProvider();

      await act(async () => {
        await result.current.generateNewBook(mockFormData);
      });

      expect(mockLLMClient.generateTableOfContents).toHaveBeenCalledWith(
        mockFormData.era,
        mockFormData.subject,
        mockFormData.length
      );
      expect(SessionStorage.saveBook).toHaveBeenCalled();
      expect(result.current.appState).toBe('toc');
    });

    it('should handle book generation errors', async () => {
      const mockFormData = createMockFormData();
      const errorMessage = 'Generation failed';
      
      mockLLMClient.generateTableOfContents.mockRejectedValue(new Error(errorMessage));

      const { result } = renderHookWithProvider();

      await act(async () => {
        await result.current.generateNewBook(mockFormData);
      });

      expect(result.current.error).toBe(errorMessage);
      expect(result.current.generationStatus).toBe('idle');
    });
  });

  describe('Navigation', () => {
    it('should navigate to chapter', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.navigateToChapter('chapter1');
      });

      expect(result.current.currentChapterId).toBe('chapter1');
      expect(result.current.appState).toBe('reading');
    });

    it('should navigate to TOC', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.navigateToTOC();
      });

      expect(result.current.appState).toBe('toc');
    });

    it('should navigate to form', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.navigateToForm();
      });

      expect(result.current.appState).toBe('form');
    });
  });

  describe('Book Management', () => {
    it('should load a book', () => {
      const mockBook = createMockBook('book1', 'Test Book');
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBook);

      const { result } = renderHookWithProvider();

      act(() => {
        result.current.loadBook('book1');
      });

      expect(SessionStorage.setCurrentBook).toHaveBeenCalledWith('book1');
      expect(result.current.currentBook).toEqual(mockBook);
    });

    it('should delete a book', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.deleteBook('book1');
      });

      expect(SessionStorage.deleteBook).toHaveBeenCalledWith('book1');
    });
  });

  describe('Chapter Management', () => {
    it('should update chapter content', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.updateChapterContent('chapter1', 'New content');
      });

      expect(SessionStorage.saveBook).toHaveBeenCalled();
    });

    it('should mark chapter as completed', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.markChapterAsCompleted('chapter1');
      });

      expect(SessionStorage.saveBook).toHaveBeenCalled();
    });
  });

  describe('Error Handling', () => {
    it('should clear error', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.setError('Test error');
      });

      expect(result.current.error).toBe('Test error');

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should set error', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.setError('Test error');
      });

      expect(result.current.error).toBe('Test error');
    });
  });

  describe('Session Management', () => {
    it('should export session', () => {
      const { result } = renderHookWithProvider();

      const exported = result.current.exportSession();

      expect(SessionStorage.exportSession).toHaveBeenCalled();
      expect(exported).toBe('{"books":[]}');
    });

    it('should import session', () => {
      const { result } = renderHookWithProvider();

      const success = result.current.importSession('{"books":[]}');

      expect(SessionStorage.importSession).toHaveBeenCalledWith('{"books":[]}');
      expect(success).toBe(true);
    });
  });

  describe('Clear Session Data', () => {
    it('should clear session', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearSession();
      });

      expect(SessionStorage.clearSession).toHaveBeenCalled();
      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.appState).toBe('form');
      expect(result.current.error).toBeNull();
    });

    it('should clear books', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearBooks();
      });

      expect(SessionStorage.clearBooks).toHaveBeenCalled();
      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.appState).toBe('form');
    });

    it('should clear completed books', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);

      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearCompletedBooks();
      });

      expect(SessionStorage.clearCompletedBooks).toHaveBeenCalled();
      expect(result.current.sessionBooks).toEqual(mockBooks);
    });

    it('should clear old books', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);

      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearOldBooks(24);
      });

      expect(SessionStorage.clearOldBooks).toHaveBeenCalledWith(24);
      expect(result.current.sessionBooks).toEqual(mockBooks);
    });

    it('should clear all data', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearAllData();
      });

      expect(SessionStorage.clearAllData).toHaveBeenCalled();
      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.appState).toBe('form');
      expect(result.current.error).toBeNull();
    });
  });

  describe('Memory Management', () => {
    it('should get memory stats', () => {
      const { result } = renderHookWithProvider();

      const stats = result.current.getMemoryStats();

      expect(SessionStorage.getMemoryStats).toHaveBeenCalled();
      expect(stats).toEqual({
        totalBooks: 0,
        totalChapters: 0,
        totalContentSize: 0,
        estimatedMemoryUsage: 0,
        oldestBookAge: 0,
        lastCleanup: expect.any(String),
      });
    });

    it('should get cleanup policy', () => {
      const { result } = renderHookWithProvider();

      const policy = result.current.getCleanupPolicy();

      expect(SessionStorage.getCleanupPolicy).toHaveBeenCalled();
      expect(policy).toEqual({
        maxBooks: 10,
        maxChaptersPerBook: 20,
        maxContentSizePerChapter: 50000,
        maxTotalContentSize: 5000000,
        sessionExpiryHours: 24,
        autoCleanupEnabled: true,
        compressionEnabled: true,
      });
    });

    it('should update cleanup policy', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.updateCleanupPolicy({ maxBooks: 5 });
      });

      expect(SessionStorage.updateCleanupPolicy).toHaveBeenCalledWith({ maxBooks: 5 });
    });

    it('should force cleanup', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.forceCleanup();
      });

      expect(SessionStorage.forceCleanup).toHaveBeenCalled();
    });

    it('should reset cleanup policy', () => {
      const { result } = renderHookWithProvider();

      act(() => {
        result.current.resetCleanupPolicy();
      });

      expect(SessionStorage.resetCleanupPolicy).toHaveBeenCalled();
    });

    it('should get cleanup stats', () => {
      const { result } = renderHookWithProvider();

      const stats = result.current.getCleanupStats();

      expect(SessionStorage.getCleanupStats).toHaveBeenCalled();
      expect(stats).toEqual({
        totalBooks: 0,
        completedBooks: 0,
        incompleteBooks: 0,
        totalChapters: 0,
        completedChapters: 0,
        totalContentSize: 0,
        oldestBookAge: 0,
        newestBookAge: 0,
        estimatedSavings: {
          clearCompleted: 0,
          clearOld24h: 0,
          clearOld7d: 0,
          clearAll: 0,
        },
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle session storage unavailable', () => {
      (SessionStorage.isAvailable as jest.Mock).mockReturnValue(false);

      const { result } = renderHookWithProvider();

      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.currentBook).toBeNull();
    });

    it('should handle empty session data', () => {
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue([]);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(null);

      const { result } = renderHookWithProvider();

      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.currentBook).toBeNull();
      expect(result.current.appState).toBe('form');
    });

    it('should handle current book not found after clearing', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(null);

      const { result } = renderHookWithProvider();

      act(() => {
        result.current.clearCompletedBooks();
      });

      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.appState).toBe('form');
    });
  });
});
