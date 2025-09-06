/** @jest-environment jsdom */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import '@testing-library/jest-dom'
import Home from './page'

// Mock the components
jest.mock('@/components/BookForm', () => {
  return function MockBookForm({ onSubmit, isLoading }: any) {
    return (
      <div data-testid="book-form">
        <button
          onClick={() => onSubmit({ era: 1850, subject: 'Test Subject', length: 'medium' })}
          disabled={isLoading}
        >
          {isLoading ? 'Generating...' : 'Generate Book'}
        </button>
      </div>
    )
  }
})

jest.mock('@/components/TableOfContents', () => {
  return function MockTableOfContents({ book, onChapterClick, isLoading, error }: any) {
    if (isLoading) return <div data-testid="toc-loading">Loading TOC...</div>
    if (error) return <div data-testid="toc-error">{error}</div>
    
    return (
      <div data-testid="table-of-contents">
        <h2>{book.metadata.subject}</h2>
        {book.tableOfContents.map((chapter: any) => (
          <button
            key={chapter.id}
            onClick={() => onChapterClick(chapter)}
            data-testid={`chapter-${chapter.id}`}
          >
            {chapter.title}
          </button>
        ))}
      </div>
    )
  }
})

jest.mock('@/components/ChapterReader', () => {
  return function MockChapterReader({ book, currentChapterId, onChapterChange, onReturnToTOC }: any) {
    const chapter = book.tableOfContents.find((c: any) => c.id === currentChapterId)
    return (
      <div data-testid="chapter-reader">
        <h1>{chapter?.title}</h1>
        <button onClick={() => onChapterChange('chapter-2')}>Next Chapter</button>
        <button onClick={onReturnToTOC}>Return to TOC</button>
      </div>
    )
  }
})

// Mock fetch
const mockFetch = jest.fn()
global.fetch = mockFetch

// Mock TextEncoder and TextDecoder for streaming tests
global.TextEncoder = class TextEncoder {
  encode(input: string) {
    return new Uint8Array(Buffer.from(input, 'utf8'))
  }
}

global.TextDecoder = class TextDecoder {
  decode(input: Uint8Array) {
    return Buffer.from(input).toString('utf8')
  }
}

