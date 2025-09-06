/**
 * Unit tests for ReadingHistory Component
 */

import { render, screen, fireEvent } from '@testing-library/react';
import ReadingHistory from './ReadingHistory';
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

const createMockBook = (id: string, subject: string, era: number = 1800, hasContent: boolean = true, daysOld: number = 0): Book => {
  const createdAt = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000).toISOString();
  return {
    id,
    metadata: {
      era,
      subject,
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
  };
};

describe('ReadingHistory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Empty State', () => {
    it('should display empty state when no books exist', () => {
      render(<ReadingHistory />);

      expect(screen.getByText('Reading History')).toBeInTheDocument();
      expect(screen.getByText('No Reading History')).toBeInTheDocument();
      expect(screen.getByText('Start reading books to see your reading analytics and history here.')).toBeInTheDocument();
    });

    it('should call onClose when close button is clicked in empty state', () => {
      const onClose = jest.fn();
      render(<ReadingHistory onClose={onClose} />);

      fireEvent.click(screen.getByText('Start Reading'));
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('Reading Overview', () => {
    it('should display reading statistics', () => {
      const mockBooks = [
        createMockBook('book1', 'Completed Book', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Reading Book', 1900, false, 2), // 50% complete
        createMockBook('book3', 'New Book', 2000, false, 0), // 0% complete
      ];
      mockBooks[1].tableOfContents[0].content = 'Some content'; // Make it 50% complete
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('3')).toBeInTheDocument(); // Total books
      expect(screen.getByText('1')).toBeInTheDocument(); // Completed books
      expect(screen.getByText('1')).toBeInTheDocument(); // Reading books
      expect(screen.getByText('50%')).toBeInTheDocument(); // Overall progress
    });

    it('should display chapter completion statistics', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1), // 2 chapters completed
        createMockBook('book2', 'Book 2', 1900, false, 2), // 0 chapters completed
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('2 of 4 chapters completed')).toBeInTheDocument();
    });
  });

  describe('Reading Preferences', () => {
    it('should display favorite era', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1800, true, 2),
        createMockBook('book3', 'Book 3', 1900, true, 3),
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('1800s (2 books)')).toBeInTheDocument();
    });

    it('should display preferred length', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1900, true, 2),
      ];
      mockBooks[0].metadata.length = 'short';
      mockBooks[1].metadata.length = 'short';
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('short (2 books)')).toBeInTheDocument();
    });

    it('should display most productive month', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1900, true, 2),
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      const currentMonth = new Date().toISOString().substring(0, 7);
      expect(screen.getByText(`${currentMonth} (2 books)`)).toBeInTheDocument();
    });
  });

  describe('Progress Charts', () => {
    it('should display overall progress chart', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Book 2', 1900, false, 2), // 0% complete
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('Overall Progress')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
    });

    it('should display average book progress chart', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Book 2', 1900, false, 2), // 0% complete
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('Average Book Progress')).toBeInTheDocument();
      expect(screen.getByText('50%')).toBeInTheDocument();
    });
  });

  describe('Recent Activity', () => {
    it('should display recent activity sorted by last accessed', () => {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

      const mockBooks = [
        {
          ...createMockBook('book1', 'Oldest Book', 1800, true, 1),
          metadata: {
            ...createMockBook('book1', 'Oldest Book', 1800, true, 1).metadata,
            generatedAt: twoHoursAgo.toISOString(),
          },
        },
        {
          ...createMockBook('book2', 'Newest Book', 1900, true, 1),
          metadata: {
            ...createMockBook('book2', 'Newest Book', 1900, true, 1).metadata,
            generatedAt: now.toISOString(),
          },
        },
        {
          ...createMockBook('book3', 'Middle Book', 2000, true, 1),
          metadata: {
            ...createMockBook('book3', 'Middle Book', 2000, true, 1).metadata,
            generatedAt: oneHourAgo.toISOString(),
          },
        },
      ];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      const bookElements = screen.getAllByText(/Book$/);
      expect(bookElements[0]).toHaveTextContent('Newest Book');
      expect(bookElements[1]).toHaveTextContent('Middle Book');
      expect(bookElements[2]).toHaveTextContent('Oldest Book');
    });

    it('should limit recent activity to 5 books', () => {
      const mockBooks = Array.from({ length: 7 }, (_, i) => 
        createMockBook(`book${i + 1}`, `Book ${i + 1}`, 1800, true, i)
      );
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      const bookElements = screen.getAllByText(/Book \d+$/);
      expect(bookElements).toHaveLength(5);
    });

    it('should show current book indicator', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: mockBooks[0],
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('CURRENT')).toBeInTheDocument();
    });
  });

  describe('Book Selection', () => {
    it('should call onBookSelect when book is clicked', () => {
      const onBookSelect = jest.fn();
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      const loadBook = jest.fn();
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook,
      });

      render(<ReadingHistory onBookSelect={onBookSelect} />);

      fireEvent.click(screen.getByText('Test Book'));

      expect(loadBook).toHaveBeenCalledWith('book1');
      expect(onBookSelect).toHaveBeenCalledWith(mockBooks[0]);
    });

    it('should not call onBookSelect when not provided', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      const loadBook = jest.fn();
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook,
      });

      render(<ReadingHistory />);

      fireEvent.click(screen.getByText('Test Book'));

      expect(loadBook).toHaveBeenCalledWith('book1');
    });
  });

  describe('Close Button', () => {
    it('should show close button when showCloseButton is true', () => {
      render(<ReadingHistory showCloseButton={true} />);

      expect(screen.getByText('Close')).toBeInTheDocument();
    });

    it('should not show close button when showCloseButton is false', () => {
      render(<ReadingHistory showCloseButton={false} />);

      expect(screen.queryByText('Close')).not.toBeInTheDocument();
    });

    it('should call onClose when close button is clicked', () => {
      const onClose = jest.fn();
      render(<ReadingHistory onClose={onClose} showCloseButton={true} />);

      fireEvent.click(screen.getByText('Close'));
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle books with no chapters', () => {
      const mockBook = createMockBook('book1', 'Test Book', 1800, true, 1);
      mockBook.tableOfContents = [];
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [mockBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('0 of 0 chapters completed')).toBeInTheDocument();
    });

    it('should handle books with undefined metadata', () => {
      const mockBook = createMockBook('book1', 'Test Book', 1800, true, 1);
      mockBook.metadata.generatedAt = undefined as any;
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: [mockBook],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('Test Book')).toBeInTheDocument();
    });

    it('should handle empty statistics gracefully', () => {
      mockUseBookContext.mockReturnValue({
        sessionBooks: [],
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('No Reading History')).toBeInTheDocument();
    });

    it('should handle books with same era and length', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1800, true, 2),
        createMockBook('book3', 'Book 3', 1800, true, 3),
      ];
      mockBooks.forEach(book => {
        book.metadata.length = 'short';
      });
      
      mockUseBookContext.mockReturnValue({
        sessionBooks: mockBooks,
        currentBook: null,
        loadBook: jest.fn(),
      });

      render(<ReadingHistory />);

      expect(screen.getByText('1800s (3 books)')).toBeInTheDocument();
      expect(screen.getByText('short (3 books)')).toBeInTheDocument();
    });
  });
});
