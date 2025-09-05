import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { Book, BookFormData, Chapter } from '@/types/book'

// Mock data for testing
export const mockBookFormData: BookFormData = {
  era: 1850,
  subject: 'Victorian Architecture',
  length: 'medium',
}

export const mockChapter: Chapter = {
  id: 'chapter-1',
  title: 'Introduction to Victorian Architecture',
  content: 'This is a sample chapter content about Victorian architecture...',
  wordCount: 2500,
  estimatedReadingTime: 10,
  generatedAt: '2025-01-04T10:00:00Z',
}

export const mockBook: Book = {
  id: 'book-1',
  metadata: {
    era: 1850,
    subject: 'Victorian Architecture',
    length: 'medium',
    generatedAt: '2025-01-04T10:00:00Z',
    id: 'book-1',
  },
  tableOfContents: [
    mockChapter,
    {
      id: 'chapter-2',
      title: 'Gothic Revival Elements',
      content: 'This chapter explores the Gothic Revival elements...',
      wordCount: 3000,
      estimatedReadingTime: 12,
      generatedAt: '2025-01-04T10:05:00Z',
    },
  ],
  currentChapterId: 'chapter-1',
  createdAt: '2025-01-04T10:00:00Z',
}

// Custom render function with providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return <>{children}</>
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything
export * from '@testing-library/react'
export { customRender as render }

// Mock API responses
export const mockTOCResponse = {
  success: true,
  data: {
    id: 'book-1',
    metadata: mockBook.metadata,
    tableOfContents: mockBook.tableOfContents,
    createdAt: mockBook.createdAt,
  },
}

export const mockChapterResponse = {
  success: true,
  data: {
    id: 'chapter-1',
    title: 'Introduction to Victorian Architecture',
    content: 'This is a sample chapter content about Victorian architecture...',
    wordCount: 2500,
    estimatedReadingTime: 10,
    generatedAt: '2025-01-04T10:00:00Z',
  },
}

// Mock fetch responses
export const mockFetch = (response: unknown, ok = true) => {
  return jest.fn().mockResolvedValue({
    ok,
    json: () => Promise.resolve(response),
    text: () => Promise.resolve(JSON.stringify(response)),
  })
}

// Mock streaming fetch responses
export const mockStreamingFetch = (chunks: string[]) => {
  let chunkIndex = 0
  return jest.fn().mockImplementation(() => {
    const stream = new ReadableStream({
      start(controller) {
        const sendChunk = () => {
          if (chunkIndex < chunks.length) {
            controller.enqueue(new TextEncoder().encode(chunks[chunkIndex]))
            chunkIndex++
            setTimeout(sendChunk, 10) // Simulate streaming delay
          } else {
            controller.close()
          }
        }
        sendChunk()
      },
    })

    return Promise.resolve({
      ok: true,
      body: stream,
    })
  })
}