describe('Home Page Integration Tests', () => {
  beforeEach(() => {
    mockFetch.mockClear()
  })

  it('renders the initial form state', () => {
    render(<Home />)
    
    expect(screen.getByText('Infinite Library')).toBeInTheDocument()
    expect(screen.getByText('Create Your Historical Book')).toBeInTheDocument()
    expect(screen.getByTestId('book-form')).toBeInTheDocument()
    expect(screen.getByText('Choose Your Era')).toBeInTheDocument()
  })

  it('handles complete user flow: form → TOC → reading → back to TOC', async () => {
    const mockBook = {
      id: 'book-1',
      metadata: {
        era: 1850,
        subject: 'Test Subject',
        length: 'medium',
        generatedAt: '2024-01-01T00:00:00Z',
        id: 'book-1'
      },
      tableOfContents: [
        { id: 'chapter-1', title: 'Chapter 1: Introduction' },
        { id: 'chapter-2', title: 'Chapter 2: Development' },
        { id: 'chapter-3', title: 'Chapter 3: Conclusion' }
      ],
      createdAt: '2024-01-01T00:00:00Z'
    }

    // Mock successful TOC generation
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockBook)
    })

    render(<Home />)

    // Step 1: Submit form
    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    // Wait for TOC to load
    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })

    expect(screen.getByText('Table of Contents')).toBeInTheDocument()
    expect(screen.getByText('Test Subject • 1850s • medium length')).toBeInTheDocument()

    // Step 2: Click on a chapter
    const chapterButton = screen.getByTestId('chapter-chapter-1')
    fireEvent.click(chapterButton)

    // Wait for chapter reader to load
    await waitFor(() => {
      expect(screen.getByTestId('chapter-reader')).toBeInTheDocument()
    })

    expect(screen.getByText('Chapter 1: Introduction')).toBeInTheDocument()

    // Step 3: Navigate to next chapter
    const nextChapterButton = screen.getByText('Next Chapter')
    fireEvent.click(nextChapterButton)

    await waitFor(() => {
      expect(screen.getByText('Chapter 2: Development')).toBeInTheDocument()
    })

    // Step 4: Return to TOC
    const returnToTOCButton = screen.getByText('Return to TOC')
    fireEvent.click(returnToTOCButton)

    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })

    expect(screen.getByText('Table of Contents')).toBeInTheDocument()
  })

  it('handles TOC generation error', async () => {
    // Mock failed TOC generation
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Generation failed' })
    })

    render(<Home />)

    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Generation failed')).toBeInTheDocument()
    })

    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('handles network error during TOC generation', async () => {
    // Mock network error
    mockFetch.mockRejectedValueOnce(new Error('Network error'))

    render(<Home />)

    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument()
    })
  })

  it('allows creating a new book from TOC', async () => {
    const mockBook = {
      id: 'book-1',
      metadata: {
        era: 1850,
        subject: 'Test Subject',
        length: 'medium',
        generatedAt: '2024-01-01T00:00:00Z',
        id: 'book-1'
      },
      tableOfContents: [
        { id: 'chapter-1', title: 'Chapter 1: Introduction' }
      ],
      createdAt: '2024-01-01T00:00:00Z'
    }

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockBook)
    })

    render(<Home />)

    // Generate book
    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })

    // Click new book button
    const newBookButton = screen.getByText('New Book')
    fireEvent.click(newBookButton)

    // Should return to form
    await waitFor(() => {
      expect(screen.getByText('Create Your Historical Book')).toBeInTheDocument()
    })

    expect(screen.getByTestId('book-form')).toBeInTheDocument()
  })

  it('shows loading state during TOC generation', async () => {
    // Mock delayed response
    mockFetch.mockImplementationOnce(() => 
      new Promise(resolve => 
        setTimeout(() => resolve({
          ok: true,
          json: () => Promise.resolve({
            id: 'book-1',
            metadata: { era: 1850, subject: 'Test', length: 'medium', generatedAt: '2024-01-01T00:00:00Z', id: 'book-1' },
            tableOfContents: [],
            createdAt: '2024-01-01T00:00:00Z'
          })
        }), 100)
      )
    )

    render(<Home />)

    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    // Should show loading state
    expect(screen.getByText('Generating...')).toBeInTheDocument()
    expect(generateButton).toBeDisabled()

    // Wait for completion
    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })
  })

  it('handles error dismissal', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Test error'))

    render(<Home />)

    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByText('Test error')).toBeInTheDocument()
    })

    // Dismiss error
    const dismissButton = screen.getByText('Dismiss')
    fireEvent.click(dismissButton)

    await waitFor(() => {
      expect(screen.queryByText('Test error')).not.toBeInTheDocument()
    })
  })

  it('maintains state consistency during navigation', async () => {
    const mockBook = {
      id: 'book-1',
      metadata: {
        era: 1850,
        subject: 'Test Subject',
        length: 'medium',
        generatedAt: '2024-01-01T00:00:00Z',
        id: 'book-1'
      },
      tableOfContents: [
        { id: 'chapter-1', title: 'Chapter 1: Introduction' },
        { id: 'chapter-2', title: 'Chapter 2: Development' }
      ],
      createdAt: '2024-01-01T00:00:00Z'
    }

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockBook)
    })

    render(<Home />)

    // Generate book
    const generateButton = screen.getByText('Generate Book')
    fireEvent.click(generateButton)

    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })

    // Navigate to chapter
    const chapterButton = screen.getByTestId('chapter-chapter-1')
    fireEvent.click(chapterButton)

    await waitFor(() => {
      expect(screen.getByTestId('chapter-reader')).toBeInTheDocument()
    })

    // Return to TOC
    const returnToTOCButton = screen.getByText('Return to TOC')
    fireEvent.click(returnToTOCButton)

    await waitFor(() => {
      expect(screen.getByTestId('table-of-contents')).toBeInTheDocument()
    })

    // Book state should be preserved
    expect(screen.getByText('Test Subject • 1850s • medium length')).toBeInTheDocument()
  })
})
