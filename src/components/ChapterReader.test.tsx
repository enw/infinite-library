/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import ChapterReader from './ChapterReader'
import { Book } from '@/types/book'

// Mock TextEncoder and TextDecoder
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

// Mock fetch
global.fetch = jest.fn()

// Mock book data
const mockBook: Book = {
  id: 'book-123',
  title: 'The Science of Steam Power in the Victorian Era',
  era: 1850,
  subject: 'The Science of Steam Power',
  length: 'medium',
  chapters: [
    {
      id: 'chapter-1',
      title: 'Introduction to Steam Power',
      description: 'An overview of steam technology and its applications',
      wordCount: 2500,
      readingTime: 13
    },
    {
      id: 'chapter-2',
      title: 'The Development of Steam Engines',
      description: 'The evolution of steam engine technology',
      wordCount: 3000,
      readingTime: 15
    },
    {
      id: 'chapter-3',
      title: 'Industrial Applications',
      description: 'How steam power transformed industry',
      wordCount: 2800,
      readingTime: 14
    }
  ],
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-01T00:00:00.000Z')
}

const mockChapterContent = {
  content: 'This is the generated chapter content about steam power in the Victorian era. It contains detailed information about the development and applications of steam technology.',
  wordCount: 2500,
  qualityScore: 0.85,
  appropriatenessScore: 0.90,
  suggestions: ['Consider adding more historical context'],
  warnings: [],
  strengths: ['Excellent historical accuracy', 'Well-structured content'],
  isValid: true
}

