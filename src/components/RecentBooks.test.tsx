/**
 * Unit tests for RecentBooks Component
 */

import { render, screen, fireEvent } from '@testing-library/react';
import RecentBooks from './RecentBooks';
import { Book } from '@/types/book';

// Mock the book context
const mockUseBookContext = () => ({
  sessionBooks: [],
  currentBook: null,
  loadBook: jest.fn(),
});

jest.mock('@/lib/book-context', () => ({
  useBookContext: () => mockUseBookContext(),
}));

const createMockBook = (id: string, subject: string, era: number = 1800, hasContent: boolean = true): Book => ({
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
      content: hasContent ? 'Content for chapter 1' : undefined,
      generatedAt: new Date().toISOString(),
    },
    {
      id: 'ch2',
      title: 'Chapter 2',
      content: hasContent ? 'Content for chapter 2' : undefined,
      generatedAt: new Date().toISOString(),
    },
  ],
  createdAt: new Date().toISOString(),
});

describe('RecentBooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Empty State', () => {
    it('should display empty state when no books exist', () => {
      render(<RecentBooks />);

      expect(screen.getByText('Recent Books')).toBeInTheDocument();
      expect(screen.getByText('No books yet. Create your first book to get started!')).toBeInTheDocument();
    });
  });

  describe('Book Display', () => {
    it('should display recent books', () => {
      const mockBooks = [
        createMockBook('book1', 'Recent Book 1'),
        createMockBook('book2', 'Recent Book 2'),
      ];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('Recent Book 1')).toBeInTheDocument();
      expect(screen.getByText('Recent Book 2')).toBeInTheDocument();
    });

    it('should limit books to maxBooks prop', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1'),
        createMockBook('book2', 'Book 2'),
        createMockBook('book3', 'Book 3'),
        createMockBook('book4', 'Book 4'),
        createMockBook('book5', 'Book 5'),
        createMockBook('book6', 'Book 6'),
      ];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks maxBooks={3} />);

      expect(screen.getByText('Book 1')).toBeInTheDocument();
      expect(screen.getByText('Book 2')).toBeInTheDocument();
      expect(screen.getByText('Book 3')).toBeInTheDocument();
      expect(screen.queryByText('Book 4')).not.toBeInTheDocument();
    });

    it('should sort books by last accessed time', () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      const mockBooks = [
        {
          ...createMockBook('book1', 'Oldest Book'),
          metadata: {
            ...createMockBook('book1', 'Oldest Book').metadata,
            generatedAt: twoHoursAgo.toISOString(),
          },
        },
        {
          ...createMockBook('book2', 'Newest Book'),
          metadata: {
            ...createMockBook('book2', 'Newest Book').metadata,
            generatedAt: now.toISOString(),
          },
        },
        {
          ...createMockBook('book3', 'Middle Book'),
          metadata: {
            ...createMockBook('book3', 'Middle Book').metadata,
            generatedAt: oneHourAgo.toISOString(),
          },
        },
      ];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      const bookElements = screen.getAllByText(/Book$/);
      expect(bookElements[0]).toHaveTextContent('Newest Book');
      expect(bookElements[1]).toHaveTextContent('Middle Book');
      expect(bookElements[2]).toHaveTextContent('Oldest Book');
    });
  });

  describe('Book Information', () => {
    it('should display book metadata', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900)];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('1900s • 2 chapters')).toBeInTheDocument();
    });

    it('should display progress when showProgress is true', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900, true)];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks showProgress={true} />);

      expect(screen.getByText('Progress')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('should not display progress when showProgress is false', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900, true)];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks showProgress={false} />);

      expect(screen.queryByText('Progress')).not.toBeInTheDocument();
    });

    it('should display last accessed time', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText(/Last accessed:/)).toBeInTheDocument();
    });
  });

  describe('Status Indicators', () => {
    it('should show NEW badge for recent books', () => {
      const recentBook = createMockBook('book1', 'Recent Book');
      recentBook.createdAt = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(); // 6 days ago
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [recentBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('NEW')).toBeInTheDocument();
    });

    it('should show CURRENT badge for current book', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('CURRENT')).toBeInTheDocument();
    });

    it('should show both NEW and CURRENT badges when applicable', () => {
      const recentBook = createMockBook('book1', 'Recent Book');
      recentBook.createdAt = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(); // 6 days ago
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [recentBook],
        currentBook: recentBook,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('NEW')).toBeInTheDocument();
      expect(screen.getByText('CURRENT')).toBeInTheDocument();
    });
  });

  describe('Progress Display', () => {
    it('should show correct progress percentage', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900, true)]; // 100% complete
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks showProgress={true} />);

      expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('should show correct progress bar color for completed books', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900, true)]; // 100% complete
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks showProgress={true} />);

      const progressBar = screen.getByRole('progressbar', { hidden: true });
      expect(progressBar).toHaveClass('bg-green-600');
    });

    it('should show correct progress bar color for reading books', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1900, false)]; // 0% complete
      mockBooks[0].tableOfContents[0].content = 'Some content'; // 50% complete
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks showProgress={true} />);

      const progressBar = screen.getByRole('progressbar', { hidden: true });
      expect(progressBar).toHaveClass('bg-blue-600');
    });
  });

  describe('Book Selection', () => {
    it('should call onBookSelect when book is clicked', () => {
      const onBookSelect = jest.fn();
      const mockBooks = [createMockBook('book1', 'Test Book')];
      const loadBook = jest.fn();
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook,
      });

      render(<RecentBooks onBookSelect={onBookSelect} />);

      fireEvent.click(screen.getByText('Test Book'));

      expect(loadBook).toHaveBeenCalledWith('book1');
      expect(onBookSelect).toHaveBeenCalledWith(mockBooks[0]);
    });

    it('should not call onBookSelect when not provided', () => {
      const mockBooks = [createMockBook('book1', 'Test Book')];
      const loadBook = jest.fn();
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook,
      });

      render(<RecentBooks />);

      fireEvent.click(screen.getByText('Test Book'));

      expect(loadBook).toHaveBeenCalledWith('book1');
    });
  });

  describe('Book Count Display', () => {
    it('should show book count when more books exist than maxBooks', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1'),
        createMockBook('book2', 'Book 2'),
        createMockBook('book3', 'Book 3'),
        createMockBook('book4', 'Book 4'),
        createMockBook('book5', 'Book 5'),
        createMockBook('book6', 'Book 6'),
      ];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks maxBooks={3} />);

      expect(screen.getByText('Showing 3 of 6 books')).toBeInTheDocument();
    });

    it('should not show book count when all books are displayed', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1'),
        createMockBook('book2', 'Book 2'),
      ];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks maxBooks={5} />);

      expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
    });
  });

  describe('Custom Styling', () => {
    it('should apply custom className', () => {
      render(<RecentBooks className="custom-class" />);

      const container = screen.getByText('Recent Books').closest('div');
      expect(container).toHaveClass('custom-class');
    });
  });

  describe('Edge Cases', () => {
    it('should handle books with no chapters', () => {
      const mockBook = createMockBook('book1', 'Test Book');
      mockBook.tableOfContents = [];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [mockBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('0 chapters')).toBeInTheDocument();
    });

    it('should handle books with undefined metadata', () => {
      const mockBook = createMockBook('book1', 'Test Book');
      mockBook.metadata.generatedAt = undefined as any;
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [mockBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('Test Book')).toBeInTheDocument();
    });

    it('should handle very old books', () => {
      const oldBook = createMockBook('book1', 'Old Book');
      oldBook.createdAt = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days ago
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [oldBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<RecentBooks />);

      expect(screen.getByText('Old Book')).toBeInTheDocument();
      expect(screen.queryByText('NEW')).not.toBeInTheDocument();
    });
  });
});
