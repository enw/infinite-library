/**
 * Unit tests for Book State Manager
 */

import { renderHook, act } from '@testing-library/react';
import { useBookStateManager } from './book-state-manager';
import { SessionStorage } from './session-storage';
import { Book, BookFormData } from '@/types/book';

// Mock SessionStorage
jest.mock('./session-storage', () => ({
  SessionStorage: {
    isAvailable: jest.fn(() => true),
    getAllBooks: jest.fn(() => []),
    getCurrentBook: jest.fn(() => null),
    saveBook: jest.fn(),
    getBook: jest.fn(),
    setCurrentBook: jest.fn(),
    updateReadingProgress: jest.fn(),
    updateChapterContent: jest.fn(),
    deleteBook: jest.fn(),
    clearSession: jest.fn(),
    exportSessionData: jest.fn(() => '{}'),
    importSessionData: jest.fn(() => true),
  },
}));

// Mock fetch
global.fetch = jest.fn();

describe('useBookStateManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('Initial state', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useBookStateManager());

      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
      expect(result.current.appState).toBe('form');
      expect(result.current.generationStatus).toBe('idle');
      expect(result.current.error).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.hasUnsavedChanges).toBe(false);
    });

    it('should load session data on mount', () => {
      const mockBooks = [
        {
          id: 'book-1',
          metadata: { era: 1800, subject: 'Test', length: 'short', generatedAt: '2024-01-01T00:00:00.000Z', id: 'book-1' },
          tableOfContents: [],
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];

      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBooks[0]);

      const { result } = renderHook(() => useBookStateManager());

      expect(result.current.sessionBooks).toEqual(mockBooks);
      expect(result.current.currentBook).toEqual(mockBooks[0]);
    });
  });

  describe('Book generation', () => {
    it('should generate a new book successfully', async () => {
      const mockBook: Book = {
        id: 'new-book',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'new-book',
        },
        tableOfContents: [
          { id: 'ch1', title: 'Chapter 1' },
          { id: 'ch2', title: 'Chapter 2' },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: mockBook }),
      });

      const { result } = renderHook(() => useBookStateManager());

      const formData: BookFormData = {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
      };

      await act(async () => {
        await result.current.generateNewBook(formData);
      });

      expect(result.current.currentBook).toEqual(mockBook);
      expect(result.current.appState).toBe('toc');
      expect(result.current.generationStatus).toBe('idle');
      expect(SessionStorage.saveBook).toHaveBeenCalledWith(mockBook);
    });

    it('should handle book generation errors', async () => {
      // Clear any existing session data
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue([]);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(null);

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Generation failed' }),
      });

      const { result } = renderHook(() => useBookStateManager());

      const formData: BookFormData = {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
      };

      await act(async () => {
        await result.current.generateNewBook(formData);
      });

      expect(result.current.error).toBe('Generation failed');
      expect(result.current.generationStatus).toBe('error');
      expect(result.current.currentBook).toBeNull();
    });
  });

  describe('Book loading and management', () => {
    it('should load an existing book', () => {
      const mockBook: Book = {
        id: 'existing-book',
        metadata: {
          era: 1900,
          subject: 'Existing Subject',
          length: 'medium',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'existing-book',
        },
        tableOfContents: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      (SessionStorage.getBook as jest.Mock).mockReturnValue(mockBook);

      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.loadBook('existing-book');
      });

      expect(SessionStorage.setCurrentBook).toHaveBeenCalledWith('existing-book');
      expect(result.current.currentBook).toEqual(mockBook);
      expect(result.current.appState).toBe('toc');
    });

    it('should delete a book', () => {
      const mockBooks = [
        {
          id: 'book-1',
          metadata: { era: 1800, subject: 'Test', length: 'short', generatedAt: '2024-01-01T00:00:00.000Z', id: 'book-1' },
          tableOfContents: [],
          createdAt: '2024-01-01T00:00:00.000Z',
        },
        {
          id: 'book-2',
          metadata: { era: 1900, subject: 'Test 2', length: 'medium', generatedAt: '2024-01-01T00:00:00.000Z', id: 'book-2' },
          tableOfContents: [],
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ];

      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue(mockBooks);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBooks[0]);

      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.deleteBook('book-1');
      });

      expect(SessionStorage.deleteBook).toHaveBeenCalledWith('book-1');
    });

    it('should clear session', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.clearSession();
      });

      expect(SessionStorage.clearSession).toHaveBeenCalled();
      expect(result.current.currentBook).toBeNull();
      expect(result.current.sessionBooks).toEqual([]);
      expect(result.current.appState).toBe('form');
    });
  });

  describe('Navigation', () => {
    const mockBook: Book = {
      id: 'test-book',
      metadata: {
        era: 1800,
        subject: 'Test Subject',
        length: 'short',
        generatedAt: '2024-01-01T00:00:00.000Z',
        id: 'test-book',
      },
      tableOfContents: [
        { id: 'ch1', title: 'Chapter 1' },
        { id: 'ch2', title: 'Chapter 2' },
        { id: 'ch3', title: 'Chapter 3' },
      ],
      createdAt: '2024-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue([mockBook]);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBook);
    });

    it('should navigate to a chapter', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToChapter('ch2');
      });

      expect(result.current.currentChapterId).toBe('ch2');
      expect(result.current.appState).toBe('reading');
      expect(SessionStorage.updateReadingProgress).toHaveBeenCalledWith('test-book', 'ch2');
    });

    it('should navigate to previous chapter', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToChapter('ch2');
      });

      act(() => {
        result.current.navigateToPreviousChapter();
      });

      expect(result.current.currentChapterId).toBe('ch1');
    });

    it('should navigate to next chapter', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToChapter('ch2');
      });

      act(() => {
        result.current.navigateToNextChapter();
      });

      expect(result.current.currentChapterId).toBe('ch3');
    });

    it('should navigate to TOC', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToTOC();
      });

      expect(result.current.appState).toBe('toc');
      expect(result.current.currentChapterId).toBeNull();
    });

    it('should navigate to form', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToForm();
      });

      expect(result.current.appState).toBe('form');
      expect(result.current.currentBook).toBeNull();
      expect(result.current.currentChapterId).toBeNull();
    });
  });

  describe('Reading progress calculation', () => {
    it('should calculate reading progress correctly', () => {
      const mockBook: Book = {
        id: 'test-book',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book',
        },
        tableOfContents: [
          { id: 'ch1', title: 'Chapter 1', content: 'Content 1' },
          { id: 'ch2', title: 'Chapter 2' },
          { id: 'ch3', title: 'Chapter 3', content: 'Content 3' },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBook);

      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.navigateToChapter('ch2');
      });

      const progress = result.current.readingProgress;
      expect(progress.currentChapterIndex).toBe(1); // ch2 is at index 1
      expect(progress.totalChapters).toBe(3);
      expect(progress.progressPercentage).toBe(67); // (2/3) * 100 rounded
      expect(progress.completedChapters).toEqual(['ch1', 'ch3']);
    });
  });

  describe('Chapter content management', () => {
    it('should update chapter content', () => {
      const mockBook: Book = {
        id: 'test-book',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book',
        },
        tableOfContents: [
          { id: 'ch1', title: 'Chapter 1' },
        ],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBook);

      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.updateChapterContent('ch1', 'New content');
      });

      expect(SessionStorage.updateChapterContent).toHaveBeenCalledWith('test-book', 'ch1', 'New content');
      expect(result.current.hasUnsavedChanges).toBe(true);
    });
  });

  describe('Error handling', () => {
    it('should clear error', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.setError('Test error');
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should set error', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.setError('Test error');
      });

      expect(result.current.error).toBe('Test error');
    });
  });

  describe('Session management', () => {
    it('should export session data', () => {
      const { result } = renderHook(() => useBookStateManager());

      const exported = result.current.exportSession();

      expect(SessionStorage.exportSessionData).toHaveBeenCalled();
      expect(exported).toBe('{}');
    });

    it('should import session data', () => {
      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        const success = result.current.importSession('{"books": []}');
        expect(success).toBe(true);
      });

      expect(SessionStorage.importSessionData).toHaveBeenCalledWith('{"books": []}');
    });
  });

  describe('Auto-save functionality', () => {
    it('should auto-save after changes', () => {
      const mockBook: Book = {
        id: 'test-book',
        metadata: {
          era: 1800,
          subject: 'Test Subject',
          length: 'short',
          generatedAt: '2024-01-01T00:00:00.000Z',
          id: 'test-book',
        },
        tableOfContents: [],
        createdAt: '2024-01-01T00:00:00.000Z',
      };

      (SessionStorage.getAllBooks as jest.Mock).mockReturnValue([mockBook]);
      (SessionStorage.getCurrentBook as jest.Mock).mockReturnValue(mockBook);

      const { result } = renderHook(() => useBookStateManager());

      act(() => {
        result.current.updateChapterContent('ch1', 'Content');
      });

      expect(result.current.hasUnsavedChanges).toBe(true);

      // Fast-forward time to trigger auto-save
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      expect(SessionStorage.saveBook).toHaveBeenCalled();
      expect(result.current.hasUnsavedChanges).toBe(false);
    });
  });
});