describe('ChapterReader', () => {
  const mockOnChapterChange = jest.fn()
  const mockOnReturnToTOC = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(fetch as jest.Mock).mockClear()
  })

  it('renders chapter reader with current chapter', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('Introduction to Steam Power')).toBeInTheDocument()
    expect(screen.getByText('Chapter 1 of 3 • The Science of Steam Power in the Victorian Era')).toBeInTheDocument()
  })

  it('shows loading state when generating content', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('Generating chapter content...')).toBeInTheDocument()
  })

  it('displays generated chapter content', async () => {
    // Mock successful fetch response
    const mockResponse = {
      ok: true,
      body: {
        getReader: () => ({
          read: jest.fn()
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"content":"This is chapter content"}\n')
            })
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"done":true,"wordCount":2500}\n')
            })
            .mockResolvedValueOnce({ done: true }),
          releaseLock: jest.fn()
        })
      }
    }

    ;(fetch as jest.Mock).mockResolvedValue(mockResponse)

    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('This is chapter content')).toBeInTheDocument()
    })

    expect(screen.getByText('2,500')).toBeInTheDocument()
    expect(screen.getByText('13 min')).toBeInTheDocument()
  })

  it('handles chapter navigation', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-2"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    // Test previous chapter button (navigation bar)
    const prevButtons = screen.getAllByLabelText('Previous chapter: Introduction to Steam Power')
    fireEvent.click(prevButtons[0]) // Use first button (navigation bar)
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-1')

    // Test next chapter button (navigation bar)
    const nextButtons = screen.getAllByLabelText('Next chapter: Industrial Applications')
    fireEvent.click(nextButtons[0]) // Use first button (navigation bar)
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-3')
  })

  it('disables navigation buttons at boundaries', () => {
    const { rerender } = render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    const prevButtons = screen.getAllByLabelText('Previous chapter (unavailable)')
    expect(prevButtons[0]).toBeDisabled() // Check first button (navigation bar)

    // Test last chapter
    rerender(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-3"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    // Find the footer next button specifically
    const nextButtons = screen.getAllByLabelText('Next chapter (unavailable)')
    expect(nextButtons[0]).toBeDisabled() // Check first button (navigation bar)
  })

  it('handles keyboard navigation', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-2"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    // Test left arrow key
    fireEvent.keyDown(document, { key: 'ArrowLeft' })
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-1')

    // Test right arrow key
    fireEvent.keyDown(document, { key: 'ArrowRight' })
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-3')

    // Test escape key
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(mockOnReturnToTOC).toHaveBeenCalled()

    // Test home key (go to first chapter)
    fireEvent.keyDown(document, { key: 'Home' })
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-1')

    // Test end key (go to last chapter)
    fireEvent.keyDown(document, { key: 'End' })
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-3')
  })

  it('handles return to TOC', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    const tocButton = screen.getByText('← TOC')
    fireEvent.click(tocButton)
    expect(mockOnReturnToTOC).toHaveBeenCalled()
  })

  it('displays error state when content generation fails', async () => {
    const mockResponse = {
      ok: false,
      statusText: 'Internal Server Error'
    }

    ;(fetch as jest.Mock).mockResolvedValue(mockResponse)

    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Error')).toBeInTheDocument()
      expect(screen.getByText('Failed to generate chapter: Internal Server Error')).toBeInTheDocument()
    })

    expect(screen.getByText('Retry')).toBeInTheDocument()
  })

  it('shows chapter not found when invalid chapter ID', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="invalid-chapter"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('Chapter Not Found')).toBeInTheDocument()
    expect(screen.getByText('The requested chapter could not be found.')).toBeInTheDocument()
  })

  it('calculates reading time correctly', async () => {
    // Mock successful fetch response
    const mockResponse = {
      ok: true,
      body: {
        getReader: () => ({
          read: jest.fn()
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"content":"Chapter content"}\n')
            })
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"done":true,"wordCount":2500}\n')
            })
            .mockResolvedValueOnce({ done: true }),
          releaseLock: jest.fn()
        })
      }
    }

    ;(fetch as jest.Mock).mockResolvedValue(mockResponse)

    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('13 min')).toBeInTheDocument()
    })
  })

  it('displays content validation feedback', async () => {
    const mockResponse = {
      ok: true,
      body: {
        getReader: () => ({
          read: jest.fn()
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode('data: {"content":"Chapter content"}\n')
            })
            .mockResolvedValueOnce({
              done: false,
              value: new TextEncoder().encode(`data: ${JSON.stringify({
                done: true,
                wordCount: 2500,
                qualityScore: 0.85,
                appropriatenessScore: 0.90,
                suggestions: ['Add more historical context'],
                warnings: ['Content may need review'],
                strengths: ['Excellent structure'],
                isValid: true
              })}\n`)
            })
            .mockResolvedValueOnce({ done: true }),
          releaseLock: jest.fn()
        })
      }
    }

    ;(fetch as jest.Mock).mockResolvedValue(mockResponse)

    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Chapter Statistics')).toBeInTheDocument()
    })

    expect(screen.getByText('85%')).toBeInTheDocument() // Quality score
    expect(screen.getByText('90%')).toBeInTheDocument() // Appropriateness score
    expect(screen.getByText('Add more historical context')).toBeInTheDocument()
    expect(screen.getByText('Content may need review')).toBeInTheDocument()
    expect(screen.getByText('Excellent structure')).toBeInTheDocument()
  })

  it('handles retry functionality', async () => {
    const mockResponse = {
      ok: false,
      statusText: 'Internal Server Error'
    }

    ;(fetch as jest.Mock).mockResolvedValue(mockResponse)

    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Retry')).toBeInTheDocument()
    })

    const retryButton = screen.getByText('Retry')
    fireEvent.click(retryButton)

    // Should call fetch again
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('updates content when chapter changes', () => {
    const { rerender } = render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('Introduction to Steam Power')).toBeInTheDocument()

    rerender(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-2"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('The Development of Steam Engines')).toBeInTheDocument()
    expect(screen.getByText('Chapter 2 of 3 • The Science of Steam Power in the Victorian Era')).toBeInTheDocument()
  })

  it('displays reading progress bar', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-2"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    expect(screen.getByText('Reading Progress')).toBeInTheDocument()
    expect(screen.getByText('67%')).toBeInTheDocument() // Chapter 2 of 3 = 67%
  })

  it('provides chapter jump functionality', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-1"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    const chapterSelect = screen.getByLabelText('Jump to chapter')
    expect(chapterSelect).toBeInTheDocument()
    
    // Test chapter selection
    fireEvent.change(chapterSelect, { target: { value: 'chapter-3' } })
    expect(mockOnChapterChange).toHaveBeenCalledWith('chapter-3')
  })

  it('prevents keyboard navigation when typing in input fields', () => {
    render(
      <ChapterReader
        book={mockBook}
        currentChapterId="chapter-2"
        onChapterChange={mockOnChapterChange}
        onReturnToTOC={mockOnReturnToTOC}
      />
    )

    // Create a mock input element
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()

    // Try keyboard navigation while focused on input
    fireEvent.keyDown(input, { key: 'ArrowLeft' })
    expect(mockOnChapterChange).not.toHaveBeenCalled()

    // Clean up
    document.body.removeChild(input)
  })
})
