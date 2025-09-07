/**
 * Book State Manager
 * Manages book state, reading progress, and persistence
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Book, Chapter, BookFormData, GenerationStatus } from '@/types/book';
import { SessionStorage } from './session-storage';

export interface BookState {
  // Current book data
  currentBook: Book | null;
  
  // Reading progress
  currentChapterId: string | null;
  readingProgress: {
    currentChapterIndex: number;
    totalChapters: number;
    progressPercentage: number;
    completedChapters: string[];
  };
  
  // App state
  appState: 'form' | 'toc' | 'reading';
  generationStatus: GenerationStatus;
  error: string | null;
  
  // Session data
  sessionBooks: Book[];
  hasUnsavedChanges: boolean;
}

export interface BookStateActions {
  // Book management
  generateNewBook: (formData: BookFormData) => Promise<void>;
  loadBook: (bookId: string) => void;
  saveCurrentBook: () => void;
  deleteBook: (bookId: string) => void;
  clearSession: () => void;
  
  // Navigation
  navigateToChapter: (chapterId: string) => void;
  navigateToPreviousChapter: () => void;
  navigateToNextChapter: () => void;
  navigateToTOC: () => void;
  navigateToForm: () => void;
  
  // Chapter content management
  updateChapterContent: (chapterId: string, content: string) => void;
  markChapterAsCompleted: (chapterId: string) => void;
  
  // Error handling
  clearError: () => void;
  setError: (error: string) => void;
  
  // Session management
  exportSession: () => string;
  importSession: (jsonData: string) => boolean;
  
  // Clear session data
  clearBooks: () => void;
  clearCompletedBooks: () => void;
  clearOldBooks: (hoursOld: number) => void;
  clearAllData: () => void;
  getCleanupStats: () => import('./session-storage').CleanupStats;
  
  // Memory management
  getMemoryStats: () => import('./session-storage').MemoryStats;
  getCleanupPolicy: () => import('./session-storage').CleanupPolicy;
  updateCleanupPolicy: (policy: Partial<import('./session-storage').CleanupPolicy>) => void;
  forceCleanup: () => void;
  resetCleanupPolicy: () => void;
}

export type BookStateManager = BookState & BookStateActions;

// Custom hook for book state management
export function useBookStateManager(): BookStateManager {
  // State
  const [currentBook, setCurrentBook] = useState<Book | null>(null);
  const [currentChapterId, setCurrentChapterId] = useState<string | null>(null);
  const [appState, setAppState] = useState<'form' | 'toc' | 'reading'>('form');
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [sessionBooks, setSessionBooks] = useState<Book[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // Refs for tracking changes
  const lastSavedBookRef = useRef<Book | null>(null);
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load session data on mount and initialize cleanup
  useEffect(() => {
    if (SessionStorage.isAvailable()) {
      // Initialize automatic cleanup
      SessionStorage.initializeCleanup();
      
      const books = SessionStorage.getAllBooks();
      const currentBook = SessionStorage.getCurrentBook();
      
      setSessionBooks(books);
      
      if (currentBook) {
        setCurrentBook(currentBook);
        setCurrentChapterId(currentBook.currentChapterId || null);
        setAppState(currentBook.currentChapterId ? 'reading' : 'toc');
      }
    }

    // Cleanup on unmount
    return () => {
      SessionStorage.stopCleanup();
    };
  }, []);

  // Auto-save functionality
  useEffect(() => {
    if (currentBook && hasUnsavedChanges) {
      // Clear existing timeout
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      
      // Set new timeout for auto-save (2 seconds delay)
      autoSaveTimeoutRef.current = setTimeout(() => {
        if (currentBook && hasUnsavedChanges) {
          SessionStorage.saveBook(currentBook);
          setHasUnsavedChanges(false);
          lastSavedBookRef.current = currentBook;
        }
      }, 2000);
    }
    
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
    };
  }, [currentBook, hasUnsavedChanges]);

  // Calculate reading progress
  const readingProgress = useCallback(() => {
    if (!currentBook) {
      return {
        currentChapterIndex: 0,
        totalChapters: 0,
        progressPercentage: 0,
        completedChapters: [],
      };
    }

    const currentChapterIndex = currentChapterId 
      ? currentBook.tableOfContents.findIndex(ch => ch.id === currentChapterId)
      : 0;
    
    const totalChapters = currentBook.tableOfContents.length;
    const completedChapters = currentBook.tableOfContents
      .filter(ch => ch.content)
      .map(ch => ch.id);
    
    const progressPercentage = totalChapters > 0 
      ? Math.round(((currentChapterIndex + 1) / totalChapters) * 100)
      : 0;

    return {
      currentChapterIndex: Math.max(0, currentChapterIndex),
      totalChapters,
      progressPercentage,
      completedChapters,
    };
  }, [currentBook, currentChapterId]);

  // Book management actions
  const generateNewBook = useCallback(async (formData: BookFormData) => {
    setGenerationStatus('generating-toc');
    setError(null);

    try {
      const response = await fetch('/api/generate-toc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate table of contents');
      }

      const responseData = await response.json();
      let generatedBook: Book = responseData.data || responseData;
      
      // Store prompt data for TOC generation
      if (responseData.promptData) {
        // Store in session storage for access by components
        sessionStorage.setItem('tocPromptData', JSON.stringify(responseData.promptData));
      }
      
      // Handle backward compatibility
      if (generatedBook && !generatedBook.metadata) {
        generatedBook = {
          ...generatedBook,
          metadata: {
            era: (generatedBook as any).era || 1850,
            subject: (generatedBook as any).subject || 'Unknown Subject',
            length: (generatedBook as any).length || 'medium',
            generatedAt: generatedBook.createdAt || new Date().toISOString(),
            id: generatedBook.id || `book-${Date.now()}`
          },
          tableOfContents: (generatedBook as any).chapters || generatedBook.tableOfContents || []
        };
      }
      
      // Validate book structure
      if (!generatedBook || !generatedBook.metadata) {
        throw new Error('Invalid book data received from server');
      }
      
      // Save to session storage
      if (SessionStorage.isAvailable()) {
        SessionStorage.saveBook(generatedBook);
        setSessionBooks(SessionStorage.getAllBooks());
      }
      
      setCurrentBook(generatedBook);
      setCurrentChapterId(null);
      setAppState('toc');
      setGenerationStatus('idle');
      setHasUnsavedChanges(false);
      lastSavedBookRef.current = generatedBook;
    } catch (err) {
      console.error('TOC generation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate table of contents');
      setGenerationStatus('error');
    }
  }, []);

  const loadBook = useCallback((bookId: string) => {
    if (SessionStorage.isAvailable()) {
      const book = SessionStorage.getBook(bookId);
      if (book) {
        SessionStorage.setCurrentBook(bookId);
        setCurrentBook(book);
        setCurrentChapterId(book.currentChapterId || null);
        setAppState(book.currentChapterId ? 'reading' : 'toc');
        setError(null);
        setHasUnsavedChanges(false);
        lastSavedBookRef.current = book;
      }
    }
  }, []);

  const saveCurrentBook = useCallback(() => {
    if (currentBook && SessionStorage.isAvailable()) {
      SessionStorage.saveBook(currentBook);
      setSessionBooks(SessionStorage.getAllBooks());
      setHasUnsavedChanges(false);
      lastSavedBookRef.current = currentBook;
    }
  }, [currentBook]);

  const deleteBook = useCallback((bookId: string) => {
    if (SessionStorage.isAvailable()) {
      SessionStorage.deleteBook(bookId);
      setSessionBooks(SessionStorage.getAllBooks());
      
      // If we deleted the current book, reset state
      if (currentBook?.id === bookId) {
        const remainingBooks = SessionStorage.getAllBooks();
        if (remainingBooks.length > 0) {
          loadBook(remainingBooks[0].id);
        } else {
          setCurrentBook(null);
          setCurrentChapterId(null);
          setAppState('form');
        }
      }
    }
  }, [currentBook, loadBook]);

  const clearSession = useCallback(() => {
    if (SessionStorage.isAvailable()) {
      SessionStorage.clearSession();
      setSessionBooks([]);
      setCurrentBook(null);
      setCurrentChapterId(null);
      setAppState('form');
      setError(null);
      setHasUnsavedChanges(false);
      lastSavedBookRef.current = null;
    }
  }, []);

  // Navigation actions
  const navigateToChapter = useCallback((chapterId: string) => {
    if (currentBook) {
      setCurrentChapterId(chapterId);
      setAppState('reading');
      
      // Update reading progress in session storage
      if (SessionStorage.isAvailable()) {
        SessionStorage.updateReadingProgress(currentBook.id, chapterId);
        setHasUnsavedChanges(true);
      }
    }
  }, [currentBook]);

  const navigateToPreviousChapter = useCallback(() => {
    if (currentBook && currentChapterId) {
      const currentIndex = currentBook.tableOfContents.findIndex(ch => ch.id === currentChapterId);
      if (currentIndex > 0) {
        const prevChapter = currentBook.tableOfContents[currentIndex - 1];
        navigateToChapter(prevChapter.id);
      }
    }
  }, [currentBook, currentChapterId, navigateToChapter]);

  const navigateToNextChapter = useCallback(() => {
    if (currentBook && currentChapterId) {
      const currentIndex = currentBook.tableOfContents.findIndex(ch => ch.id === currentChapterId);
      if (currentIndex < currentBook.tableOfContents.length - 1) {
        const nextChapter = currentBook.tableOfContents[currentIndex + 1];
        navigateToChapter(nextChapter.id);
      }
    }
  }, [currentBook, currentChapterId, navigateToChapter]);

  const navigateToTOC = useCallback(() => {
    setAppState('toc');
    setCurrentChapterId(null);
  }, []);

  const navigateToForm = useCallback(() => {
    setCurrentBook(null);
    setCurrentChapterId(null);
    setAppState('form');
    setError(null);
    setGenerationStatus('idle');
    setHasUnsavedChanges(false);
  }, []);

  // Chapter content management
  const updateChapterContent = useCallback((chapterId: string, content: string) => {
    if (currentBook && SessionStorage.isAvailable()) {
      // Update in session storage
      SessionStorage.updateChapterContent(currentBook.id, chapterId, content);
      
      // Update local state
      const updatedBook = {
        ...currentBook,
        tableOfContents: currentBook.tableOfContents.map(chapter =>
          chapter.id === chapterId
            ? { ...chapter, content, generatedAt: new Date().toISOString() }
            : chapter
        )
      };
      
      setCurrentBook(updatedBook);
      setHasUnsavedChanges(true);
    }
  }, [currentBook]);

  const markChapterAsCompleted = useCallback((chapterId: string) => {
    if (currentBook) {
      // This could be extended to track completion status
      // For now, we just ensure the chapter has content
      const chapter = currentBook.tableOfContents.find(ch => ch.id === chapterId);
      if (chapter && !chapter.content) {
        // Trigger content generation if not already present
        console.log('Chapter needs content generation:', chapterId);
      }
    }
  }, [currentBook]);

  // Error handling
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const setErrorState = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  // Session management
  const exportSession = useCallback(() => {
    if (SessionStorage.isAvailable()) {
      return SessionStorage.exportSessionData();
    }
    return '{}';
  }, []);

  const importSession = useCallback((jsonData: string) => {
    if (SessionStorage.isAvailable()) {
      const success = SessionStorage.importSessionData(jsonData);
      if (success) {
        const books = SessionStorage.getAllBooks();
        const currentBook = SessionStorage.getCurrentBook();
        
        setSessionBooks(books);
        setCurrentBook(currentBook);
        setCurrentChapterId(currentBook?.currentChapterId || null);
        setAppState(currentBook?.currentChapterId ? 'reading' : (currentBook ? 'toc' : 'form'));
        setHasUnsavedChanges(false);
        lastSavedBookRef.current = currentBook;
      }
      return success;
    }
    return false;
  }, []);

  // Return the complete state manager
  return {
    // State
    currentBook,
    currentChapterId,
    readingProgress: readingProgress(),
    appState,
    generationStatus,
    error,
    sessionBooks,
    hasUnsavedChanges,
    
    // Actions
    generateNewBook,
    loadBook,
    saveCurrentBook,
    deleteBook,
    clearSession,
    navigateToChapter,
    navigateToPreviousChapter,
    navigateToNextChapter,
    navigateToTOC,
    navigateToForm,
    updateChapterContent,
    markChapterAsCompleted,
    clearError,
    setError: setErrorState,
    exportSession,
    importSession,
    
    // Clear session data functions
    clearBooks: () => {
      SessionStorage.clearBooks();
      setCurrentBook(null);
      setCurrentChapterId(null);
      setSessionBooks([]);
      setAppState('form');
    },
    clearCompletedBooks: () => {
      SessionStorage.clearCompletedBooks();
      const books = SessionStorage.getAllBooks();
      setSessionBooks(books);
      if (currentBook && !books.find(book => book.id === currentBook.id)) {
        setCurrentBook(null);
        setCurrentChapterId(null);
        setAppState('form');
      }
    },
    clearOldBooks: (hoursOld: number) => {
      SessionStorage.clearOldBooks(hoursOld);
      const books = SessionStorage.getAllBooks();
      setSessionBooks(books);
      if (currentBook && !books.find(book => book.id === currentBook.id)) {
        setCurrentBook(null);
        setCurrentChapterId(null);
        setAppState('form');
      }
    },
    clearAllData: () => {
      SessionStorage.clearAllData();
      setCurrentBook(null);
      setCurrentChapterId(null);
      setSessionBooks([]);
      setAppState('form');
      setError(null);
    },
    getCleanupStats: () => SessionStorage.getCleanupStats(),
    
    // Memory management
    getMemoryStats: () => SessionStorage.getMemoryStats(),
    getCleanupPolicy: () => SessionStorage.getCleanupPolicy(),
    updateCleanupPolicy: (policy) => SessionStorage.updateCleanupPolicy(policy),
    forceCleanup: () => SessionStorage.forceCleanup(),
    resetCleanupPolicy: () => SessionStorage.resetCleanupPolicy(),
  };
}
