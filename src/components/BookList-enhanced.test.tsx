/**
 * Unit tests for Enhanced BookList Component
 * Tests the new search, filter, sort, and statistics features
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BookList from './BookList';
import { Book } from '@/types/book';

// Mock the book context
const mockUseBookContext = () => ({
  sessionBooks: [],
  currentBook: null,
  loadBook: jest.fn(),
  deleteBook: jest.fn(),
  clearSession: jest.fn(),
  clearBooks: jest.fn(),
  clearCompletedBooks: jest.fn(),
  clearOldBooks: jest.fn(),
  clearAllData: jest.fn(),
  exportSession: jest.fn(() => '{"books":[]}'),
  importSession: jest.fn(() => true),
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

describe('Enhanced BookList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Search Functionality', () => {
    it('should search books by title', () => {
      const mockBooks = [
        createMockBook('book1', 'Industrial Revolution', 1800, true, 1),
        createMockBook('book2', 'World War I', 1900, true, 2),
      ];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: 'Industrial' } });

      expect(screen.getByText('Industrial Revolution')).toBeInTheDocument();
      expect(screen.queryByText('World War I')).not.toBeInTheDocument();
    });

    it('should search books by era', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1900, true, 2),
      ];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: '1800' } });

      expect(screen.getByText('Book 1')).toBeInTheDocument();
      expect(screen.queryByText('Book 2')).not.toBeInTheDocument();
    });

    it('should search books by chapter title', () => {
      const mockBooks = [
        createMockBook('book1', 'Book 1', 1800, true, 1),
        createMockBook('book2', 'Book 2', 1900, true, 2),
      ];
      mockBooks[0].tableOfContents[0].title = 'Industrial Development';
      mockBooks[1].tableOfContents[0].title = 'War and Peace';
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: 'Industrial' } });

      expect(screen.getByText('Book 1')).toBeInTheDocument();
      expect(screen.queryByText('Book 2')).not.toBeInTheDocument();
    });

    it('should show no results message when search yields no results', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: 'nonexistent' } });

      expect(screen.getByText('No Books Found')).toBeInTheDocument();
      expect(screen.getByText('Try adjusting your search terms')).toBeInTheDocument();
    });
  });

  describe('Filter Functionality', () => {
    it('should filter by reading books', () => {
      const mockBooks = [
        createMockBook('book1', 'Completed Book', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Reading Book', 1900, false, 2), // 0% complete
      ];
      mockBooks[1].tableOfContents[0].content = 'Some content'; // Make it 50% complete
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const filterSelect = screen.getByDisplayValue('All Books');
      fireEvent.change(filterSelect, { target: { value: 'reading' } });

      expect(screen.getByText('Reading Book')).toBeInTheDocument();
      expect(screen.queryByText('Completed Book')).not.toBeInTheDocument();
    });

    it('should filter by completed books', () => {
      const mockBooks = [
        createMockBook('book1', 'Completed Book', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Reading Book', 1900, false, 2), // 0% complete
      ];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const filterSelect = screen.getByDisplayValue('All Books');
      fireEvent.change(filterSelect, { target: { value: 'completed' } });

      expect(screen.getByText('Completed Book')).toBeInTheDocument();
      expect(screen.queryByText('Reading Book')).not.toBeInTheDocument();
    });

    it('should filter by recent books', () => {
      const mockBooks = [
        createMockBook('book1', 'Recent Book', 1800, true, 1), // 1 day old
        createMockBook('book2', 'Old Book', 1900, true, 10), // 10 days old
      ];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const filterSelect = screen.getByDisplayValue('All Books');
      fireEvent.change(filterSelect, { target: { value: 'recent' } });

      expect(screen.getByText('Recent Book')).toBeInTheDocument();
      expect(screen.queryByText('Old Book')).not.toBeInTheDocument();
    });
  });

  describe('Sort Functionality', () => {
    it('should sort by title A-Z', () => {
      const mockBooks = [
        createMockBook('book1', 'Zebra Book', 1800, true, 1),
        createMockBook('book2', 'Apple Book', 1900, true, 2),
      ];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const sortSelect = screen.getByDisplayValue('Recently Accessed');
      fireEvent.change(sortSelect, { target: { value: 'title' } });

      const bookElements = screen.getAllByText(/Book$/);
      expect(bookElements[0]).toHaveTextContent('Apple Book');
      expect(bookElements[1]).toHaveTextContent('Zebra Book');
    });

    it('should sort by progress', () => {
      const mockBooks = [
        createMockBook('book1', 'Low Progress Book', 1800, false, 1), // 0% complete
        createMockBook('book2', 'High Progress Book', 1900, true, 2), // 100% complete
      ];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const sortSelect = screen.getByDisplayValue('Recently Accessed');
      fireEvent.change(sortSelect, { target: { value: 'progress' } });

      const bookElements = screen.getAllByText(/Book$/);
      expect(bookElements[0]).toHaveTextContent('High Progress Book');
      expect(bookElements[1]).toHaveTextContent('Low Progress Book');
    });

    it('should sort by date created', () => {
      const mockBooks = [
        createMockBook('book1', 'Old Book', 1800, true, 10), // 10 days old
        createMockBook('book2', 'New Book', 1900, true, 1), // 1 day old
      ];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const sortSelect = screen.getByDisplayValue('Recently Accessed');
      fireEvent.change(sortSelect, { target: { value: 'created' } });

      const bookElements = screen.getAllByText(/Book$/);
      expect(bookElements[0]).toHaveTextContent('New Book');
      expect(bookElements[1]).toHaveTextContent('Old Book');
    });
  });

  describe('Statistics Panel', () => {
    it('should toggle statistics panel', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
        getCleanupStats: () => ({
          totalBooks: 1,
          completedBooks: 1,
          incompleteBooks: 0,
          totalChapters: 2,
          completedChapters: 2,
          totalContentSize: 1000,
          oldestBookAge: 1,
          newestBookAge: 1,
          estimatedSavings: {
            clearCompleted: 500,
            clearOld24h: 0,
            clearOld7d: 0,
            clearAll: 1000,
          },
        }),
      });

      render(<BookList />);

      const statsButton = screen.getByText('Show Stats');
      fireEvent.click(statsButton);

      expect(screen.getByText('Reading Statistics')).toBeInTheDocument();
      expect(screen.getByText('1')).toBeInTheDocument(); // Total books
      expect(screen.getByText('1')).toBeInTheDocument(); // Completed books
      expect(screen.getByText('100%')).toBeInTheDocument(); // Overall progress
    });

    it('should hide statistics panel when toggled off', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const statsButton = screen.getByText('Show Stats');
      fireEvent.click(statsButton); // Show
      fireEvent.click(screen.getByText('Hide Stats')); // Hide

      expect(screen.queryByText('Reading Statistics')).not.toBeInTheDocument();
    });
  });

  describe('Enhanced Book Cards', () => {
    it('should display status badges', () => {
      const mockBooks = [
        createMockBook('book1', 'Completed Book', 1800, true, 1), // 100% complete
        createMockBook('book2', 'Reading Book', 1900, false, 1), // 0% complete
        createMockBook('book3', 'Recent Book', 2000, false, 1), // Recent
      ];
      mockBooks[1].tableOfContents[0].content = 'Some content'; // Make it 50% complete
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      expect(screen.getByText('✓')).toBeInTheDocument(); // Completed badge
      expect(screen.getByText('📖')).toBeInTheDocument(); // Reading badge
      expect(screen.getByText('NEW')).toBeInTheDocument(); // Recent badge
    });

    it('should display progress bars with correct colors', () => {
      const mockBooks = [
        createMockBook('book1', 'Completed Book', 1800, true, 1), // 100% complete - green
        createMockBook('book2', 'Reading Book', 1900, false, 1), // 0% complete - gray
      ];
      mockBooks[1].tableOfContents[0].content = 'Some content'; // Make it 50% complete - blue
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const progressBars = screen.getAllByRole('progressbar', { hidden: true });
      expect(progressBars[0]).toHaveClass('bg-green-600'); // Completed
      expect(progressBars[1]).toHaveClass('bg-blue-600'); // Reading
    });

    it('should display last accessed time', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      expect(screen.getByText(/Last accessed:/)).toBeInTheDocument();
    });

    it('should display book age', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 5)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      expect(screen.getByText('5 days')).toBeInTheDocument();
    });
  });

  describe('Combined Search and Filter', () => {
    it('should apply both search and filter', () => {
      const mockBooks = [
        createMockBook('book1', 'Industrial Revolution', 1800, true, 1), // Completed
        createMockBook('book2', 'Industrial Development', 1900, false, 2), // Reading
        createMockBook('book3', 'World War I', 1900, true, 3), // Completed
      ];
      mockBooks[1].tableOfContents[0].content = 'Some content'; // Make it 50% complete
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      // Search for "Industrial"
      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: 'Industrial' } });

      // Filter for reading books
      const filterSelect = screen.getByDisplayValue('All Books');
      fireEvent.change(filterSelect, { target: { value: 'reading' } });

      expect(screen.getByText('Industrial Development')).toBeInTheDocument();
      expect(screen.queryByText('Industrial Revolution')).not.toBeInTheDocument();
      expect(screen.queryByText('World War I')).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty search query', () => {
      const mockBooks = [createMockBook('book1', 'Test Book', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: '   ' } }); // Whitespace only

      expect(screen.getByText('Test Book')).toBeInTheDocument();
    });

    it('should handle case-insensitive search', () => {
      const mockBooks = [createMockBook('book1', 'Industrial Revolution', 1800, true, 1)];
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: mockBooks,
      });

      render(<BookList />);

      const searchInput = screen.getByPlaceholderText('Search books by title, era, or chapter...');
      fireEvent.change(searchInput, { target: { value: 'industrial' } }); // Lowercase

      expect(screen.getByText('Industrial Revolution')).toBeInTheDocument();
    });

    it('should handle books with no chapters', () => {
      const mockBook = createMockBook('book1', 'Test Book', 1800, true, 1);
      mockBook.tableOfContents = [];
      
      mockUseBookContext.mockReturnValue({
        ...mockUseBookContext(),
        sessionBooks: [mockBook],
      });

      render(<BookList />);

      expect(screen.getByText('0 chapters')).toBeInTheDocument();
    });
  });
});
