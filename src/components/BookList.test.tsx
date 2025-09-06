/**
 * Unit tests for Book List Component
 */

import { render, screen, fireEvent } from '@testing-library/react';
import BookList from './BookList';
import '@testing-library/jest-dom';

// Mock the book context
const mockUseBookContext = jest.fn();
jest.mock('@/lib/book-context', () => ({
  BookProvider: ({ children }: { children: React.ReactNode }) => children,
  useBookContext: () => mockUseBookContext(),
}));

// Mock URL.createObjectURL and URL.revokeObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-url');
global.URL.revokeObjectURL = jest.fn();

// Mock document.createElement and related methods
const mockAnchor = {
  href: '',
  download: '',
  click: jest.fn(),
};
const mockAppendChild = jest.fn();
const mockRemoveChild = jest.fn();

Object.defineProperty(document, 'createElement', {
  value: jest.fn((tagName) => {
    if (tagName === 'a') {
      return mockAnchor;
    }
    return {};
  }),
});

Object.defineProperty(document.body, 'appendChild', {
  value: mockAppendChild,
});

Object.defineProperty(document.body, 'removeChild', {
  value: mockRemoveChild,
});

// Mock window.confirm
global.confirm = jest.fn(() => true);

// Mock FileReader
class MockFileReader {
  result: string | null = null;
  onload: ((event: any) => void) | null = null;
  
  readAsText() {
    if (this.onload) {
      this.onload({ target: { result: this.result } });
    }
  }
}

global.FileReader = MockFileReader as any;

const mockBooks = [
  {
    id: 'book-1',
    metadata: {
      era: 1800,
      subject: 'The Industrial Revolution',
      length: 'medium' as const,
      generatedAt: '2024-01-01T10:00:00.000Z',
      id: 'book-1',
    },
    tableOfContents: [
      { id: 'ch1', title: 'Chapter 1: The Beginning', content: 'Content 1' },
      { id: 'ch2', title: 'Chapter 2: The Middle', content: 'Content 2' },
      { id: 'ch3', title: 'Chapter 3: The End' },
    ],
    createdAt: '2024-01-01T09:00:00.000Z',
    currentChapterId: 'ch2',
  },
  {
    id: 'book-2',
    metadata: {
      era: 1900,
      subject: 'World War I',
      length: 'long' as const,
      generatedAt: '2024-01-02T14:00:00.000Z',
      id: 'book-2',
    },
    tableOfContents: [
      { id: 'ch4', title: 'Chapter 1: Causes', content: 'Content 4' },
      { id: 'ch5', title: 'Chapter 2: The War', content: 'Content 5' },
      { id: 'ch6', title: 'Chapter 3: Aftermath', content: 'Content 6' },
      { id: 'ch7', title: 'Chapter 4: Legacy' },
    ],
    createdAt: '2024-01-02T13:00:00.000Z',
  },
];

