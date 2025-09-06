import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import TableOfContents from './TableOfContents'
import { Book, Chapter } from '@/types/book'

// Mock fetch
global.fetch = jest.fn()

const mockBook: Book = {
  id: 'book-123',
  title: 'The Science of Steam Power in the Victorian Era: A Comprehensive Study',
  era: 1850,
  subject: 'The Science of Steam Power',
  length: 'medium',
  chapters: [
    {
      id: 'chapter-1',
      title: 'Introduction to Steam Power',
      description: 'An overview of steam technology and its revolutionary impact on society.',
      wordCount: 2500,
      readingTime: 13
    },
    {
      id: 'chapter-2',
      title: 'The Mechanical Principles of Steam Engines',
      description: 'A detailed examination of the scientific foundations underlying steam power.',
      wordCount: 2300,
      readingTime: 12
    },
    {
      id: 'chapter-3',
      title: 'Industrial Applications and Manufacturing',
      description: 'How steam power transformed production processes and industrial organization.',
      wordCount: 2400,
      readingTime: 12
    }
  ],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z'
}

const mockChapterContent = {
  content: 'In the year 1850, the world stood at the threshold of a technological revolution...',
  isLoading: false,
  error: null
}

describe('TableOfContents', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      body: {
        getReader: () => ({
          read: jest.fn()
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"content": "In the year 1850"}\n')
            })
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"content": ", the world stood"}\n')
            })
            .mockResolvedValueOnce({
              done: true,
              value: undefined
            })
        })
      }
    })
  })

  it('renders book metadata correctly', () => {
    render(<TableOfContents book={mockBook} />)

    expect(screen.getByText(mockBook.title)).toBeInTheDocument()
    expect(screen.getByText('Victorian (1850s)')).toBeInTheDocument()
    expect(screen.getByText('The Science of Steam Power')).toBeInTheDocument()
    expect(screen.getByText('10-15 chapters')).toBeInTheDocument()
    expect(screen.getByText('Generated on 1/1/2024')).toBeInTheDocument()
    expect(screen.getByText('3 chapters • Estimated reading time: 37 minutes')).toBeInTheDocument()
  })

  it('renders all chapters with correct information', () => {
    render(<TableOfContents book={mockBook} />)

    expect(screen.getByText('Chapter 1: Introduction to Steam Power')).toBeInTheDocument()
    expect(screen.getByText('An overview of steam technology and its revolutionary impact on society.')).toBeInTheDocument()
    expect(screen.getByText('2,500 words')).toBeInTheDocument()
    expect(screen.getByText('13 min read')).toBeInTheDocument()

    expect(screen.getByText('Chapter 2: The Mechanical Principles of Steam Engines')).toBeInTheDocument()
    expect(screen.getByText('Chapter 3: Industrial Applications and Manufacturing')).toBeInTheDocument()
  })

  it('shows loading state when isLoading is true', () => {
    render(<TableOfContents book={mockBook} isLoading={true} />)

    expect(screen.getByText('Generating table of contents...')).toBeInTheDocument()
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
  })

  it('shows error state when error is provided', () => {
    const errorMessage = 'Failed to generate table of contents'
    render(<TableOfContents book={mockBook} error={errorMessage} />)

    expect(screen.getByText('Error')).toBeInTheDocument()
    expect(screen.getByText(errorMessage)).toBeInTheDocument()
  })

  it('expands and collapses chapters when clicked', () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    
    // Initially collapsed
    expect(screen.queryByText('Click to generate chapter content')).not.toBeInTheDocument()

    // Click to expand
    fireEvent.click(firstChapter)
    expect(screen.getByText('Click to generate chapter content')).toBeInTheDocument()

    // Click to collapse
    fireEvent.click(firstChapter)
    expect(screen.queryByText('Click to generate chapter content')).not.toBeInTheDocument()
  })

  it('generates chapter content when generate button is clicked', async () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    const generateButton = screen.getByText('Generate Content')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/generate-chapter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          chapterId: 'chapter-1',
          title: 'Introduction to Steam Power',
          era: 1850,
          subject: 'The Science of Steam Power'
        })
      })
    })
  })

  it('shows loading state while generating chapter content', async () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    const generateButton = screen.getByText('Generate Content')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Generating chapter content...')).toBeInTheDocument()
    })
  })

  it('displays generated chapter content', async () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    const generateButton = screen.getByText('Generate Content')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('In the year 1850, the world stood')).toBeInTheDocument()
    })
  })

  it('handles chapter content generation errors', async () => {
    ;(global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'))

    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    const generateButton = screen.getByText('Generate Content')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Error: Network error')).toBeInTheDocument()
      expect(screen.getByText('Retry')).toBeInTheDocument()
    })
  })

  it('calls onChapterClick callback when chapter is clicked', async () => {
    const mockOnChapterClick = jest.fn()
    render(<TableOfContents book={mockBook} onChapterClick={mockOnChapterClick} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    await waitFor(() => {
      expect(mockOnChapterClick).toHaveBeenCalledWith(mockBook.chapters[0])
    })
  })

  it('expands all chapters when Expand All is clicked', () => {
    render(<TableOfContents book={mockBook} />)

    const expandAllButton = screen.getByText('Expand All')
    fireEvent.click(expandAllButton)

    expect(screen.getAllByText('Click to generate chapter content')).toHaveLength(3)
  })

  it('collapses all chapters when Collapse All is clicked', () => {
    render(<TableOfContents book={mockBook} />)

    // First expand all
    const expandAllButton = screen.getByText('Expand All')
    fireEvent.click(expandAllButton)

    // Then collapse all
    const collapseAllButton = screen.getByText('Collapse All')
    fireEvent.click(collapseAllButton)

    expect(screen.queryByText('Click to generate chapter content')).not.toBeInTheDocument()
  })

  it('generates all chapters when Generate All Chapters is clicked', () => {
    render(<TableOfContents book={mockBook} />)

    const generateAllButton = screen.getByText('Generate All Chapters')
    fireEvent.click(generateAllButton)

    expect(global.fetch).toHaveBeenCalledTimes(3)
  })

  it('disables Generate All Chapters when any chapter is loading', async () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByText('Chapter 1: Introduction to Steam Power')
    fireEvent.click(firstChapter)

    await waitFor(() => {
      expect(screen.getByText('Generate All Chapters')).toBeDisabled()
    })
  })

  it('formats era names correctly', () => {
    const renaissanceBook = { ...mockBook, era: 1550 }
    const modernBook = { ...mockBook, era: 1950 }
    const contemporaryBook = { ...mockBook, era: 2020 }

    const { rerender } = render(<TableOfContents book={renaissanceBook} />)
    expect(screen.getByText('Renaissance (1550s)')).toBeInTheDocument()

    rerender(<TableOfContents book={modernBook} />)
    expect(screen.getByText('Modern (1950s)')).toBeInTheDocument()

    rerender(<TableOfContents book={contemporaryBook} />)
    expect(screen.getByText('Contemporary (2020s)')).toBeInTheDocument()
  })

  it('formats length descriptions correctly', () => {
    const shortBook = { ...mockBook, length: 'short' as const }
    const longBook = { ...mockBook, length: 'long' as const }

    const { rerender } = render(<TableOfContents book={shortBook} />)
    expect(screen.getByText('5-8 chapters')).toBeInTheDocument()

    rerender(<TableOfContents book={longBook} />)
    expect(screen.getByText('15-25 chapters')).toBeInTheDocument()
  })

  it('handles empty chapters array', () => {
    const emptyBook = { ...mockBook, chapters: [] }
    render(<TableOfContents book={emptyBook} />)

    expect(screen.getByText('0 chapters • Estimated reading time: 0 minutes')).toBeInTheDocument()
  })

  it('has proper accessibility attributes', () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    expect(firstChapter).toHaveAttribute('aria-expanded', 'false')
    expect(firstChapter).toHaveAttribute('aria-controls', 'chapter-content-chapter-1')
  })

  it('updates aria-expanded when chapter is expanded', () => {
    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    
    fireEvent.click(firstChapter)
    expect(firstChapter).toHaveAttribute('aria-expanded', 'true')
  })

  it('retries chapter generation on error', async () => {
    ;(global.fetch as jest.Mock)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        ok: true,
        body: {
          getReader: () => ({
            read: jest.fn()
              .mockResolvedValueOnce({
                done: false,
                value: new TextEncoder().encode('data: {"content": "Retry successful"}\n')
              })
              .mockResolvedValueOnce({
                done: true,
                value: undefined
              })
          })
        }
      })

    render(<TableOfContents book={mockBook} />)

    const firstChapter = screen.getByRole('button', { name: /Chapter 1: Introduction to Steam Power/ })
    fireEvent.click(firstChapter)

    const generateButton = screen.getByText('Generate Content')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Error: Network error')).toBeInTheDocument()
    })

    const retryButton = screen.getByText('Retry')
    fireEvent.click(retryButton)

    await waitFor(() => {
      expect(screen.getByText('Retry successful')).toBeInTheDocument()
    })
  })
})
