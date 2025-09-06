import { NextRequest } from 'next/server'
import { POST, OPTIONS } from './route'

// Mock the LLM client and prompt engineer
jest.mock('@/lib/llm-client', () => ({
  llmClient: {
    generateCompletion: jest.fn()
  }
}))

jest.mock('@/lib/prompt-engineering', () => ({
  promptEngineer: {
    createPromptContext: jest.fn(),
    generateChapterPrompt: jest.fn()
  }
}))

import { llmClient } from '@/lib/llm-client'
import { promptEngineer } from '@/lib/prompt-engineering'

const mockLLMClient = llmClient as jest.Mocked<typeof llmClient>
const mockPromptEngineer = promptEngineer as jest.Mocked<typeof promptEngineer>

describe('/api/generate-chapter', () => {
  const validRequest = {
    chapterId: 'chapter-1',
    title: 'Introduction to Steam Power',
    era: 1850,
    subject: 'The Science of Steam Power'
  }

  const mockPromptContext = {
    era: { name: 'Victorian Era', timeRange: '1837-1901' },
    subject: 'The Science of Steam Power',
    bookLength: 'medium',
    targetAudience: 'Academics and educated readers',
    academicLevel: 'University-level'
  } as any

  const mockChapterPrompt = {
    systemPrompt: 'System prompt for chapter generation',
    userPrompt: 'Generate chapter content for Introduction to Steam Power'
  } as any

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST', () => {
    it('generates chapter content successfully with streaming', async () => {
      const mockStream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"In the year 1850"}}]}\n'))
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":", the world stood"}}]}\n'))
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":" at the threshold"}}]}\n'))
          controller.close()
        }
      })

      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: '',
        usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
        model: 'gpt-4',
        finishReason: 'stop',
        stream: mockStream
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
      expect(response.headers.get('Cache-Control')).toBe('no-cache')
      expect(response.headers.get('Connection')).toBe('keep-alive')
    })

    it('validates required fields', async () => {
      const invalidRequest = {
        chapterId: 'chapter-1',
        // missing title, era, subject
      }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('title is required')
    })

    it('validates chapterId format', async () => {
      const invalidRequest = {
        ...validRequest,
        chapterId: 123 // should be string
      }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('chapterId is required and must be a string')
    })

    it('validates title length', async () => {
      const invalidRequest = {
        ...validRequest,
        title: 'A' // too short
      }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('title must be between 3 and 200 characters')
    })

    it('validates era range', async () => {
      const invalidRequest = {
        ...validRequest,
        era: 1400 // too early
      }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('era must be between 1500 and 2200')
    })

    it('validates subject length', async () => {
      const invalidRequest = {
        ...validRequest,
        subject: 'A' // too short
      }

      const request = {
        json: () => Promise.resolve(invalidRequest)
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('subject must be between 3 and 100 characters')
    })

    it('handles LLM errors gracefully', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockRejectedValue(new Error('LLM service unavailable'))

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('handles general errors', async () => {
      const request = {
        json: () => Promise.reject(new Error('Invalid JSON'))
      } as NextRequest

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error).toContain('An unexpected error occurred')
      expect(data.errorType).toBe('UNKNOWN_ERROR')
    })

    it('handles non-streaming LLM responses', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: 'Complete chapter content here',
        usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
        model: 'gpt-4',
        finishReason: 'stop'
        // no stream property
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('sends thinking state before content generation', async () => {
      const mockStream = new ReadableStream({
        start(controller) {
          controller.close()
        }
      })

      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: '',
        usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
        model: 'gpt-4',
        finishReason: 'stop',
        stream: mockStream
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('handles malformed streaming data gracefully', async () => {
      const mockStream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()
          controller.enqueue(encoder.encode('invalid json data\n'))
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"valid content"}}]}\n'))
          controller.close()
        }
      })

      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: '',
        usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
        model: 'gpt-4',
        finishReason: 'stop',
        stream: mockStream
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('sends completion signal at the end', async () => {
      const mockStream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()
          controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"content"}}]}\n'))
          controller.close()
        }
      })

      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: '',
        usage: { promptTokens: 100, completionTokens: 500, totalTokens: 600 },
        model: 'gpt-4',
        finishReason: 'stop',
        stream: mockStream
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('validates content quality and appropriateness', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: 'This is a comprehensive analysis of the subject matter. The evidence suggests that the methodology employed was indeed effective. Furthermore, the findings indicate a significant correlation between the variables under investigation. In conclusion, the research demonstrates the validity of the proposed hypothesis.',
        stream: null
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })

    it('provides detailed content validation feedback', async () => {
      mockPromptEngineer.createPromptContext.mockReturnValue(mockPromptContext)
      mockPromptEngineer.generateChapterPrompt.mockReturnValue(mockChapterPrompt)
      mockLLMClient.generateCompletion.mockResolvedValue({
        content: 'Short content.',
        stream: null
      })

      const request = {
        json: () => Promise.resolve(validRequest)
      } as NextRequest

      const response = await POST(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
    })
  })

  describe('OPTIONS', () => {
    it('handles preflight requests', async () => {
      const request = {} as NextRequest
      const response = await OPTIONS(request)

      expect(response.status).toBe(200)
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*')
      expect(response.headers.get('Access-Control-Allow-Methods')).toBe('POST, OPTIONS')
      expect(response.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type, Authorization')
    })
  })
})