describe('BookList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Empty state', () => {
    it('should display empty state when no books exist', () => {
      mockUseBookContext.mockReturnValue({
        sessionBooks: [],
        currentBook: null,
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });

      render(<BookList />);

      expect(screen.getByText('No Books Yet')).toBeInTheDocument();
      expect(screen.getByText('Your book library is empty. Generate your first historical book to get started!')).toBeInTheDocument();
      expect(screen.getByText('Create Your First Book')).toBeInTheDocument();
    });

    it('should call onClose when close button is clicked in empty state', () => {
      const onClose = jest.fn();
      mockUseBookContext.mockReturnValue({
        sessionBooks: [],
        currentBook: null,
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });

      render(<BookList onClose={onClose} />);

      fireEvent.click(screen.getByText('Create Your First Book'));
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('Book list display', () => {
    beforeEach(() => {
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });
    });

    it('should display all books in the session', () => {
      render(<BookList />);

      expect(screen.getByText('The Industrial Revolution')).toBeInTheDocument();
      expect(screen.getByText('World War I')).toBeInTheDocument();
      expect(screen.getByText('2 books in your library')).toBeInTheDocument();
    });

    it('should display book metadata correctly', () => {
      render(<BookList />);

      expect(screen.getByText('1800s • medium length')).toBeInTheDocument();
      expect(screen.getByText('1900s • long length')).toBeInTheDocument();
    });

    it('should display progress information', () => {
      render(<BookList />);

      // Book 1: 2 of 3 chapters completed (67%)
      expect(screen.getByText('67%')).toBeInTheDocument();
      expect(screen.getByText('2 of 3 chapters completed')).toBeInTheDocument();

      // Book 2: 3 of 4 chapters completed (75%)
      expect(screen.getByText('75%')).toBeInTheDocument();
      expect(screen.getByText('3 of 4 chapters completed')).toBeInTheDocument();
    });

    it('should highlight current book', () => {
      render(<BookList />);

      const currentBookCard = screen.getByText('The Industrial Revolution').closest('div');
      expect(currentBookCard).toHaveClass('border-black', 'bg-gray-50');
      expect(screen.getByText('Currently Reading')).toBeInTheDocument();
    });
  });

  describe('Book selection', () => {
    beforeEach(() => {
      const mockLoadBook = jest.fn();
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: mockLoadBook,
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });
    });

    it('should call onBookSelect when a book is clicked', () => {
      const onBookSelect = jest.fn();
      render(<BookList onBookSelect={onBookSelect} />);

      fireEvent.click(screen.getByText('World War I'));
      expect(onBookSelect).toHaveBeenCalledWith(mockBooks[1]);
    });

    it('should handle keyboard navigation', () => {
      const onBookSelect = jest.fn();
      render(<BookList onBookSelect={onBookSelect} />);

      const bookCard = screen.getByText('World War I').closest('div');
      fireEvent.keyDown(bookCard!, { key: 'Enter' });
      expect(onBookSelect).toHaveBeenCalledWith(mockBooks[1]);

      fireEvent.keyDown(bookCard!, { key: ' ' });
      expect(onBookSelect).toHaveBeenCalledTimes(2);
    });
  });

  describe('Session management', () => {
    beforeEach(() => {
      const mockExportSession = jest.fn(() => '{"books": []}');
      const mockImportSession = jest.fn(() => true);
      const mockClearSession = jest.fn();
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: mockClearSession,
        exportSession: mockExportSession,
        importSession: mockImportSession,
      });
    });

    it('should export session data when export button is clicked', () => {
      render(<BookList />);

      fireEvent.click(screen.getByText('Export Session'));
      
      expect(global.URL.createObjectURL).toHaveBeenCalled();
      expect(mockAnchor.click).toHaveBeenCalled();
    });

    it('should import session data when file is selected', () => {
      render(<BookList />);

      const file = new File(['{"books": []}'], 'session.json', { type: 'application/json' });
      const input = screen.getByLabelText('Import session data');
      
      fireEvent.change(input, { target: { files: [file] } });

      // The mock FileReader will trigger the onload event
      expect(input).toBeInTheDocument();
    });

    it('should clear session when clear all button is clicked', () => {
      render(<BookList />);

      fireEvent.click(screen.getByText('Clear All'));
      
      expect(global.confirm).toHaveBeenCalledWith('Are you sure you want to clear all books? This action cannot be undone.');
    });
  });

  describe('Session statistics', () => {
    beforeEach(() => {
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });
    });

    it('should display correct session statistics', () => {
      render(<BookList />);

      expect(screen.getByText('Total Books:')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument(); // Total books
      
      expect(screen.getByText('Total Chapters:')).toBeInTheDocument();
      expect(screen.getByText('7')).toBeInTheDocument(); // 3 + 4 chapters
      
      expect(screen.getByText('Completed Chapters:')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument(); // 2 + 3 completed chapters
    });
  });

  describe('Accessibility', () => {
    beforeEach(() => {
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
        deleteBook: jest.fn(),
        clearSession: jest.fn(),
        exportSession: jest.fn(() => '{}'),
        importSession: jest.fn(() => true),
      });
    });

    it('should have proper ARIA labels', () => {
      render(<BookList />);

      expect(screen.getByRole('banner')).toBeInTheDocument();
      expect(screen.getByRole('main')).toBeInTheDocument();
    });

    it('should support keyboard navigation', () => {
      render(<BookList />);

      const bookCards = screen.getAllByRole('button');
      bookCards.forEach(card => {
        expect(card).toHaveAttribute('tabIndex', '0');
      });
    });
  });
});